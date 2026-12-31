//! O que o jogador marca (mapa, conquistas à mão, contagens). Fica no PC para a tela e o celular verem o mesmo.

use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::BTreeMap;
use std::path::{Path, PathBuf};
use std::sync::Mutex;

const KEYS: [&str; 4] = ["vice-codex-map", "vice-codex-checks", "vice-codex-manual", "vice-codex-builds"];
const MAX: usize = 4 << 20;

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Doc {
    pub rev: u64,
    pub value: Value,
}
pub type Docs = BTreeMap<String, Doc>;

pub struct Store {
    file: PathBuf,
    docs: Mutex<Docs>,
}

/// Grava ao lado e troca: uma queda de luz não deixa o arquivo pela metade.
pub fn write(file: &Path, bytes: &[u8]) -> std::io::Result<()> {
    let part = file.with_extension("part");
    std::fs::create_dir_all(file.parent().unwrap())?;
    std::fs::write(&part, bytes)?;
    std::fs::rename(part, file)
}

impl Store {
    pub fn open(file: PathBuf) -> Self {
        let docs = std::fs::read(&file).ok().and_then(|b| {
            let read = serde_json::from_slice(&b).ok();
            if read.is_none() {
                let _ = std::fs::rename(&file, file.with_extension("bad")); // não apaga o que não entendeu
            }
            read
        });
        Self { file, docs: Mutex::new(docs.unwrap_or_default()) }
    }

    pub fn all(&self) -> Docs {
        self.docs.lock().unwrap().clone()
    }

    /// Grava se `rev` ainda for a versão atual. Se não for, devolve a atual e quem pediu refaz a mudança sobre ela.
    pub fn put(&self, key: &str, rev: u64, value: Value) -> Result<(bool, Doc), String> {
        if !KEYS.contains(&key) || !value.is_object() || value.to_string().len() > MAX {
            return Err("dados inválidos".into());
        }
        let mut docs = self.docs.lock().unwrap();
        let now = docs.get(key).cloned().unwrap_or(Doc { rev: 0, value: Value::Null });
        if now.rev != rev {
            return Ok((false, now));
        }
        let doc = Doc { rev: rev + 1, value };
        let mut next = docs.clone();
        next.insert(key.into(), doc.clone());
        write(&self.file, &serde_json::to_vec(&next).map_err(|e| e.to_string())?).map_err(|e| e.to_string())?;
        *docs = next;
        Ok((true, doc))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn a_late_change_does_not_erase_a_newer_one() {
        let dir = std::env::temp_dir().join(format!("vice-codex-store-{}", std::process::id()));
        let file = dir.join("progress.json");
        let s = Store::open(file.clone());
        assert!(s.put(KEYS[0], 0, json!({"a": 1})).unwrap().0);
        let (saved, now) = s.put(KEYS[0], 0, json!({"b": 1})).unwrap();
        assert_eq!((saved, now.rev, now.value), (false, 1, json!({"a": 1})));
        assert!(s.put("outra", 0, json!({})).is_err());
        assert_eq!(Store::open(file).all(), s.all());
        std::fs::remove_dir_all(dir).unwrap();
    }
}
