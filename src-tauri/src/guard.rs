//! A tela do app é um navegador à parte (WebView2, no Windows). Se ele cai ou para de responder, a janela fica morta.
//! Aqui o app percebe, anota o motivo em `falhas.log` e se recupera: recarrega a página ou abre de novo.

use std::io::Write;
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::{Duration, SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Manager, WebviewWindow};

/// Quantas vezes seguidas o app já se reabriu sozinho, passado de uma abertura para a outra.
const AGAIN: &str = "VICE_CODEX_AGAIN";
const MAX_AGAIN: u32 = 3;
/// Um sinal de vida da página a cada tanto; sem resposta por este tempo, ela travou.
const BEAT: Duration = Duration::from_secs(5);
const SILENT: u64 = 25;
/// Uma página presa em uma conta sem fim nem recarrega: depois deste tempo, o app se reabre.
const RELOAD: u64 = 12;
/// Depois deste tempo bem, as falhas de antes não contam mais.
const HEALTHY: u64 = 120;

static LAST: AtomicU64 = AtomicU64::new(0);

fn now() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map_or(0, |d| d.as_secs())
}
fn again() -> u32 {
    std::env::var(AGAIN).ok().and_then(|n| n.parse().ok()).unwrap_or(0)
}

/// Só o motivo e a hora: nada do jogador.
pub fn note(app: &AppHandle, what: &str) {
    let Ok(dir) = app.path().app_config_dir() else { return };
    let file = dir.join("falhas.log");
    let big = std::fs::metadata(&file).is_ok_and(|m| m.len() > 64 << 10);
    let _ = std::fs::create_dir_all(&dir);
    if let Ok(mut f) = std::fs::OpenOptions::new().create(true).write(true).append(!big).truncate(big).open(&file) {
        let _ = writeln!(f, "{} v{} {what}", now(), app.package_info().version);
    }
}

/// A página responde ao sinal. Diz se o app acabou de se reabrir sozinho.
#[tauri::command]
pub fn alive() -> bool {
    LAST.store(now(), Ordering::Relaxed);
    again() > 0
}

/// Fecha e abre de novo, na mesma página. Desiste se isso já não resolveu três vezes seguidas.
fn reopen(app: &AppHandle, why: &str) {
    let n = again();
    note(app, &format!("{why}; reaberturas seguidas: {n}"));
    if n < MAX_AGAIN {
        std::env::set_var(AGAIN, (n + 1).to_string());
        app.request_restart();
    }
}

#[cfg(windows)]
fn listen(window: &WebviewWindow) {
    use webview2_com::{Microsoft::Web::WebView2::Win32::*, ProcessFailedEventHandler};
    let app = window.app_handle().clone();
    let _ = window.with_webview(move |view| unsafe {
        let Ok(core) = view.controller().CoreWebView2() else { return };
        let page = core.clone();
        let handler = ProcessFailedEventHandler::create(Box::new(move |_, args| {
            let mut kind = COREWEBVIEW2_PROCESS_FAILED_KIND::default();
            if let Some(a) = args {
                a.ProcessFailedKind(&mut kind)?;
            }
            match kind {
                COREWEBVIEW2_PROCESS_FAILED_KIND_BROWSER_PROCESS_EXITED => reopen(&app, "o navegador interno caiu"),
                COREWEBVIEW2_PROCESS_FAILED_KIND_RENDER_PROCESS_EXITED | COREWEBVIEW2_PROCESS_FAILED_KIND_RENDER_PROCESS_UNRESPONSIVE => {
                    note(&app, &format!("a página parou (tipo {}); recarregada", kind.0));
                    page.Reload()?;
                }
                other => note(&app, &format!("processo auxiliar parou (tipo {}); o navegador repõe", other.0)),
            }
            Ok(())
        }));
        let mut token = 0;
        let _ = core.add_ProcessFailed(&handler, &mut token);
    });
}

/// Vigia a janela enquanto o app estiver aberto.
pub fn watch(window: WebviewWindow) {
    #[cfg(windows)]
    listen(&window);
    let app = window.app_handle().clone();
    std::thread::spawn(move || {
        let start = now();
        let (mut tick, mut reloaded) = (now(), 0);
        loop {
            std::thread::sleep(BEAT);
            // o PC dormiu ou ficou sem fôlego: conta de novo a partir de agora
            let gap = now().saturating_sub(tick);
            tick = now();
            let last = LAST.load(Ordering::Relaxed);
            if gap > 15 {
                LAST.store(if last == 0 { 0 } else { tick }, Ordering::Relaxed);
                continue;
            }
            if again() > 0 && last > 0 && tick - start > HEALTHY {
                std::env::remove_var(AGAIN);
            }
            let _ = window.eval("window.__beat?.()");
            // minimizada, a página pode estar dormindo: conta a partir da volta
            if window.is_minimized().unwrap_or(true) {
                LAST.store(if last == 0 { 0 } else { tick }, Ordering::Relaxed);
                continue;
            }
            // antes do primeiro sinal a página ainda está abrindo
            if last == 0 {
                continue;
            }
            if reloaded > last {
                if tick - reloaded >= RELOAD {
                    return reopen(&app, "a página não voltou depois de recarregar");
                }
                continue;
            }
            if tick.saturating_sub(last) < SILENT {
                continue;
            }
            if reloaded > 0 && tick - reloaded < HEALTHY {
                return reopen(&app, "a página parou de novo logo depois de recarregar");
            }
            reloaded = tick;
            note(&app, "a página não respondeu; recarregada");
            let _ = window.reload();
        }
    });
}
