//! A lista de 100% do jogo, com os números que o próprio save guarda.
//!
//! O jogo grava, por requisito, quanto por cento da meta já foi cumprido. As metas vêm da gta.wiki
//! ("100% Completion in GTA VI"); a de gangues é 39, como na gta6-hash-database e nos saves conferidos
//! (a wiki diz 40). Nomes, grupos e ligação com o mapa ficam na tela: `src/guide.ts`.

use crate::save::{Stats, TOTAL_PROGRESS, WHOLE_GAME};
use serde::Serialize;

const STORY: u32 = 0xAE6E_9C22;

struct Requirement {
    key: u32,
    id: &'static str,
    goal: u32,
}
const fn r(key: u32, id: &'static str, goal: u32) -> Requirement {
    Requirement { key, id, goal }
}
const REQUIREMENTS: [Requirement; 34] = [
    r(0x9CF7_E52D, "optional-tasks", 100),
    r(0x3361_65A1, "gangs", 39),
    r(0xFF8E_60AB, "banks", 22),
    r(0x7AEE_1FA5, "vaults", 8),
    r(0x394A_10CC, "payday", 7),
    r(0x03DB_1CA3, "smash", 34),
    r(0x9FD5_C77F, "holdups", 50),
    r(0x45D2_D4C4, "sold-vehicles", 200000),
    r(0x986F_9D9B, "sold-drugs", 100000),
    r(0x830D_57D1, "sold-jewelry", 100000),
    r(0xF210_0F6E, "sold-cash", 250000),
    r(0x66D7_B9DD, "flamingos", 100),
    r(0x0905_5145, "cards", 15),
    r(0x3854_E2D1, "waink", 100),
    r(0xA224_761E, "books", 30),
    r(0x3C1F_F692, "underwater", 33),
    r(0x064B_814A, "kenton", 5),
    r(0xE07D_DDC2, "meditation", 15),
    r(0x69ED_6ABB, "playlists", 2),
    r(0x8B41_AF94, "styles", 70),
    r(0x0A1A_8FE7, "stunts", 300),
    r(0x5768_2BAB, "hoops", 90),
    r(0xA1A4_B648, "challenges", 70),
    r(0xD70B_B3FC, "races", 30),
    r(0x785B_43AA, "race-challenges", 10),
    r(0xED95_C41D, "drones", 42),
    r(0x3568_F5FE, "range", 42),
    r(0xE922_06E3, "arcade", 4),
    r(0xDA95_6BAB, "pool", 5),
    r(0xEF2D_00A2, "golf", 2),
    r(0xA49F_352B, "hunting", 15),
    r(0x7FDA_F325, "vehicles", 200),
    r(0x7F85_CC27, "weapons", 50),
    r(0xE759_C3F0, "animals", 100),
];

#[derive(Serialize, Clone, Debug, PartialEq)]
pub struct Item {
    pub id: &'static str,
    pub goal: u32,
    /// None: o save não traz o número. O app não inventa zero.
    pub done: Option<u32>,
}

#[derive(Serialize, Clone, Debug)]
pub struct Completion {
    pub overall: Option<f64>,
    pub story: Option<f64>,
    pub items: Vec<Item>,
}

/// A lista sem save nenhum: só o que o jogo pede.
pub fn goals() -> Vec<Item> {
    REQUIREMENTS.iter().map(|r| Item { id: r.id, goal: r.goal, done: None }).collect()
}

pub fn completion(stats: &Stats) -> Completion {
    let get = |key: u32| stats.get(&(TOTAL_PROGRESS, key, WHOLE_GAME)).copied().filter(|v| v.is_finite());
    let items = REQUIREMENTS
        .iter()
        .map(|r| Item { id: r.id, goal: r.goal, done: get(r.key).map(|p| ((p * r.goal as f64 / 100.0).round() as u32).min(r.goal)) })
        .collect();
    Completion { overall: get(0), story: get(STORY), items }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::save::{decode, tests::make};
    use std::collections::HashSet;

    #[test]
    fn turns_percent_into_counts() {
        let c = completion(&decode(&make(&[(0, 75.2), (STORY, 100.0), (0x66D7_B9DD, 5.0), (0x3361_65A1, 69.230774)])).unwrap().stats().unwrap());
        let done = |id| c.items.iter().find(|i| i.id == id).unwrap().done;
        assert_eq!((c.overall, c.story), (Some(75.2), Some(100.0)));
        assert_eq!((done("flamingos"), done("gangs")), (Some(5), Some(27)));
        assert_eq!(done("hoops"), None); // o save não diz: não vira zero
    }

    #[test]
    fn requirements_are_unique() {
        assert_eq!(REQUIREMENTS.iter().map(|r| r.key).collect::<HashSet<_>>().len(), REQUIREMENTS.len());
        assert_eq!(REQUIREMENTS.iter().map(|r| r.id).collect::<HashSet<_>>().len(), REQUIREMENTS.len());
    }
}
