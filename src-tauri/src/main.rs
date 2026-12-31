#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod completion;
mod consoles;
mod finished;
mod guard;
mod net;
mod phone;
mod save;
mod shown;
mod state;
mod store;

use state::{Cache, Settings, State as View};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Mutex;
use std::time::Duration;
use tauri::http::{header, Response};
use tauri::{AppHandle, Emitter, LogicalSize, Manager, PhysicalPosition, PhysicalSize, State, WebviewWindow};

struct App {
    settings: Mutex<Settings>,
    cache: Mutex<Cache>,
    file: PathBuf,
    station_dir: PathBuf,
    store: store::Store,
    /// Sobe quando um save ou os ajustes mudam: é o que o celular observa.
    saves: AtomicU64,
}
impl App {
    /// A pasta do VIce Codex: ajustes e saves baixados dos consoles.
    fn home(&self) -> &Path {
        self.file.parent().unwrap()
    }
}

#[tauri::command(async)]
fn get_state(app: State<App>) -> View {
    view(&app)
}
fn view(app: &App) -> View {
    let settings = app.settings.lock().unwrap().clone();
    state::build(settings, &app.station_dir, app.home(), &mut app.cache.lock().unwrap())
}

/// Procura de novo as pastas de port e relê os saves.
#[tauri::command(async)]
fn search_saves(app: State<App>) -> View {
    state::ports(true);
    get_state(app)
}

#[tauri::command(async)]
fn set_settings(app: State<App>, settings: Settings) -> Result<View, String> {
    let json = serde_json::to_vec_pretty(&settings).map_err(|e| e.to_string())?;
    std::fs::create_dir_all(app.file.parent().unwrap()).and_then(|_| std::fs::write(&app.file, json)).map_err(|e| e.to_string())?;
    *app.settings.lock().unwrap() = settings;
    app.saves.fetch_add(1, Ordering::Relaxed);
    Ok(get_state(app))
}

#[tauri::command(async)]
fn game_art(app: State<App>) -> tauri::ipc::Response {
    let exe = state::station(&app.station_dir).and_then(|s| s.game_exe);
    tauri::ipc::Response::new(exe.and_then(|e| state::game_art(&e)).unwrap_or_default())
}

#[tauri::command(async)]
fn console_start(handle: AppHandle, app: State<App>, which: String, host: Option<String>) -> Result<(), String> {
    consoles::start(&handle, app.home(), &which, host)
}
#[tauri::command]
fn console_pick(helper: State<consoles::Helper>, user: String) {
    consoles::pick(&helper, &user);
}
#[tauri::command]
fn console_cancel(helper: State<consoles::Helper>) {
    consoles::cancel(&helper);
}
#[tauri::command(async)]
fn console_forget(app: State<App>, helper: State<consoles::Helper>, which: String) -> View {
    consoles::cancel(&helper);
    consoles::forget(app.home(), &which);
    get_state(app)
}

#[tauri::command(async)]
fn store_get(app: State<App>) -> store::Docs {
    app.store.all()
}
#[tauri::command(async)]
fn store_put(app: State<App>, key: String, rev: u64, value: serde_json::Value) -> Result<(bool, store::Doc), String> {
    app.store.put(&key, rev, value)
}

#[tauri::command(async)]
fn phone_info(handle: AppHandle) -> Option<phone::Info> {
    phone::info(&handle)
}
#[tauri::command(async)]
fn phone_set(handle: AppHandle, on: bool) -> Result<Option<phone::Info>, String> {
    phone::set(&handle, on)
}

#[tauri::command(async)]
fn fetch_text(url: String) -> Result<String, String> {
    net::text(&url)
}
#[tauri::command(async)]
fn check_update(handle: AppHandle) -> Result<Option<net::Update>, String> {
    net::check(&handle.package_info().version.to_string())
}
#[tauri::command(async)]
fn install_update(handle: AppHandle) -> Result<(), String> {
    let dir = handle.path().app_cache_dir().map_err(|e| e.to_string())?.join("update");
    net::install(&handle.package_info().version.to_string(), dir)?;
    handle.exit(0);
    Ok(())
}

/// Tamanho, lugar e se estava maximizada, antes do modo overlay. Vazio: janela normal.
#[derive(Default)]
struct Overlay(Mutex<Option<(PhysicalSize<u32>, PhysicalPosition<i32>, bool)>>);

/// Janela pequena, sem moldura e sempre por cima, no canto da tela; ou de volta ao que era. Sem `on`, só responde como está.
#[tauri::command]
fn overlay(window: WebviewWindow, before: State<Overlay>, on: Option<bool>) -> Result<bool, String> {
    let mut before = before.0.lock().unwrap();
    let now = before.is_some();
    let Some(on) = on.filter(|on| *on != now) else { return Ok(now) };
    let mut change = || -> tauri::Result<()> {
        if on {
            let max = window.is_maximized()?;
            if max {
                window.unmaximize()?;
            }
            *before = Some((window.inner_size()?, window.outer_position()?, max));
            window.set_min_size(Some(LogicalSize::new(320.0, 420.0)))?;
            window.set_decorations(false)?;
            window.set_always_on_top(true)?;
            window.set_size(LogicalSize::new(400.0, 640.0))?;
            if let Some(m) = window.current_monitor()? {
                let k = m.scale_factor();
                window.set_position(PhysicalPosition::new(m.position().x + m.size().width as i32 - (424.0 * k) as i32, m.position().y + (24.0 * k) as i32))?;
            }
        } else if let Some((size, at, max)) = before.take() {
            window.set_always_on_top(false)?;
            window.set_decorations(true)?;
            window.set_min_size(Some(LogicalSize::new(360.0, 480.0)))?;
            window.set_size(size)?;
            window.set_position(at)?;
            if max {
                window.maximize()?;
            }
        }
        Ok(())
    };
    change().map_err(|e| e.to_string())?;
    Ok(on)
}

/// Avisa a tela quando o jogo grava um save.
fn watch(handle: AppHandle) {
    let app = handle.state::<App>();
    let mut last = None;
    loop {
        let settings = app.settings.lock().unwrap().clone();
        let now = Some(state::signature(&settings, &app.station_dir, app.home()));
        if last.is_some() && now != last {
            app.saves.fetch_add(1, Ordering::Relaxed);
            let _ = handle.emit("saves-changed", ());
        }
        last = now;
        std::thread::sleep(Duration::from_secs(3));
    }
}

/// Desfaz o encodeURIComponent da tela.
fn decode_url(s: &str) -> String {
    let b = s.as_bytes();
    let (mut out, mut i) = (Vec::with_capacity(b.len()), 0);
    while i < b.len() {
        let code = (b[i] == b'%').then(|| b.get(i + 1..i + 3)).flatten().and_then(|h| std::str::from_utf8(h).ok()).and_then(|h| u8::from_str_radix(h, 16).ok());
        out.push(code.unwrap_or(b[i]));
        i += if code.is_some() { 3 } else { 1 };
    }
    String::from_utf8_lossy(&out).into_owned()
}

/// Se o navegador interno da abertura anterior ainda está fechando, criar a janela falha: espera e tenta de novo.
fn main_window(app: &tauri::App) -> tauri::Result<WebviewWindow> {
    let config = &app.config().app.windows[0];
    let mut tries = 0;
    loop {
        match tauri::WebviewWindowBuilder::from_config(app, config)?.build() {
            Err(e) if tries < 10 => {
                guard::note(app.handle(), &format!("a janela não abriu ({e}); tento de novo"));
                tries += 1;
                std::thread::sleep(Duration::from_millis(700));
            }
            done => return done,
        }
    }
}

/// Abre o site com o progresso. Os dados vão depois do #, que o navegador não envia a ninguém; como o endereço
/// fica longo demais para o Windows, quem o abre é uma página temporária deste PC.
#[tauri::command(async)]
fn take_to_site(handle: AppHandle, data: String) -> Result<(), String> {
    if data.len() > 2 << 20 || !data.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'-' || b == b'_') {
        return Err("dados inválidos".into());
    }
    let file = handle.path().app_cache_dir().map_err(|e| e.to_string())?.join("site.html");
    let page = format!("<!doctype html><meta charset=\"utf-8\"><title>VIce Codex</title><script>location.replace('https://vicecodex.github.io/#/trazer/{data}')</script>");
    std::fs::create_dir_all(file.parent().unwrap()).and_then(|_| std::fs::write(&file, page)).map_err(|e| e.to_string())?;
    tauri_plugin_opener::open_path(&file, None::<&str>).map_err(|e| e.to_string())
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .manage(consoles::Helper::default())
        .manage(phone::Phone::default())
        .manage(Overlay::default())
        // codeximg://<endereço da imagem>: baixa uma vez e guarda
        .register_asynchronous_uri_scheme_protocol("codeximg", |ctx, request, reply| {
            let cache = ctx.app_handle().path().app_cache_dir().map(|d| d.join("images"));
            let url = decode_url(request.uri().path().trim_start_matches('/'));
            std::thread::spawn(move || {
                let found = cache.ok().and_then(|c| net::image(&url, &c));
                let answer = match found {
                    Some((b, mime)) => Response::builder().header(header::CONTENT_TYPE, mime).header(header::CACHE_CONTROL, "max-age=604800").body(b),
                    None => Response::builder().status(404).body(Vec::new()),
                };
                reply.respond(answer.unwrap());
            });
        })
        .setup(|app| {
            let file = app.path().app_config_dir()?.join("settings.json");
            let settings = std::fs::read(&file).ok().and_then(|b| serde_json::from_slice(&b).ok()).unwrap_or_default();
            let station_dir = app.path().config_dir()?.join("vice-station");
            app.manage(App { settings: Mutex::new(settings), cache: Mutex::default(), store: store::Store::open(file.with_file_name("progress.json")), saves: AtomicU64::new(1), file, station_dir });
            let handle = app.handle().clone();
            phone::resume(&handle);
            std::thread::spawn(move || watch(handle));
            guard::watch(main_window(app)?);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![get_state, search_saves, set_settings, game_art, console_start, console_pick, console_cancel, console_forget, store_get, store_put, phone_info, phone_set, fetch_text, check_update, install_update, overlay, take_to_site, guard::alive])
        .run(tauri::generate_context!())
        .expect("falha ao abrir o VIce Codex");
}
