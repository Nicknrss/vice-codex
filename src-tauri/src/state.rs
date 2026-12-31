//! O que a tela mostra: a pasta do port, os saves, o save em uso e o que o VIceStation já sabe.

use crate::completion::{completion, goals, Completion, Item};
use crate::finished::{finished, fog, Finished, Fog};
use crate::save::{self, downloaded, story_files};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::time::SystemTime;

/// De onde vêm os saves.
#[derive(Serialize, Deserialize, Default, Clone, Copy, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum Source {
    #[default]
    Pc,
    Xbox,
    Ps5,
    File,
    Manual,
}

#[derive(Serialize, Deserialize, Default, Clone)]
#[serde(rename_all = "camelCase", default)]
pub struct Settings {
    pub source: Source,
    /// Save avulso, quando a origem é um arquivo.
    pub file: Option<PathBuf>,
    /// Pasta apontada à mão, para um port que a busca não acha. Só soma às outras.
    pub port_dir: Option<PathBuf>,
}

/// Lido (nunca gravado) da pasta do VIceStation, se ele estiver instalado.
#[derive(Serialize, Default, Clone)]
#[serde(rename_all = "camelCase")]
pub struct Station {
    pub port_dir: Option<PathBuf>,
    #[serde(skip)]
    pub game_exe: Option<PathBuf>,
    pub play_seconds: Option<f64>,
    /// Quando cada conquista saiu: o save não guarda a data, o VIceStation sim.
    pub achieved_at: HashMap<String, String>,
}

pub fn station(dir: &Path) -> Option<Station> {
    let read = |f: &str| serde_json::from_slice::<Value>(&std::fs::read(dir.join(f)).ok()?).ok();
    let s = read("settings.json")?;
    let text = |k: &str| s[k].as_str().map(str::to_string);
    let unlocked = read("achievements.json").unwrap_or_default();
    Some(Station {
        port_dir: text("larpDir").map(PathBuf::from),
        game_exe: text("gameExePath").map(PathBuf::from),
        play_seconds: read("play-stats.json").and_then(|p| p["totalSec"].as_f64()),
        achieved_at: unlocked["unlocked"].as_object().into_iter().flatten().filter_map(|(k, v)| Some((k.clone(), v["at"].as_str()?.to_string()))).collect(),
    })
}

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct Read {
    pub label: String,
    pub saved_at: u64,
    pub percent: f32,
    pub completion: Completion,
    /// Marcas das conquistas; None se o save não trouxer a lista.
    pub awards: Option<Vec<String>>,
    pub position: Option<(f64, f64)>,
    pub finished: Finished,
    pub fog: Option<Fog>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SlotInfo {
    pub id: String,
    /// A pasta do port de onde veio, quando há mais de uma.
    pub port: Option<String>,
    pub label: String,
    pub saved_at: u64,
    pub percent: Option<f64>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct State {
    pub settings: Settings,
    pub station: Option<Station>,
    pub port_dir: Option<PathBuf>,
    /// Todas as pastas de port achadas neste PC.
    pub ports: Vec<PathBuf>,
    pub slots: Vec<SlotInfo>,
    pub current: Option<Read>,
    pub current_slot: Option<String>,
    /// Saves que não deu para ler, com o motivo.
    pub unreadable: Vec<(String, String)>,
    /// O que o jogo pede, para o guia funcionar sem save.
    pub goals: Vec<Item>,
}

type Stamp = (u64, Option<SystemTime>);

/// Um save que não mudou não é relido.
#[derive(Default)]
pub struct Cache(HashMap<PathBuf, (Stamp, Result<Read, String>)>);

fn stamp(file: &Path) -> Stamp {
    std::fs::metadata(file).map_or((0, None), |m| (m.len(), m.modified().ok()))
}

fn read(file: &Path) -> Result<Read, String> {
    let save = save::read(file)?;
    let stats = save.stats()?;
    Ok(Read { fog: fog(&save.revealed()), finished: finished(&save, &stats), completion: completion(&stats), awards: save.awards().ok(), position: save.position(), label: save.label, saved_at: save.saved_at, percent: save.percent })
}

/// Pastas de port achadas nos discos; None = ainda não procurou.
static FOUND: Mutex<Option<Vec<PathBuf>>> = Mutex::new(None);
pub fn ports(again: bool) -> Vec<PathBuf> {
    let mut found = FOUND.lock().unwrap();
    if again {
        *found = None;
    }
    found.get_or_insert_with(save::find_ports).clone()
}

/// Todas as pastas onde pode haver save: a apontada à mão, a do VIceStation e as achadas nos discos.
fn all_ports(settings: &Settings, station: Option<&Station>) -> Vec<PathBuf> {
    if settings.source != Source::Pc {
        return Vec::new();
    }
    let mut out: Vec<PathBuf> = settings.port_dir.iter().chain(station.and_then(|s| s.port_dir.as_ref())).cloned().chain(ports(false)).collect();
    // a mesma pasta pode vir escrita de dois jeitos
    let mut seen = std::collections::HashSet::new();
    out.retain(|p| seen.insert(p.canonicalize().unwrap_or_else(|_| p.clone())));
    out
}

/// Um save para ler: a pasta do port (se for do PC), o slot e o arquivo.
type Found = (Option<PathBuf>, String, PathBuf);
/// Os saves da origem escolhida. `home`: a pasta do VIce Codex, onde ficam os saves dos consoles.
fn files(settings: &Settings, ports: &[PathBuf], home: &Path) -> Vec<Found> {
    let loose = |l: Vec<(String, PathBuf)>| l.into_iter().map(|(id, f)| (None, id, f)).collect();
    match settings.source {
        Source::Pc => ports.iter().flat_map(|p| story_files(p).into_iter().map(|(id, f)| (Some(p.clone()), id, f))).collect(),
        Source::Xbox => loose(downloaded(&home.join("saves/xbox"))),
        Source::Ps5 => loose(downloaded(&home.join("saves/ps5"))),
        Source::File => settings.file.iter().map(|f| (None, "arquivo".to_string(), f.clone())).collect(),
        Source::Manual => Vec::new(),
    }
}

/// Muda quando qualquer save, ou o que vem do VIceStation, muda.
pub fn signature(settings: &Settings, station_dir: &Path, home: &Path) -> Vec<(PathBuf, Stamp)> {
    let ports = all_ports(settings, station(station_dir).as_ref());
    let own = ["settings.json", "achievements.json"].map(|f| station_dir.join(f));
    files(settings, &ports, home).into_iter().map(|f| f.2).chain(own).map(|f| (f.clone(), stamp(&f))).collect()
}

pub fn build(settings: Settings, station_dir: &Path, home: &Path, cache: &mut Cache) -> State {
    let mut station = station(station_dir);
    if !matches!(settings.source, Source::Pc) {
        // as conquistas e o tempo do VIceStation são do jogo no PC, não do console
        station.iter_mut().for_each(|s| (s.achieved_at, s.play_seconds) = Default::default());
    }
    let ports = all_ports(&settings, station.as_ref());
    let files = files(&settings, &ports, home);
    cache.0.retain(|k, _| files.iter().any(|f| f.2 == *k));
    let (mut good, mut unreadable) = (Vec::new(), Vec::new());
    for (port, id, file) in files {
        let now = stamp(&file);
        let entry = match cache.0.remove(&file) {
            Some(e) if e.0 == now => e,
            _ => (now, read(&file)),
        };
        match &entry.1 {
            Ok(r) => good.push((port, id, r.clone())),
            Err(e) => unreadable.push((id, e.clone())),
        }
        cache.0.insert(file, entry);
    }
    // sempre o save mais recente, de qualquer pasta
    good.sort_by_key(|g| std::cmp::Reverse(g.2.saved_at));
    let many = ports.len() > 1;
    let folder = |p: &Option<PathBuf>| p.as_ref().filter(|_| many).and_then(|p| Some(p.file_name()?.to_string_lossy().into_owned()));
    let slots = good
        .iter()
        .map(|(p, id, r)| SlotInfo { id: id.clone(), port: folder(p), label: r.label.clone(), saved_at: r.saved_at, percent: r.completion.overall })
        .collect();
    let mut good = good.into_iter();
    let mut newest = good.next();
    if let Some(n) = &mut newest {
        good.filter(|g| g.0 == n.0 || matches!(settings.source, Source::Pc)).for_each(|g| n.2.finished.recall(&g.2.finished));
    }
    let port_dir = newest.as_ref().and_then(|g| g.0.clone()).or_else(|| ports.first().cloned());
    let (current_slot, current) = newest.map_or((None, None), |g| (Some(g.1), Some(g.2)));
    State { settings, station, port_dir, ports, slots, current, current_slot, unreadable, goals: goals() }
}

/// A arte larga que o próprio jogo instalado traz e declara no MicrosoftGame.Config, como o VIceStation faz.
/// O VIce Codex não embute arte oficial: só lê o arquivo do jogo do usuário.
pub fn game_art(game_exe: &Path) -> Option<Vec<u8>> {
    let dir = game_exe.parent()?;
    let config = std::fs::read_to_string(dir.join("MicrosoftGame.Config")).ok()?;
    let name = config.split("SplashScreenImage=\"").nth(1)?.split('"').next()?;
    // só um nome de imagem, sem pastas: nada fora da pasta do jogo
    let image = [".png", ".jpg", ".jpeg"].iter().any(|e| name.to_lowercase().ends_with(e));
    if !image || name.contains(['/', '\\', ':']) || name.starts_with('.') {
        return None;
    }
    let file = dir.join(name);
    if std::fs::metadata(&file).ok()?.len() > 12 << 20 {
        return None;
    }
    std::fs::read(file).ok().filter(|b| b.starts_with(b"\x89PNG") || b.starts_with(&[0xFF, 0xD8]))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn art_stays_inside_the_game_folder() {
        let dir = std::env::temp_dir().join(format!("vice-codex-art-{}", std::process::id()));
        std::fs::create_dir_all(dir.join("game")).unwrap();
        std::fs::write(dir.join("out.png"), b"\x89PNG").unwrap();
        std::fs::write(dir.join("game/in.png"), b"\x89PNG").unwrap();
        let try_with = |name: &str| {
            std::fs::write(dir.join("game/MicrosoftGame.Config"), format!("<x SplashScreenImage=\"{name}\"/>")).unwrap();
            game_art(&dir.join("game/game.exe"))
        };
        let got = (try_with("in.png").is_some(), try_with("..\\out.png").is_some(), try_with("../out.png").is_some());
        std::fs::remove_dir_all(&dir).unwrap();
        assert_eq!(got, (true, false, false));
    }
}
