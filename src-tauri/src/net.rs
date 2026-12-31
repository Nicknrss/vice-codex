//! O que o app busca na internet: imagens (com cache), a lista de mods, a comunidade e versões novas.
//! Só HTTPS e só os endereços listados aqui. Nada do jogador é enviado.

use serde::Serialize;
use serde_json::Value;
use sha2::{Digest, Sha256};
use std::io::Write;
use std::path::{Path, PathBuf};
use std::process::Command;
use std::sync::{Condvar, LazyLock, Mutex};
use std::time::Duration;

const IMAGES: [&str; 4] = ["https://gta6.fbritoferreira.com/screenshots/", "https://gta.wiki/images/", "https://avatars.githubusercontent.com/", "https://upload.wikimedia.org/wikipedia/"];
const TEXTS: [&str; 2] = ["https://portwatch-vi.xyz/data/mods.json", "https://raw.githubusercontent.com/Nicknrss/vice-codex/main/community/content.json"];
const LATEST: &str = "https://api.github.com/repos/Nicknrss/vice-codex/releases/latest";
const DOWNLOADS: &str = "https://github.com/Nicknrss/vice-codex/releases/download/";
const MAX_IMAGE: u64 = 16 << 20;
const MAX_TEXT: u64 = 8 << 20;
const MAX_SETUP: u64 = 200 << 20;

static AGENT: LazyLock<ureq::Agent> = LazyLock::new(|| {
    ureq::Agent::config_builder().https_only(true).timeout_connect(Some(Duration::from_secs(15))).timeout_global(Some(Duration::from_secs(300))).user_agent("VIceCodex").build().new_agent()
});

/// Uma imagem que não chega em 40 segundos devolve a vez às outras.
static IMAGE_AGENT: LazyLock<ureq::Agent> = LazyLock::new(|| {
    ureq::Agent::config_builder().https_only(true).timeout_connect(Some(Duration::from_secs(10))).timeout_global(Some(Duration::from_secs(40))).user_agent("VIceCodex").build().new_agent()
});

fn get(url: &str, limit: u64) -> Result<Vec<u8>, ureq::Error> {
    AGENT.get(url).call()?.body_mut().with_config().limit(limit).read_to_vec()
}
fn hex(bytes: &[u8]) -> String {
    Sha256::digest(bytes).iter().map(|b| format!("{b:02x}")).collect()
}

fn mime(b: &[u8]) -> Option<&'static str> {
    match b {
        [0x89, b'P', b'N', b'G', ..] => Some("image/png"),
        [0xFF, 0xD8, ..] => Some("image/jpeg"),
        [b'R', b'I', b'F', b'F', _, _, _, _, b'W', b'E', b'B', b'P', ..] => Some("image/webp"),
        [b'G', b'I', b'F', b'8', ..] => Some("image/gif"),
        _ => None,
    }
}

/// Quantas imagens são baixadas ao mesmo tempo. A gta.wiki recusa quem pede muitas de uma vez.
const AT_ONCE: usize = 4;
static BUSY: (Mutex<usize>, Condvar) = (Mutex::new(0), Condvar::new());
struct Turn;
impl Turn {
    fn take() -> Self {
        let mut n = BUSY.1.wait_while(BUSY.0.lock().unwrap(), |n| *n >= AT_ONCE).unwrap();
        *n += 1;
        Self
    }
}
impl Drop for Turn {
    fn drop(&mut self) {
        *BUSY.0.lock().unwrap() -= 1;
        BUSY.1.notify_one();
    }
}

/// Baixa uma imagem; se a wiki pedir calma, espera e tenta de novo.
fn patient(url: &str) -> Result<Vec<u8>, ureq::Error> {
    let mut wait = 2;
    loop {
        let r = IMAGE_AGENT.get(url).call().and_then(|mut r| r.body_mut().with_config().limit(MAX_IMAGE).read_to_vec());
        match r {
            Err(ureq::Error::StatusCode(429 | 500..=599)) if wait <= 16 => std::thread::sleep(Duration::from_secs(wait)),
            r => return r,
        }
        wait *= 2;
    }
}

/// Só os sites da lista e sem voltar pasta. Reticências no nome do arquivo ("InTheBeginning...") valem.
fn allowed(url: &str) -> bool {
    IMAGES.iter().any(|p| url.starts_with(p)) && !url.split(['/', '\\']).any(|part| part == "..")
}

/// A imagem do endereço, do cache ou da internet. Só é guardado o que é mesmo uma imagem.
pub fn image(url: &str, cache: &Path) -> Option<(Vec<u8>, &'static str)> {
    if !allowed(url) {
        return None;
    }
    let file = cache.join(hex(url.as_bytes()));
    if let Ok(b) = std::fs::read(&file) {
        if let Some(m) = mime(&b) {
            return Some((b, m));
        }
    }
    let _turn = Turn::take();
    // enquanto esperava a vez, outro pedido pode ter baixado a mesma
    if let Some((b, m)) = std::fs::read(&file).ok().and_then(|b| mime(&b).map(|m| (b, m))) {
        return Some((b, m));
    }
    let b = match patient(url) {
        Ok(b) => b,
        // a wiki não faz miniatura maior que o original: aí vale o original
        Err(ureq::Error::StatusCode(_)) if url.contains("/images/thumb/") => patient(&url.rsplit_once('/')?.0.replace("/images/thumb/", "/images/")).ok()?,
        Err(_) => return None,
    };
    let m = mime(&b)?;
    let part = file.with_extension(format!("{:?}.part", std::thread::current().id()));
    let _ = std::fs::create_dir_all(cache).and_then(|_| std::fs::write(&part, &b)).and_then(|_| std::fs::rename(&part, &file));
    Some((b, m))
}

pub fn text(url: &str) -> Result<String, String> {
    if !TEXTS.contains(&url) {
        return Err("endereço não permitido".into());
    }
    String::from_utf8(get(url, MAX_TEXT).map_err(|e| e.to_string())?).map_err(|e| e.to_string())
}

#[derive(Serialize, Debug, PartialEq)]
pub struct Update {
    pub version: String,
    pub notes: String,
    pub url: String,
    pub size: u64,
    pub sha256: String,
    /// O app se atualiza sozinho. Fora do Windows, abre a página da versão.
    pub auto: bool,
}

/// `1.2.3` ou `1.2.3-beta.4`, em ordem: a beta vem antes da versão final.
fn numbers(v: &str) -> Option<[u32; 4]> {
    let (base, beta) = match v.trim_start_matches('v').split_once("-beta.") {
        Some((base, n)) => (base, n.parse().ok()?),
        None => (v.trim_start_matches('v'), u32::MAX),
    };
    let mut p = base.split('.').map(|n| n.parse().ok());
    let out = [p.next()??, p.next()??, p.next()??, beta];
    p.next().is_none().then_some(out)
}

/// Fim do nome do arquivo de cada sistema na página da versão.
const FILE: &str = if cfg!(windows) { "setup.exe" } else if cfg!(target_os = "macos") { if cfg!(target_arch = "aarch64") { "apple.dmg" } else { "intel.dmg" } } else { ".appimage" };

/// O instalador da versão publicada, se ela for mais nova que `current`. Sem o sha256 do GitHub, não vale.
fn pick(release: &Value, current: &str) -> Option<Update> {
    let version = release["tag_name"].as_str()?.trim_start_matches('v').to_string();
    if release["draft"] == true || release["prerelease"] == true || numbers(&version)? <= numbers(current)? {
        return None;
    }
    let asset = release["assets"].as_array()?.iter().find(|a| a["name"].as_str().is_some_and(|n| n.to_lowercase().ends_with(FILE)))?;
    let url = asset["browser_download_url"].as_str().filter(|u| u.starts_with(DOWNLOADS))?.to_string();
    let sha256 = asset["digest"].as_str()?.strip_prefix("sha256:").filter(|h| h.len() == 64)?.to_lowercase();
    Some(Update { version, notes: release["body"].as_str().unwrap_or_default().to_string(), url, size: asset["size"].as_u64().filter(|s| *s <= MAX_SETUP)?, sha256, auto: cfg!(windows) })
}

pub fn check(current: &str) -> Result<Option<Update>, String> {
    match get(LATEST, MAX_TEXT) {
        Ok(b) => Ok(pick(&serde_json::from_slice(&b).map_err(|e| e.to_string())?, current)),
        Err(ureq::Error::StatusCode(404)) => Ok(None), // nenhuma versão publicada ainda
        Err(e) => Err(e.to_string()),
    }
}

/// Baixa, confere e abre o instalador, que fecha o app, atualiza e o abre de novo.
pub fn install(current: &str, dir: PathBuf) -> Result<(), String> {
    if !cfg!(windows) {
        return Err("baixe a versão nova pela página do projeto".into());
    }
    let u = check(current)?.ok_or("nenhuma versão nova")?;
    let b = get(&u.url, u.size + 1).map_err(|e| e.to_string())?;
    if b.len() as u64 != u.size || hex(&b) != u.sha256 || !b.starts_with(b"MZ") {
        return Err("o arquivo baixado não confere com o publicado".into());
    }
    let file = dir.join(format!("vice-codex-{}-setup.exe", u.version));
    std::fs::create_dir_all(&dir).and_then(|_| std::fs::File::create(&file)).and_then(|mut f| f.write_all(&b)).map_err(|e| e.to_string())?;
    Command::new(&file).args(["/P", "/R", "/UPDATE"]).spawn().map(|_| ()).map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn release(tag: &str, url: &str, digest: Value) -> Value {
        json!({"tag_name": tag, "body": "x", "assets": [{"name": format!("VIce-Codex-{FILE}"), "browser_download_url": url, "size": 10, "digest": digest}]})
    }

    #[test]
    fn image_addresses() {
        assert!(allowed("https://gta.wiki/images/thumb/InTheBeginning...-GTAVI-Trophy.png/360px-InTheBeginning...-GTAVI-Trophy.png"));
        assert!(!allowed("https://gta.wiki/images/../w/index.php"));
        assert!(!allowed("https://gta.wiki/images/..\\w"));
        assert!(!allowed("https://example.com/a.png"));
    }
    #[test]
    fn only_a_newer_release_with_a_hash_from_the_repository() {
        let (good, hash) = (format!("{DOWNLOADS}v0.10.0/a-setup.exe"), json!(format!("sha256:{}", "a".repeat(64))));
        assert_eq!(pick(&release("v0.10.0", &good, hash.clone()), "0.9.0").unwrap().version, "0.10.0");
        assert_eq!(pick(&release("v0.9.0", &good, hash.clone()), "0.9.0"), None);
        assert_eq!(pick(&release("v0.8.9", &good, hash.clone()), "0.9.0"), None);
        assert_eq!(pick(&release("v0.10.0", &good, Value::Null), "0.9.0"), None);
        assert_eq!(pick(&release("v0.10.0", "https://example.com/a-setup.exe", hash), "0.9.0"), None);
    }

    #[test]
    fn a_beta_comes_before_the_final_version() {
        let (url, hash) = (format!("{DOWNLOADS}v1/a-setup.exe"), json!(format!("sha256:{}", "a".repeat(64))));
        let newer = |tag: &str, current: &str| pick(&release(tag, &url, hash.clone()), current).is_some();
        assert!(newer("v1.0.0-beta.1", "0.9.0"));
        assert!(newer("v1.0.0-beta.2", "1.0.0-beta.1"));
        assert!(newer("v1.0.0-beta.10", "1.0.0-beta.9"));
        assert!(newer("v1.0.0", "1.0.0-beta.10"));
        assert!(newer("v1.0.1-beta.1", "1.0.0"));
        assert!(!newer("v1.0.0-beta.1", "1.0.0-beta.1"));
        assert!(!newer("v1.0.0-beta.3", "1.0.0"));
        assert!(!newer("v1.0.0-rc", "0.9.0"));
    }

    /// Consulta o GitHub de verdade: `cargo test published -- --ignored`, depois de publicar.
    #[test]
    #[ignore]
    fn published_version_is_found() {
        let u = check("0.0.1").unwrap().expect("nenhuma versão publicada com arquivo para este sistema");
        assert!(u.url.starts_with(DOWNLOADS) && u.size > 1 << 20, "{u:?}");
        assert_eq!(check(&u.version).unwrap(), None);
    }

    #[test]
    fn unknown_addresses_are_refused() {
        let none = std::env::temp_dir();
        assert!(image("https://example.com/a.png", &none).is_none());
        assert!(image("https://gta.wiki/images/../w/x", &none).is_none());
        assert!(text("https://example.com/").is_err());
    }
}
