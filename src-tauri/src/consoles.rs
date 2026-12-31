//! Conversa com o programa que busca os saves no Xbox e no PS5 (pasta consoles/): um JSON por linha.

use std::io::{BufRead, BufReader, Write};
use std::path::{Path, PathBuf};
use std::process::{ChildStdin, Command, Stdio};
use std::sync::Mutex;
use tauri::{AppHandle, Emitter, Manager};

/// A entrada do programa em andamento. Fechá-la é o cancelamento: ele solta o console e termina sozinho.
#[derive(Default)]
pub struct Helper(Mutex<Option<ChildStdin>>);

fn program(app: &AppHandle) -> Option<PathBuf> {
    let file = app.path().resource_dir().ok()?.join("consoles").join(format!("ViceCodexConsoles{}", std::env::consts::EXE_SUFFIX));
    file.is_file().then_some(file)
}

pub fn start(app: &AppHandle, home: &Path, which: &str, host: Option<String>) -> Result<(), String> {
    if !["xbox", "ps5"].contains(&which) {
        return Err("console desconhecido".into());
    }
    let mut cmd = Command::new(program(app).ok_or("helper")?);
    cmd.arg(which).arg(home).args(host).env("PYINSTALLER_RESET_ENVIRONMENT", "1").stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::null());
    #[cfg(windows)]
    std::os::windows::process::CommandExt::creation_flags(&mut cmd, 0x0800_0000); // sem janela preta
    let mut child = cmd.spawn().map_err(|e| e.to_string())?;
    let out = child.stdout.take().ok_or("sem saída")?;
    *app.state::<Helper>().0.lock().unwrap() = child.stdin.take();
    let app = app.clone();
    std::thread::spawn(move || {
        for line in BufReader::new(out).lines().map_while(Result::ok) {
            if let Ok(step) = serde_json::from_str::<serde_json::Value>(&line) {
                let _ = app.emit("console", step);
            }
        }
        let _ = child.wait();
    });
    Ok(())
}

pub fn pick(helper: &Helper, user: &str) {
    if let Some(pipe) = helper.0.lock().unwrap().as_mut() {
        let _ = writeln!(pipe, "{}", serde_json::json!({ "pick": user })).and_then(|_| pipe.flush());
    }
}

pub fn cancel(helper: &Helper) {
    helper.0.lock().unwrap().take();
}

/// Sai da conta e apaga o que foi baixado deste console.
pub fn forget(home: &Path, which: &str) {
    if ["xbox", "ps5"].contains(&which) {
        let _ = std::fs::remove_file(home.join(format!("{which}.key")));
        let _ = std::fs::remove_dir_all(home.join("saves").join(which));
        if which == "ps5" {
            for f in std::fs::read_dir(home).into_iter().flatten().flatten().map(|e| e.path()) {
                let name = f.file_name().unwrap_or_default().to_string_lossy().into_owned();
                if name.starts_with("ps5-") && name.ends_with(".pair") {
                    let _ = std::fs::remove_file(f);
                }
            }
        }
    }
}
