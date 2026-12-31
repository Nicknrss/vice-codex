//! O VIce Codex no celular, pela rede de casa. Desligado até o jogador ligar. Quem tem a chave do QR code lê o
//! progresso e marca itens; ajustes, saves e pastas do PC não saem daqui.

use crate::{net, state, store::Doc, App};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::io::Read;
use std::net::{IpAddr, Ipv4Addr, SocketAddr, UdpSocket};
use std::sync::atomic::Ordering;
use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Emitter, Manager};
use tiny_http::{Header, Method, Request, Response, Server};

const PORT: u16 = 8767;

#[derive(Serialize, Deserialize, Default, Clone)]
struct Saved {
    on: bool,
    key: String,
}
#[derive(Default)]
pub struct Phone(Mutex<Option<(Arc<Server>, String)>>);

#[derive(Serialize)]
pub struct Info {
    url: String,
    qr: String,
}

fn file(app: &AppHandle) -> std::path::PathBuf {
    app.state::<App>().home().join("phone.json")
}
fn saved(app: &AppHandle) -> Saved {
    std::fs::read(file(app)).ok().and_then(|b| serde_json::from_slice(&b).ok()).unwrap_or_default()
}

/// O endereço deste PC na rede. Nenhum pacote sai: só pergunta ao Windows por qual placa sairia.
fn lan_ip() -> Option<IpAddr> {
    let s = UdpSocket::bind((Ipv4Addr::UNSPECIFIED, 0)).ok()?;
    s.connect((Ipv4Addr::new(192, 0, 2, 1), 9)).ok()?;
    s.local_addr().ok().map(|a| a.ip()).filter(home)
}
fn home(ip: &IpAddr) -> bool {
    matches!(ip, IpAddr::V4(v) if v.is_private() || v.is_loopback() || v.is_link_local())
}

pub fn info(app: &AppHandle) -> Option<Info> {
    let url = app.state::<Phone>().0.lock().unwrap().as_ref()?.1.clone();
    let code = qrcode::QrCode::new(&url).ok()?;
    Some(Info { qr: code.render::<qrcode::render::svg::Color>().min_dimensions(220, 220).build(), url })
}

/// Liga ou desliga. Desligar também troca a chave: o endereço antigo deixa de valer.
pub fn set(app: &AppHandle, on: bool) -> Result<Option<Info>, String> {
    let mut now = saved(app);
    now.on = on;
    if !on || now.key.len() < 32 {
        let mut raw = [0u8; 16];
        getrandom::fill(&mut raw).map_err(|e| e.to_string())?;
        now.key = raw.iter().map(|b| format!("{b:02x}")).collect();
    }
    if let Some((old, _)) = app.state::<Phone>().0.lock().unwrap().take() {
        old.unblock();
    }
    crate::store::write(&file(app), &serde_json::to_vec(&now).unwrap()).map_err(|e| e.to_string())?;
    if on {
        start(app, now.key)?;
    }
    Ok(info(app))
}

/// Ao abrir o app: volta a ligar se estava ligado.
pub fn resume(app: &AppHandle) {
    let s = saved(app);
    if s.on && s.key.len() >= 32 {
        let _ = start(app, s.key);
    }
}

fn start(app: &AppHandle, key: String) -> Result<(), String> {
    // na versão de desenvolvimento, só este PC enxerga
    let ip = if cfg!(debug_assertions) { IpAddr::V4(Ipv4Addr::LOCALHOST) } else { lan_ip().ok_or("Este PC não está em uma rede de casa.")? };
    let server = Server::http(SocketAddr::new(ip, PORT)).or_else(|_| Server::http(SocketAddr::new(ip, 0))).map_err(|e| e.to_string())?;
    let server = Arc::new(server);
    let port = server.server_addr().to_ip().ok_or("sem porta")?.port();
    *app.state::<Phone>().0.lock().unwrap() = Some((server.clone(), format!("http://{ip}:{port}/?k={key}")));
    for _ in 0..4 {
        let (app, server, key) = (app.clone(), server.clone(), key.clone());
        std::thread::spawn(move || {
            while let Ok(request) = server.recv() {
                answer(&app, &key, request);
            }
        });
    }
    Ok(())
}

fn same(a: &str, b: &str) -> bool {
    a.len() == b.len() && a.bytes().zip(b.bytes()).fold(0, |d, (x, y)| d | (x ^ y)) == 0
}

/// Só entra quem está na rede de casa e, em /api, quem tem a chave.
fn allowed(peer: Option<IpAddr>, path: &str, sent: Option<&str>, key: &str) -> bool {
    peer.as_ref().is_some_and(home) && (!path.starts_with("/api/") || sent.is_some_and(|s| same(s, key)))
}

fn answer(app: &AppHandle, key: &str, mut request: Request) {
    let url = request.url().to_string();
    let (path, query) = url.split_once('?').unwrap_or((&url, ""));
    let sent = request.headers().iter().find(|h| h.field.equiv("X-Codex-Key")).map(|h| h.value.as_str().to_string());
    let (status, mime, body) = if !allowed(request.remote_addr().map(|a| a.ip()), path, sent.as_deref(), key) {
        (403, "text/plain".into(), Vec::new())
    } else {
        match reply(app, &mut request, path, query) {
            Some((mime, body)) => (200, mime, body),
            None => (404, "text/plain".into(), Vec::new()),
        }
    };
    let cache = if path.starts_with("/map/tiles/") || path.starts_with("/assets/") { "max-age=86400" } else { "no-store" };
    let mut r = Response::from_data(body).with_status_code(status);
    for (k, v) in [("Content-Type", mime.as_str()), ("Cache-Control", cache), ("Referrer-Policy", "no-referrer"), ("X-Content-Type-Options", "nosniff")] {
        r.add_header(Header::from_bytes(k, v).unwrap());
    }
    let _ = request.respond(r);
}

fn json(v: &impl Serialize) -> Option<(String, Vec<u8>)> {
    Some(("application/json".into(), serde_json::to_vec(v).ok()?))
}

fn reply(app: &AppHandle, request: &mut Request, path: &str, query: &str) -> Option<(String, Vec<u8>)> {
    let own = app.state::<App>();
    match (request.method(), path) {
        (Method::Get, "/api/state") => {
            let mut s = serde_json::to_value(crate::view(&own)).ok()?;
            private(&mut s);
            json(&s)
        }
        // mudou alguma coisa? O celular pergunta de tempos em tempos
        (Method::Get, "/api/pulse") => json(&json!({ "saves": own.saves.load(Ordering::Relaxed), "docs": own.store.all().iter().map(|(k, d)| (k.clone(), d.rev)).collect::<std::collections::BTreeMap<_, _>>() })),
        (Method::Get, "/api/store") => json(&own.store.all()),
        (Method::Post, "/api/store") => {
            #[derive(Deserialize)]
            struct Put {
                key: String,
                #[serde(flatten)]
                doc: Doc,
            }
            let mut body = Vec::new();
            request.as_reader().take(5 << 20).read_to_end(&mut body).ok()?;
            let put: Put = serde_json::from_slice(&body).ok()?;
            let done = own.store.put(&put.key, put.doc.rev, put.doc.value).ok()?;
            let _ = app.emit("store-changed", ());
            json(&done)
        }
        (Method::Get, "/api/art") => state::station(&own.station_dir).and_then(|s| s.game_exe).and_then(|e| state::game_art(&e)).map(|b| ("image/webp".into(), b)),
        (Method::Get, "/api/text") => net::text(&crate::decode_url(query.strip_prefix("url=")?)).ok().map(|t| ("application/json".into(), t.into_bytes())),
        (Method::Get, _) if !path.starts_with("/api/") => {
            let path = if path == "/" { "index.html" } else { path.trim_start_matches('/') };
            let a = app.asset_resolver().get(path.into())?;
            if path != "index.html" {
                return Some((a.mime_type, a.bytes));
            }
            // a tela sabe por aqui que está no celular, ligada a este PC
            let page = String::from_utf8(a.bytes).ok()?.replacen("<head>", "<head><meta name=\"codex-phone\" content=\"1\" />", 1);
            Some(("text/html; charset=utf-8".into(), page.into_bytes()))
        }
        _ => None,
    }
}

/// Tira do estado o que é só deste PC: pastas e mensagens com caminhos.
fn private(s: &mut Value) {
    for at in ["/portDir", "/station/portDir", "/settings/portDir", "/settings/file"] {
        if let Some(v) = s.pointer_mut(at) {
            *v = Value::Null;
        }
    }
    s["unreadable"] = json!([]);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_the_home_network_with_the_key() {
        let (home, away): (IpAddr, IpAddr) = ("192.168.0.9".parse().unwrap(), "8.8.8.8".parse().unwrap());
        assert!(allowed(Some(home), "/index.html", None, "abc"));
        assert!(allowed(Some(home), "/api/state", Some("abc"), "abc"));
        for (ip, sent) in [(Some(home), None), (Some(home), Some("abd")), (Some(home), Some("")), (Some(away), Some("abc")), (None, Some("abc"))] {
            assert!(!allowed(ip, "/api/state", sent, "abc"));
        }
    }

    #[test]
    fn folders_stay_on_the_pc() {
        let mut s = json!({"portDir": "C:/x", "station": {"portDir": "C:/x", "playSeconds": 1}, "settings": {"portDir": "C:/x", "file": "C:/y"}, "unreadable": [["a", "C:/z"]], "current": {"label": "ok"}});
        private(&mut s);
        assert!(!s.to_string().contains("C:/"));
        assert_eq!(s["current"]["label"], "ok");
    }
}
