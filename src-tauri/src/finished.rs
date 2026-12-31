//! O que o save diz que já foi feito: missões e operações de gangue.
//!
//! `missions.json`: nome da missão -> partes ([registros], dono das medalhas), do Save Garage (NotHGM, GPL-3.0).
//! `gangs.json`: dono da operação -> ponto do mapa, com os nomes da gta6-hash-database (MIT).
//! `done.json`: armas únicas (nomes do Astra XO, GPL-3.0), lojas e bancos roubados e encontros vistos (gta6-hash-database).
//! `collect.json`: colecionáveis, espécies, veículos e ferramentas, montado por tools/build_save_data.py.

use crate::save::{Save, Stats};
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, HashMap, HashSet};
use std::sync::LazyLock;

/// joaat("highestmedal"): acima de zero depois de terminar a missão.
const MEDAL: u32 = 0x88B7_A27F;
/// Acima de zero para as operações limpas; em 15 saves, só uma vez ficou uma operação abaixo da conta do jogo.
const CLEARED: u32 = 0x7B9F_9321;

type Parts = Vec<(Vec<u32>, Option<u32>)>;
static MISSIONS: LazyLock<BTreeMap<String, Parts>> = LazyLock::new(|| serde_json::from_str(include_str!("missions.json")).unwrap());
static GANGS: LazyLock<HashMap<u32, String>> = LazyLock::new(|| serde_json::from_str(include_str!("gangs.json")).unwrap());

/// joaat("kitcollected"): acima de zero depois de pegar aquela arma, mesmo que já a tenha perdido.
const KIT: u32 = 0xBB8D_6A51;
/// Bit do local de roubo com tudo levado: caixa, cofre e cofre-forte, quando há.
const CLEANED: u32 = 0x80;

#[derive(Deserialize)]
struct Done {
    /// Conjunto da arma -> (nome, pontos do mapa).
    kits: HashMap<u32, (String, Vec<String>)>,
    /// (Locais no save com o mesmo nome, pontos do mapa).
    robberies: Vec<(Vec<String>, Vec<String>)>,
    /// Encontro -> (nome do roteiro, pontos do mapa).
    events: HashMap<u32, (String, Vec<String>)>,
}
static DONE: LazyLock<Done> = LazyLock::new(|| serde_json::from_str(include_str!("done.json")).unwrap());

#[derive(Deserialize)]
struct Group {
    id: String,
    keys: Vec<u32>,
    /// Pontos do mapa que a coleção completa fecha; vazio quando o mapa traz outras coisas junto.
    spots: Vec<String>,
}
#[derive(Deserialize)]
struct Collect {
    /// Colecionável ou carro único -> pontos do mapa.
    spots: HashMap<u32, Vec<String>>,
    groups: Vec<Group>,
    /// Espécie e veículo, pelo nome.
    animals: HashMap<u32, String>,
    vehicles: HashMap<u32, String>,
    /// Estatística -> qualificador -> ponto do mapa já usado.
    venues: HashMap<u32, HashMap<u32, String>>,
    tools: HashMap<u32, String>,
}
static COLLECT: LazyLock<Collect> = LazyLock::new(|| serde_json::from_str(include_str!("collect.json")).unwrap());
/// joaat de "kills", "totalcaught", "huntinganimalssold" e "acquired".
const KILLS: u32 = 0x9752_184E;
const CAUGHT: u32 = joaat("totalcaught");
const SOLD: u32 = 0x2E2B_4701;
const ACQUIRED: u32 = joaat("acquired");
/// "huntingsetscompleted": painéis de alvos do Bret já entregues, de 15.
const DECKS: u32 = joaat("huntingsetscompleted");
const CASH: u32 = joaat("huntingcashcollected");
/// O mais que o Bret paga por um animal raro. Dois lendários usam o registro do raro da mesma cor: só o preço os separa.
const RARE_MAX: f64 = 3650.0;
/// Raro, lendário que se esconde nele e o menor preço desse lendário.
const DISGUISED: [(&str, &str, f64); 2] = [("alligator_rare_albino", "alligator_legendary_golf", 14250.0), ("panther_rare_black", "panther_gang", 7400.0)];
/// Lendários e onde cada um vive no mapa.
const LAIRS: [(&str, &[&str]); 11] = [
    ("crocodile_legendary", &["hunting-013", "hunting-090"]),
    ("alligator_legendary_golf", &["hunting-051"]),
    ("alligator_legendary_swamp", &["hunting-031", "hunting-070"]),
    ("boar_legendary", &["hunting-022"]),
    ("fox_legendary", &["hunting-063"]),
    ("coyote_legendary", &["hunting-062"]),
    ("panther_legendary", &["hunting-091"]),
    ("panther_gang", &["hunting-042"]),
    ("bear_americanblack_legendary", &["hunting-012"]),
    ("deer_legendary", &["hunting-008"]),
    ("crab_mutated", &["hunting-018"]),
];
/// Cofres do map.json: (ponto, x, y), nas coordenadas do mapa.
static SAFES: LazyLock<Vec<(String, f64, f64)>> = LazyLock::new(|| serde_json::from_str(include_str!("safes.json")).unwrap());
/// Até onde o lugar do roubo pode ficar do cofre, em metros.
const NEAR: f64 = 15.0;

/// Os cofres do mapa que ficam neste lugar do jogo: o mais perto e os que o mapa repetiu ao lado dele.
fn safes_at((x, y): (f64, f64)) -> Vec<String> {
    let (x, y) = (x / 2.0 + 6144.0, 6144.0 - y / 2.0);
    let far = |s: &(String, f64, f64)| (s.1 - x).hypot(s.2 - y) * 2.0;
    let best = SAFES.iter().map(far).fold(f64::INFINITY, f64::min);
    SAFES.iter().filter(|s| best <= NEAR && far(s) <= best + 2.0).map(|s| s.0.clone()).collect()
}

/// Regiões com contorno no map.json e o nome que o jogo dá a cada uma na lista da névoa.
const REGIONS: [(&str, &str); 9] = [("vice-city", "vicecity"), ("vice-beach", "vice_beach"), ("hamlet", "hamlet"), ("capri", "capri"), ("key-lento", "keylento"), ("watson-bay", "watsonbay"), ("port-gellhorn", "portgellhorn"), ("ambrosia", "ambrosia"), ("waning-sands", "waningsands")];

/// O joaat dos jogos da Rockstar.
const fn joaat(text: &str) -> u32 {
    let (b, mut h, mut i) = (text.as_bytes(), 0u32, 0);
    while i < b.len() {
        h = h.wrapping_add(b[i] as u32);
        h = h.wrapping_add(h << 10);
        h ^= h >> 6;
        i += 1;
    }
    let h = h.wrapping_add(h << 3);
    let h = h ^ (h >> 11);
    h.wrapping_add(h << 15)
}

/// A névoa do mapa: quantas áreas já saíram dela e quais regiões do map.json ainda estão cobertas.
#[derive(Serialize, Clone, Debug, PartialEq)]
pub struct Fog {
    pub areas: usize,
    pub covered: Vec<&'static str>,
}
pub fn fog(revealed: &HashSet<u32>) -> Option<Fog> {
    let covered = REGIONS.iter().filter(|r| !revealed.contains(&joaat(&format!("region_{}", r.1)))).map(|r| r.0).collect();
    (!revealed.is_empty()).then(|| Fog { areas: revealed.len(), covered })
}

#[derive(Serialize, Clone, Debug, Default, PartialEq)]
pub struct Finished {
    /// Nomes, iguais aos de public/data/missions.json.
    pub missions: Vec<String>,
    /// Pontos do mapa.
    pub spots: Vec<String>,
    /// Armas únicas que já passaram pela mão, pelo nome.
    pub weapons: Vec<String>,
    /// Encontros vistos, pelo nome do roteiro.
    pub events: Vec<String>,
    /// Todas as missões e tarefas registradas (hash).
    pub tasks: Vec<String>,
    /// Espécie -> 1 no compêndio, 2 caçada ou pescada, 4 vendida ao Bret (somados).
    pub animals: BTreeMap<String, u8>,
    /// Veículos do compêndio, com os nomes de public/data/vehicles.json.
    pub vehicles: Vec<String>,
    /// Equipamentos obtidos.
    pub tools: Vec<String>,
    /// Coleção -> (achados, total).
    pub counts: BTreeMap<String, (usize, usize)>,
    /// Painéis de alvos do Bret entregues; None se o save não trouxer a conta.
    pub decks: Option<u32>,
}

impl Finished {
    /// O jogo só guarda os roubos recentes. Um save mais antigo da mesma história devolve os cofres que este esqueceu;
    /// é a mesma história se tudo o que ele já tinha continua aqui.
    pub fn recall(&mut self, older: &Finished) {
        let safe = |s: &&String| s.starts_with("safe-");
        if older.tasks.iter().all(|t| self.tasks.contains(t)) && older.spots.iter().filter(|s| !safe(s)).all(|s| self.spots.contains(s)) {
            self.spots.extend(older.spots.iter().filter(safe).cloned());
            self.spots.sort();
            self.spots.dedup();
        }
    }
}

/// Os itens com valor acima de zero nesta estatística.
fn quals(stats: &Stats, base: u32) -> Vec<u32> {
    stats.iter().filter(|(k, v)| k.0 == base && **v > 0.0).map(|(k, _)| k.1).collect()
}

pub fn finished(save: &Save, stats: &Stats) -> Finished {
    let records = save.finished();
    let owners = |base: u32| stats.iter().filter(move |(k, v)| k.0 == base && **v > 0.0).map(|(k, _)| k.2);
    let medals: Vec<u32> = owners(MEDAL).collect();
    let part = |(ids, owner): &(Vec<u32>, Option<u32>)| if ids.is_empty() { owner.is_some_and(|o| medals.contains(&o)) } else { ids.iter().any(|i| records.contains(i)) };
    let mut missions: Vec<String> = MISSIONS.iter().filter(|(_, p)| p.iter().all(part)).map(|(n, _)| n.clone()).collect();
    // sem registro próprio no save: a missão seguinte só abre com esta feita
    let tool = |t: &str| stats.iter().any(|(k, v)| k.0 == ACQUIRED && k.1 == joaat(t) && *v > 0.0);
    let after = |l: &[&str]| l.iter().any(|n| missions.iter().any(|m| m == n));
    let inferred = [("Pool Day", after(&["Lawyer Up", "Company Cars"])), ("Clonin' Keys, Makin' Gs", tool("keycloner"))];
    for (name, done) in inferred {
        if done && !missions.iter().any(|m| m == name) {
            missions.push(name.to_string());
        }
    }
    missions.sort();
    let mut spots: Vec<String> = owners(CLEARED).filter_map(|o| GANGS.get(&o).cloned()).collect();

    let kits: HashSet<u32> = stats.iter().filter(|(k, v)| k.0 == KIT && **v > 0.0).map(|(k, _)| k.1).collect();
    let kits = DONE.kits.iter().filter(|(h, _)| kits.contains(h)).map(|(_, k)| k);
    let mut weapons: Vec<String> = kits.clone().map(|k| k.0.clone()).collect();
    spots.extend(kits.flat_map(|k| k.1.clone()));

    // nomes repetidos (duas agências do mesmo banco): só conta com todas limpas
    let robbed = save.robbed(CLEANED);
    spots.extend(DONE.robberies.iter().filter(|r| r.0.iter().all(|h| robbed.contains(h))).flat_map(|r| r.1.clone()));

    let met = save.met();
    let met = DONE.events.iter().filter(|(h, _)| met.contains(h)).map(|(_, e)| e);
    let mut events: Vec<String> = met.clone().map(|e| e.0.clone()).collect();
    spots.extend(met.flat_map(|e| e.1.clone()));

    let got = save.collected();
    let studied = save.compendium();
    spots.extend(COLLECT.spots.iter().filter(|(h, _)| got.contains(h) || studied.contains(h)).flat_map(|(_, s)| s.clone()));
    let mut counts = BTreeMap::new();
    if !got.is_empty() {
        for g in &COLLECT.groups {
            let n = g.keys.iter().filter(|k| got.contains(k)).count();
            // com a coleção inteira na mão, não sobra nada dela no mapa
            if n == g.keys.len() {
                spots.extend(g.spots.clone());
            }
            counts.insert(g.id.clone(), (n, g.keys.len()));
        }
    }

    let mut animals = BTreeMap::new();
    for (flag, hashes) in [(1, studied.iter().copied().collect::<Vec<_>>()), (2, quals(stats, KILLS)), (2, quals(stats, CAUGHT)), (4, quals(stats, SOLD))] {
        for a in hashes.iter().filter_map(|h| COLLECT.animals.get(h)) {
            *animals.entry(a.clone()).or_insert(0) |= flag;
        }
    }
    for (rare, legend, least) in DISGUISED {
        let of = |base: u32| stats.iter().filter(|(k, _)| k.0 == base && COLLECT.animals.get(&k.1).is_some_and(|a| a == rare)).map(|(_, v)| *v).fold(0.0, f64::max);
        let (sold, cash) = (of(SOLD), of(CASH));
        if cash >= least && cash > sold * RARE_MAX {
            animals.insert(legend.to_string(), 6);
        }
    }
    spots.extend(LAIRS.iter().filter(|(a, _)| animals.get(*a).is_some_and(|f| f & 6 != 0)).flat_map(|(_, s)| s.iter().map(|s| s.to_string())));
    spots.extend(save.safes().into_iter().flat_map(safes_at));
    let mut vehicles: Vec<String> = studied.iter().filter_map(|h| COLLECT.vehicles.get(h).cloned()).collect();
    let mut tools: Vec<String> = quals(stats, ACQUIRED).iter().filter_map(|h| COLLECT.tools.get(h).cloned()).collect();
    for (base, used) in &COLLECT.venues {
        spots.extend(quals(stats, *base).iter().filter_map(|h| used.get(h).cloned()));
    }
    let decks = stats.iter().filter(|(k, _)| k.0 == DECKS).map(|(_, v)| *v as u32).max();
    // o painel 13 em diante é um lendário só, com ponto próprio
    spots.extend((1..=decks.unwrap_or(0).min(12)).map(|n| format!("target-deck-{n:03}")));

    let mut tasks: Vec<String> = records.iter().map(|h| format!("{h:08x}")).collect();
    for l in [&mut spots, &mut weapons, &mut events, &mut tasks, &mut vehicles, &mut tools] {
        l.sort();
        l.dedup();
    }
    Finished { missions, spots, weapons, events, tasks, animals, vehicles, tools, counts, decks }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::save::{decode, tests::make};

    #[test]
    fn fog_covers_what_the_save_does_not_list() {
        assert_eq!(joaat("highestmedal"), MEDAL);
        let seen = REGIONS[1..].iter().map(|r| joaat(&format!("region_{}", r.1))).collect();
        assert_eq!(fog(&seen), Some(Fog { areas: 8, covered: vec!["vice-city"] }));
        assert_eq!(fog(&HashSet::new()), None);
    }

    #[test]
    fn a_mission_needs_its_record() {
        let save = decode(&make(&[(0, 1.0)])).unwrap();
        let gang = *GANGS.keys().next().unwrap();
        let owner = MISSIONS["Daily Driver"][0].1.unwrap();
        let stats = Stats::from([((MEDAL, 0, owner), 1.0), ((CLEARED, 0, gang), 2.0), ((CLEARED, 0, 7), 2.0)]);
        let got = finished(&save, &stats);
        assert_eq!(got.missions, ["Daily Driver", "Prologue"]);
        assert_eq!(got.spots, [GANGS[&gang].clone()]);
        assert_eq!(finished(&save, &Stats::new()).missions, ["Prologue"]);
        assert_eq!(got.tasks.len(), save.finished().len());
    }

    #[test]
    fn weapons_come_from_the_kit_record() {
        assert_eq!(joaat("kitcollected"), KIT);
        assert!(DONE.kits.len() >= 130 && DONE.robberies.len() > 130);
        assert!(DONE.events.iter().all(|(h, e)| joaat(&e.0) == *h));
        let save = decode(&make(&[(0, 1.0)])).unwrap();
        let (hash, kit) = DONE.kits.iter().find(|(_, k)| k.0 == "CPD Moreland 850").unwrap();
        let got = finished(&save, &Stats::from([((KIT, *hash, 0), 1.0), ((KIT, 5, 0), 1.0)]));
        assert_eq!(got.weapons, ["CPD Moreland 850"]);
        assert_eq!(got.spots, kit.1);
    }

    #[test]
    fn collections_and_species_come_from_the_tables() {
        assert_eq!((joaat("kills"), joaat("huntinganimalssold")), (KILLS, SOLD));
        assert_eq!((COLLECT.animals.len(), COLLECT.tools.len()), (280, 12));
        assert!(COLLECT.vehicles.len() > 250);
        let size = |id: &str| COLLECT.groups.iter().find(|g| g.id == id).map(|g| g.keys.len());
        assert_eq!((size("murais"), size("cartas"), size("tesouros"), size("cestas")), (Some(5), Some(480), Some(30), Some(100)));
        assert!(COLLECT.groups.iter().find(|g| g.id == "murais").unwrap().keys.iter().all(|k| COLLECT.spots[k].len() == 1));
        let save = decode(&make(&[(0, 1.0)])).unwrap();
        let species = *COLLECT.animals.iter().find(|a| a.1 == "crocodile_legendary").unwrap().0;
        let stats = Stats::from([((KILLS, species, 0), 1.0), ((SOLD, species, 0), 1.0), ((ACQUIRED, joaat("keycloner"), 0), 1.0), ((DECKS, 0, 0), 3.0), ((DECKS, 5, 0), 0.0)]);
        let got = finished(&save, &stats);
        assert_eq!(got.animals["crocodile_legendary"], 6);
        assert_eq!((got.tools, got.decks), (vec!["keycloner".to_string()], Some(3)));
        assert_eq!(got.spots, ["hunting-013", "hunting-090", "target-deck-001", "target-deck-002", "target-deck-003"]);
        assert!(got.missions.contains(&"Clonin' Keys, Makin' Gs".to_string()) && !got.missions.contains(&"Pool Day".to_string()));
    }

    #[test]
    fn a_disguised_legend_shows_in_the_price() {
        let save = decode(&make(&[(0, 1.0)])).unwrap();
        let rare = joaat("discoverable_name_alligator_rare_albino");
        let hunt = |sold: f64, cash: f64| finished(&save, &Stats::from([((SOLD, rare, 0), sold), ((CASH, rare, 0), cash)])).animals.contains_key("alligator_legendary_golf");
        assert!(hunt(1.0, 25000.0) && hunt(2.0, 17900.0));
        // cinco raros comuns somam mais que um lendário, mas não passam do teto
        assert!(!hunt(1.0, 3650.0) && !hunt(5.0, 18250.0) && !hunt(0.0, 0.0));
    }

    #[test]
    fn older_saves_of_the_same_story_bring_safes_back() {
        let made = |tasks: &[&str], spots: &[&str]| Finished { tasks: tasks.iter().map(|s| s.to_string()).collect(), spots: spots.iter().map(|s| s.to_string()).collect(), ..Default::default() };
        let mut now = made(&["a", "b"], &["card-1", "safe-002"]);
        now.recall(&made(&["a"], &["card-1", "safe-001"]));
        assert_eq!(now.spots, ["card-1", "safe-001", "safe-002"]);
        now.recall(&made(&["a"], &["card-9", "safe-003"]));
        now.recall(&made(&["c"], &["safe-004"]));
        assert_eq!(now.spots.len(), 3);
    }

    #[test]
    fn an_open_safe_is_found_by_its_place() {
        let s = &SAFES[0];
        let place = ((s.1 - 6144.0) * 2.0 + 3.0, (6144.0 - s.2) * 2.0);
        assert!(safes_at(place).contains(&s.0));
        assert!(safes_at((90000.0, 90000.0)).is_empty());
    }

    /// Confere com os saves deste computador: `cargo test real -- --ignored --nocapture`.
    #[test]
    #[ignore]
    fn real_saves_say_what_was_done() {
        for port in crate::save::find_ports() {
            for (name, file) in crate::save::story_files(&port) {
                let Ok(save) = crate::save::read(&file) else { continue };
                let f = finished(&save, &save.stats().unwrap());
                println!("{name}: {} missões, {} pontos, {} armas, {:?}, {} tarefas, {} animais, {} veículos, {:?}, {:?}, {:?} painéis", f.missions.len(), f.spots.len(), f.weapons.len(), f.events, f.tasks.len(), f.animals.len(), f.vehicles.len(), f.tools, f.counts, f.decks);
            }
        }
    }
}
