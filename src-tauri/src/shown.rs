//! O que a tela mostra de um save. O app e o leitor do site (../reader) usam o mesmo.

use crate::completion::{completion, Completion};
use crate::finished::{finished, fog, Finished, Fog};
use crate::save::Save;
use serde::Serialize;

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

pub fn show(save: Save) -> Result<Read, String> {
    let stats = save.stats()?;
    Ok(Read { fog: fog(&save.revealed()), finished: finished(&save, &stats), completion: completion(&stats), awards: save.awards().ok(), position: save.position(), label: save.label, saved_at: save.saved_at, percent: save.percent })
}
