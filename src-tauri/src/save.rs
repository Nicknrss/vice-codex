//! Lê (nunca grava) um save de história do GTA 6, como os ports de PC o guardam.
//!
//! Arquivo: cabeçalho ASAV de 0x170 bytes, AES-256-CTR, bloco LZ4 e, dentro, um JSAV: um índice de seções
//! e um JSON por seção. As chaves são hashes (joaat) dos nomes.
//!
//! O formato e as constantes vêm do leitor do VIceStation (GPL-3.0), portado do Makita Launcher (GPL-3.0),
//! que se apoia na pesquisa do Save Garage. A lista de seções segue o FORMAT.txt de 0x000NULL (MIT).

use aes::cipher::{KeyIvInit, StreamCipher};
use serde_json::Value;
use std::collections::{HashMap, HashSet};
use std::path::{Path, PathBuf};

const HEADER: usize = 0x170;
const TAG: usize = 32;
const MAX_SAVE: usize = 32 << 20;
const MAX_DECODED: usize = 64 << 20;
/// Névoa do mapa: as áreas que o jogador já revelou.
const FOG: u32 = 0x6AC5_93CA;
const TITLE_ID: &str = "7952987A";
/// Iguais para todo mundo: não dependem de conta nem de jogador.
const KEY: [u8; 32] = [
    0x76, 0xa1, 0x50, 0x74, 0xd1, 0xda, 0xee, 0xa8, 0x7a, 0x1d, 0x19, 0xef, 0xac, 0x61, 0xe8, 0xba, 0xb3, 0xcc, 0xe5, 0xa1, 0x96, 0x58, 0xc5, 0xf5,
    0xcb, 0x99, 0x8d, 0x22, 0x61, 0x91, 0x9e, 0xb2,
];
const COUNTER: [u8; 16] = [0x63, 0x70, 0xed, 0xc3, 0xc5, 0x8a, 0xa5, 0x6e, 0xaa, 0xc4, 0x55, 0x0b, 0x68, 0x55, 0x6e, 0x06];

const STATS: u32 = 0x0635_CBD9;
const PLAYER: u32 = 0xE528_FE31;
const AWARDS: u32 = 0x3000_010D;
const DONE: u32 = 0x5299_E475;
/// Lugares descobertos e o que já foi levado de cada um.
const PLACES: u32 = 0x940E_954D;
/// Encontros de rua: quantas vezes cada um apareceu e quantas o jogador participou.
const MEETINGS: u32 = 0x749D_FFA7;
/// Colecionáveis: os únicos (722) e os que se repetem (887), cada um com o seu estado.
const COLLECTED: u32 = 0xE4FC_C5FA;
/// O compêndio do celular: pessoas, animais, veículos e armas já descobertos.
const COMPENDIUM: u32 = 0xDBF7_1C51;
/// Os roubos recentes, com o lugar e o estado de cada cofre.
const ROBBERY: u32 = 0x3A4C_BF5D;
/// Dono "o jogo todo"; Jason e Lucia têm os seus.
pub const WHOLE_GAME: u32 = 0x5B5E_EFFE;
/// Base "totalprogressmade": a lista de 100% do próprio jogo.
pub const TOTAL_PROGRESS: u32 = 0xD352_6971;

pub type Result<T> = std::result::Result<T, String>;
pub type Stats = HashMap<(u32, u32, u32), f64>;

fn bad<T>(why: &str) -> Result<T> {
    Err(why.to_string())
}

/// Jenkins one-at-a-time com bytes com sinal, pulando o próprio campo da soma.
fn header_checksum(head: &[u8]) -> u32 {
    let mut x: u32 = 0x4BF6_72ED;
    for (i, &b) in head[..HEADER].iter().enumerate() {
        let b = if (0x160..0x164).contains(&i) { 0 } else { b as i8 as i32 as u32 };
        x = x.wrapping_add(b);
        x = x.wrapping_add(x << 10);
        x ^= x >> 6;
    }
    x = x.wrapping_add(x << 3);
    x ^= x >> 11;
    x.wrapping_add(x << 15)
}

/// Descompacta um bloco LZ4 puro, conferindo os limites e o tamanho final.
fn lz4_block(src: &[u8], size: usize) -> Result<Vec<u8>> {
    const CUT: &str = "bloco LZ4 cortado";
    const WRONG: &str = "bloco LZ4 inválido";
    let mut out = Vec::with_capacity(size);
    let mut i = 0;
    let next = |i: &mut usize| -> Result<usize> {
        let b = *src.get(*i).ok_or(CUT)?;
        *i += 1;
        Ok(b as usize)
    };
    let length = |i: &mut usize, mut n: usize| -> Result<usize> {
        if n == 15 {
            loop {
                let b = next(i)?;
                n += b;
                if b != 255 {
                    break;
                }
            }
        }
        Ok(n)
    };
    while i < src.len() {
        let token = next(&mut i)?;
        let n = length(&mut i, token >> 4)?;
        let literals = src.get(i..i + n).ok_or(CUT)?;
        if out.len() + n > size {
            return bad(WRONG);
        }
        out.extend_from_slice(literals);
        i += n;
        if i == src.len() {
            break;
        }
        let back = next(&mut i)? | next(&mut i)? << 8;
        let n = length(&mut i, token & 15)? + 4;
        if back == 0 || back > out.len() || out.len() + n > size {
            return bad(WRONG);
        }
        // byte a byte: as cópias do LZ4 podem se sobrepor
        for at in out.len() - back..out.len() - back + n {
            out.push(out[at]);
        }
    }
    if out.len() != size {
        return bad("bloco LZ4 com tamanho errado");
    }
    Ok(out)
}

fn u32_at(b: &[u8], at: usize) -> Result<u32> {
    b.get(at..at + 4).map(|s| u32::from_le_bytes(s.try_into().unwrap())).ok_or_else(|| "arquivo cortado".into())
}

pub struct Save {
    pub label: String,
    /// Segundos desde 1970.
    pub saved_at: u64,
    pub percent: f32,
    data: Vec<u8>,
    index: HashMap<u32, (usize, usize)>,
}

impl Save {
    /// O conteúdo de uma seção, já fora dos dois invólucros.
    pub fn section(&self, name: u32) -> Result<Value> {
        let (at, size) = *self.index.get(&name).ok_or_else(|| format!("save sem a seção {name:08x}"))?;
        let unreadable = || format!("seção {name:08x} ilegível");
        let mut raw = self.data.get(at..at + size).ok_or_else(unreadable)?;
        while let [rest @ .., 0] = raw {
            raw = rest;
        }
        let mut root: Value = serde_json::from_slice(raw).map_err(|_| unreadable())?;
        let outer = root.as_object_mut().and_then(|o| o.values_mut().next()).ok_or_else(unreadable)?;
        outer.get_mut(format!("$0x{name:08x}")).map(Value::take).ok_or_else(unreadable)
    }

    /// Todas as estatísticas: (base, qualificador, dono) -> valor.
    pub fn stats(&self) -> Result<Stats> {
        let s = self.section(STATS)?;
        let names = |k: &str| -> Vec<u32> { list(&s[k]).iter().map(|v| *v as i64 as u32).collect() };
        let (bases, quals, owners) = (names("$0x50983a95"), names("$0x592f1d24"), names("$0xe93457ea"));
        let mut out = HashMap::new();
        for table in s.as_object().into_iter().flat_map(|o| o.values()) {
            if table.get("$0x92f37a48").is_none() {
                continue;
            }
            let col = |k: &str| list(&table[k]);
            let (b, q, o, v) = (col("$0x92f37a48"), col("$0x4d20ff5b"), col("$0x46be9d78"), col("$0x450ce2f0"));
            for (((b, q), o), v) in b.iter().zip(&q).zip(&o).zip(&v) {
                if let (Some(b), Some(q), Some(o)) = (bases.get(*b as usize), quals.get(*q as usize), owners.get(*o as usize)) {
                    out.insert((*b, *q, *o), *v);
                }
            }
        }
        Ok(out)
    }

    /// Onde o personagem estava ao salvar, em coordenadas do jogo.
    pub fn position(&self) -> Option<(f64, f64)> {
        let s = self.section(PLAYER).ok()?;
        let p = &s["$0x0c928991"];
        Some((p["$x"].as_f64()?, p["$y"].as_f64()?))
    }

    /// As missões e tarefas concluídas (hash). Vazio se o save não trouxer a lista.
    pub fn finished(&self) -> HashSet<u32> {
        let Ok(s) = self.section(DONE) else { return HashSet::new() };
        let records = s["$0x45a134ec"]["$0x7ed0c5af"].as_array();
        records.into_iter().flatten().filter_map(|r| u32::from_str_radix(r["$0xea0ddfb4"]["$data"].as_str()?.trim_start_matches("0x"), 16).ok()).collect()
    }

    /// Os locais de roubo (hash em texto) com este bit ligado.
    pub fn robbed(&self, bit: u32) -> HashSet<String> {
        let Ok(s) = self.section(PLACES) else { return HashSet::new() };
        let on = |r: &&Value| r["$0x56df0684"].as_i64().is_some_and(|f| f as u32 & bit != 0);
        s["$0xe7c7e525"].as_array().into_iter().flatten().filter(on).filter_map(|r| Some(r["$0xacec22be"]["$data"].as_str()?.trim_start_matches("0x").to_string())).collect()
    }

    /// Os encontros de rua (hash do roteiro) em que o jogador já se meteu.
    pub fn met(&self) -> HashSet<u32> {
        let Ok(s) = self.section(MEETINGS) else { return HashSet::new() };
        let e = &s["$0x4355c489"];
        list(&e["$0x126c38b0"]).iter().zip(list(&e["$0xda3b659a"])).filter(|(_, n)| *n > 0.0).map(|(h, _)| *h as i64 as u32).collect()
    }

    /// Os colecionáveis achados (hash): estado 5 = achado, 7 = já entregue.
    pub fn collected(&self) -> HashSet<u32> {
        let Ok(s) = self.section(COLLECTED) else { return HashSet::new() };
        let found = |t: &Value| -> Vec<u32> { list(&t["$0x2c99b768"]).iter().zip(list(&t["$0xcab27d5f"])).filter(|(_, n)| matches!(*n as i64, 5 | 7)).map(|(h, _)| *h as i64 as u32).collect() };
        ["$0xbc515b02", "$0xa474d047"].iter().flat_map(|t| found(&s[*t])).collect()
    }

    /// Tudo que já entrou no compêndio (hash), de pessoas a veículos.
    pub fn compendium(&self) -> HashSet<u32> {
        let Ok(s) = self.section(COMPENDIUM) else { return HashSet::new() };
        s["$0x1b02caf4"].as_array().into_iter().flatten().flat_map(|e| list(&e["$0x872289a1"])).map(|h| h as i64 as u32).collect()
    }

    /// Onde ficam os cofres abertos nos roubos que o save ainda guarda, em coordenadas do jogo.
    pub fn safes(&self) -> Vec<(f64, f64)> {
        let Ok(s) = self.section(ROBBERY) else { return Vec::new() };
        let h = &s["$0xb4475960"];
        let rows = |k: &str| h[k].as_array().cloned().unwrap_or_default();
        // estado 3 = aberto; 2 = fechado
        let open = |r: &Value| r["$0xd05327ee"].as_array().into_iter().flatten().any(|x| x["$0x53261866"].as_i64() == Some(3));
        let opened: HashSet<i64> = rows("$0x205b6247").iter().filter(|r| open(r)).filter_map(|r| r["$key"].as_i64()).collect();
        rows("$0xc97144d3").iter().filter(|r| r["$key"].as_i64().is_some_and(|k| opened.contains(&k))).filter_map(|r| Some((r["$0x0c928991"]["$x"].as_f64()?, r["$0x0c928991"]["$y"].as_f64()?))).collect()
    }

    /// As áreas do mapa já sem névoa (hash). Vazio se o save não trouxer a lista.
    pub fn revealed(&self) -> HashSet<u32> {
        let Ok(s) = self.section(FOG) else { return HashSet::new() };
        s["$0x31bfd061"].as_array().into_iter().flatten().filter_map(|r| u32::try_from(r["$0xbf2c8a79"].as_u64()?).ok()).collect()
    }

    /// As marcas (hash em texto) das conquistas já ganhas neste save.
    pub fn awards(&self) -> Result<Vec<String>> {
        let s = self.section(AWARDS)?;
        let set = s["$0x0d01aa6b"].as_array().into_iter().flatten().find(|x| x["$0xe3232852"]["$data"] == "0x348d4be2");
        let records = set.and_then(|x| x["$0x272d68ad"].as_array()).ok_or("save sem a lista de conquistas")?;
        Ok(records.iter().filter(|r| r["$0x5b6d61b8"] == true).filter_map(|r| r["$0xb96168ee"]["$data"].as_str().map(str::to_string)).collect())
    }
}

/// Lista do save: pura ou embrulhada em {$content, $data}, com inteiros às vezes em texto hexadecimal.
fn list(node: &Value) -> Vec<f64> {
    let items = node.as_array().or_else(|| node["$data"].as_array());
    items
        .into_iter()
        .flatten()
        .map(|v| match v {
            Value::String(s) => u32::from_str_radix(s.trim_start_matches("0x"), 16).map_or(f64::NAN, f64::from),
            Value::Bool(b) => f64::from(u8::from(*b)),
            v => v.as_f64().unwrap_or(f64::NAN),
        })
        .collect()
}

/// Título, hora e porcentagem, do cabeçalho ASAV.
fn title(head: &[u8]) -> Result<(String, u64, f32)> {
    let percent = f32::from_bits(u32_at(head, 0x158)?);
    if !head.starts_with(b"ASAV") || head.len() < HEADER || header_checksum(head) != u32_at(head, 0x160)? || !(0.0..=100.0).contains(&percent) {
        return bad("cabeçalho inválido");
    }
    let text: Vec<u16> = head[0x28..0x128].chunks_exact(2).map(|c| u16::from_le_bytes([c[0], c[1]])).take_while(|c| *c != 0).collect();
    Ok((String::from_utf16_lossy(&text), u64::from_le_bytes(head[0x20..0x28].try_into().unwrap()), percent))
}

fn open(data: Vec<u8>, (label, saved_at, percent): (String, u64, f32)) -> Result<Save> {
    if !data.starts_with(b"JSAV") {
        return bad("conteúdo inválido");
    }
    let count = u32_at(&data, 8)? as usize + u32_at(&data, 12)? as usize;
    if count == 0 || count > 4096 {
        return bad("índice inválido");
    }
    let mut index = HashMap::new();
    for i in 0..count {
        let e = 16 + i * 20;
        index.insert(u32_at(&data, e)?, (u32_at(&data, e + 12)? as usize, u32_at(&data, e + 16)? as usize));
    }
    Ok(Save { label, saved_at, percent, data, index })
}

/// O arquivo do jogo, igual no PC, no Xbox e no PS5 (só a versão do cabeçalho muda).
pub fn decode(raw: &[u8]) -> Result<Save> {
    if raw.len() <= HEADER + TAG || raw.len() > MAX_SAVE || !raw.starts_with(b"ASAV") {
        return bad("não é um save de história");
    }
    let at = |o| u32_at(raw, o).map(|v| v as usize);
    let (packed_end, decoded_end, end) = (at(0x18)?, at(0x1C)?, at(0x168)?);
    let title = title(raw)?;
    if at(8)? != 1
        || at(0x14)? != HEADER
        || end > raw.len()
        || decoded_end <= HEADER
        || decoded_end > HEADER + MAX_DECODED
        || packed_end <= HEADER
        || packed_end + TAG >= end
    {
        return bad("cabeçalho inválido");
    }
    let mut plain = raw[HEADER..end - TAG].to_vec();
    ctr::Ctr128BE::<aes::Aes256>::new(&KEY.into(), &COUNTER.into()).apply_keystream(&mut plain);
    open(lz4_block(&plain[..packed_end - HEADER], decoded_end - HEADER)?, title)
}

/// Um arquivo que a pessoa abriu no site: o save do jogo ou, do PS5, o conteúdo já aberto.
#[allow(dead_code)]
pub fn from_bytes(raw: Vec<u8>) -> Result<Save> {
    if raw.starts_with(b"JSAV") {
        return open(raw, (String::new(), 0, 0.0));
    }
    decode(&raw)
}

/// Um arquivo do disco. O save do PS5 chega já aberto (JSAV), com o cabeçalho ao lado, em `.head`.
pub fn read(file: &Path) -> Result<Save> {
    let meta = std::fs::metadata(file).map_err(|e| e.to_string())?;
    if meta.len() > MAX_DECODED as u64 {
        return bad("arquivo grande demais para ser um save");
    }
    let raw = std::fs::read(file).map_err(|e| e.to_string())?;
    if !raw.starts_with(b"JSAV") {
        return decode(&raw);
    }
    let when = || meta.modified().ok()?.duration_since(std::time::UNIX_EPOCH).ok().map(|d| d.as_secs());
    let head = std::fs::read(file.with_extension("head")).ok().and_then(|h| title(&h).ok());
    open(raw, head.unwrap_or_else(|| (String::new(), when().unwrap_or(0), 0.0)))
}

/// Os saves baixados de um console: `<slot>.sav`.
pub fn downloaded(dir: &Path) -> Vec<(String, PathBuf)> {
    let mut out: Vec<_> = std::fs::read_dir(dir).into_iter().flatten().flatten().map(|e| e.path()).filter(|p| p.extension().is_some_and(|x| x == "sav")).map(|p| (p.file_stem().unwrap_or_default().to_string_lossy().into_owned(), p)).collect();
    out.sort();
    out
}

/// manifest: textos com o tamanho (u32) antes; os dois primeiros são o nome, o resto são os arquivos.
fn blob_index(manifest: &Path, blob: &str) -> Option<usize> {
    let b = std::fs::read(manifest).ok()?;
    let (mut i, mut names) = (0, Vec::new());
    while i + 4 <= b.len() {
        let n = u32_at(&b, i).ok()? as usize;
        names.push(b.get(i + 4..i + 4 + n)?);
        i += 4 + n;
    }
    names.get(2..)?.iter().position(|n| *n == blob.as_bytes())
}

fn dirs(p: &Path) -> Vec<PathBuf> {
    std::fs::read_dir(p).into_iter().flatten().flatten().map(|e| e.path()).filter(|p| p.is_dir()).collect()
}

fn name(p: &Path) -> String {
    p.file_name().unwrap_or_default().to_string_lossy().into_owned()
}

/// Onde procurar um port: a raiz de cada disco e, fora do Windows, também a pasta pessoal e os "discos C" do Wine, do Proton e do CrossOver.
#[cfg(windows)]
fn roots() -> Vec<PathBuf> {
    (b'C'..=b'Z').map(|d| PathBuf::from(format!("{}:\\", d as char))).filter(|d| d.is_dir()).collect()
}
#[cfg(not(windows))]
fn roots() -> Vec<PathBuf> {
    let home = std::env::var_os("HOME").map(PathBuf::from).unwrap_or_default();
    let mut out = vec![home.clone(), home.join(".wine/drive_c")];
    out.extend(dirs(&home.join("Games")).into_iter().map(|p| p.join("drive_c")));
    for steam in [".local/share/Steam", ".steam/steam", ".var/app/com.valvesoftware.Steam/.local/share/Steam"] {
        out.extend(dirs(&home.join(steam).join("steamapps/compatdata")).into_iter().map(|p| p.join("pfx/drive_c")));
    }
    for bottles in [".var/app/com.usebottles.bottles/data/bottles/bottles", ".local/share/bottles/bottles", "Library/Application Support/CrossOver/Bottles"] {
        out.extend(dirs(&home.join(bottles)).into_iter().map(|p| p.join("drive_c")));
    }
    // discos montados: /mnt/x, /Volumes/x, /media/pessoa/x e /run/media/pessoa/x
    out.extend(["/mnt", "/Volumes"].iter().flat_map(|p| dirs(Path::new(p))));
    out.extend(["/media", "/run/media"].iter().flat_map(|p| dirs(Path::new(p))).flat_map(|p| dirs(&p)));
    out.retain(|p| p.is_dir());
    out
}

/// Pastas de port com saves, na raiz de cada lugar acima ou uma pasta abaixo. Só olha nomes de pasta.
pub fn find_ports() -> Vec<PathBuf> {
    ports_in(roots())
}
fn ports_in(roots: Vec<PathBuf>) -> Vec<PathBuf> {
    let has = |p: &PathBuf| p.join("data").join(TITLE_ID).join("saves").is_dir();
    let skip = ["windows", "$recycle.bin", "system volume information", "programdata", "users"];
    let mut out = Vec::new();
    for dir in roots.iter().flat_map(|r| dirs(r)).filter(|d| !skip.contains(&name(d).to_lowercase().as_str())) {
        if has(&dir) {
            out.push(dir);
        } else {
            out.extend(dirs(&dir).into_iter().take(400).filter(has));
        }
    }
    out.sort();
    out.dedup();
    out
}

/// (nome do slot, arquivo da versão mais nova e íntegra) de cada save de história de um port.
pub fn story_files(port: &Path) -> Vec<(String, PathBuf)> {
    let mut out = Vec::new();
    let root = port.join("data").join(TITLE_ID).join("saves");
    let slots = dirs(&root).iter().flat_map(|u| dirs(u)).flat_map(|c| dirs(&c)).collect::<Vec<_>>();
    for slot in slots {
        let id = name(&slot);
        if !id.starts_with("SARC") || id.ends_with(".gone") {
            continue;
        }
        if !id.contains('~') {
            // formato antigo: o arquivo fica direto na pasta
            let file = ["Save Game Data", "Save%20Game%20Data"].iter().map(|f| slot.join(f)).find(|f| f.is_file());
            out.extend(file.map(|f| (id, f)));
            continue;
        }
        let mut versions: Vec<(u32, PathBuf)> =
            dirs(&slot).into_iter().filter_map(|d| Some((name(&d).strip_prefix('v')?.parse().ok()?, d))).collect();
        versions.sort_by_key(|v| std::cmp::Reverse(v.0));
        // uma versão ainda sendo gravada não tem manifest: vale a anterior
        let file = versions.iter().find_map(|(_, d)| Some(d.join(blob_index(&d.join("manifest"), "Save Game Data")?.to_string())));
        out.extend(file.map(|f| (id, f)));
    }
    out.sort();
    out
}

/// Saves montados aqui: nenhum save de verdade entra no repositório.
#[cfg(test)]
pub mod tests {
    use super::*;
    use serde_json::json;

    fn lz4_store(data: &[u8]) -> Vec<u8> {
        let (mut out, mut n) = (vec![0xF0], data.len() - 15);
        while n >= 255 {
            out.push(255);
            n -= 255;
        }
        out.push(n as u8);
        out.extend(data);
        out
    }

    pub fn make(progress: &[(u32, f64)]) -> Vec<u8> {
        let n = progress.len();
        let ints = |v: Value| json!({"$content": "int_array", "$data": v});
        let hex: Vec<String> = progress.iter().map(|p| format!("0x{:x}", p.0)).collect();
        let values: Vec<f64> = progress.iter().map(|p| p.1).collect();
        let stats = json!({
            "$0x085ee24c": {"$0x92f37a48": ints(json!(vec![0; n])), "$0x4d20ff5b": ints(json!((0..n).collect::<Vec<_>>())),
                            "$0x46be9d78": ints(json!(vec![0; n])), "$0x450ce2f0": ints(json!(values))},
            "$0x50983a95": ints(json!([TOTAL_PROGRESS])), "$0x592f1d24": ints(json!(hex)), "$0xe93457ea": ints(json!([WHOLE_GAME]))});
        let award = |h: &str, on: bool| json!({"$0xb96168ee": {"$data": h}, "$0x5b6d61b8": on});
        let awards = json!({"$0x0d01aa6b": [{"$0xe3232852": {"$data": "0x1"}, "$0x272d68ad": []},
            {"$0xe3232852": {"$data": "0x348d4be2"}, "$0x272d68ad": [award("0xaf850e8d", true), award("0xbd49aa16", false)]}]});
        let done = json!({"$0x45a134ec": {"$0x7ed0c5af": [{"$0xea0ddfb4": {"$data": "0x62131f35"}}, {"$0xea0ddfb4": {"$data": "0x1"}}]}});
        let parts = [(DONE, done), (STATS, stats), (PLAYER, json!({"$0x0c928991": {"$x": 32.0, "$y": -64.0, "$z": 1.0}})), (AWARDS, awards)];
        let (mut index, mut body) = (Vec::new(), Vec::new());
        for (k, v) in &parts {
            let mut b = serde_json::to_vec(&json!({"$0x7a47cb05": {format!("$0x{k:08x}"): v}})).unwrap();
            b.push(0);
            for w in [*k, 0, 0, (16 + 20 * parts.len() + body.len()) as u32, b.len() as u32] {
                index.extend(w.to_le_bytes());
            }
            body.extend(b);
        }
        let mut data = b"JSAV".to_vec();
        for w in [3u32, 1, parts.len() as u32 - 1] {
            data.extend(w.to_le_bytes());
        }
        data.extend(index);
        data.extend(body);
        let packed = lz4_store(&data);
        let mut enc = packed.clone();
        let pad = 16 - packed.len() % 16;
        enc.extend(vec![pad as u8; pad]);
        ctr::Ctr128BE::<aes::Aes256>::new(&KEY.into(), &COUNTER.into()).apply_keystream(&mut enc);
        let mut h = vec![0u8; HEADER];
        h[..4].copy_from_slice(b"ASAV");
        let mut put = |at: usize, v: u32| h[at..at + 4].copy_from_slice(&v.to_le_bytes());
        put(8, 1);
        put(0x10, 0x180);
        put(0x14, HEADER as u32);
        put(0x18, (HEADER + packed.len()) as u32);
        put(0x1C, (HEADER + data.len()) as u32);
        put(0x20, 1_767_000_000);
        put(0x158, 75f32.to_bits());
        put(0x168, (HEADER + enc.len() + TAG) as u32);
        for (i, c) in "Olá!".encode_utf16().enumerate() {
            h[0x28 + i * 2..0x2A + i * 2].copy_from_slice(&c.to_le_bytes());
        }
        let sum = header_checksum(&h);
        h[0x160..0x164].copy_from_slice(&sum.to_le_bytes());
        h.extend(enc);
        h.extend([0; TAG]);
        h
    }

    #[test]
    fn a_port_is_found_at_the_root_or_one_folder_below() {
        let root = std::env::temp_dir().join(format!("vice-codex-ports-{}", std::process::id()));
        for p in ["Port A", "Jogos/Port B", "Jogos/x/Fundo demais"] {
            std::fs::create_dir_all(root.join(p).join("data").join(TITLE_ID).join("saves")).unwrap();
        }
        let got = ports_in(vec![root.clone(), root.clone()]);
        std::fs::remove_dir_all(&root).unwrap();
        assert_eq!(got, [root.join("Jogos").join("Port B"), root.join("Port A")]);
    }

    #[test]
    fn reads_label_position_and_awards() {
        let s = decode(&make(&[(0, 75.2)])).unwrap();
        assert_eq!((s.label.as_str(), s.saved_at, s.percent), ("Olá!", 1_767_000_000, 75.0));
        assert_eq!(s.position(), Some((32.0, -64.0)));
        assert_eq!(s.awards().unwrap(), ["0xaf850e8d"]);
    }

    #[test]
    fn lz4_overlapping_copy() {
        assert_eq!(lz4_block(b"\x24ab\x02\x00\x10c", 11).unwrap(), b"ababababab c".iter().filter(|b| **b != b' ').copied().collect::<Vec<_>>());
    }

    #[test]
    fn damaged_or_cut_files_are_refused() {
        for at in [0, 0x30, 0x160] {
            let mut raw = make(&[(0, 1.0)]);
            raw[at] ^= 0xFF;
            assert!(decode(&raw).is_err(), "byte {at:#x}");
        }
        let raw = make(&[(0, 1.0)]);
        assert!(decode(&raw[..raw.len() - 40]).is_err());
        for n in 0..64 {
            let _ = lz4_block(&raw[HEADER..HEADER + n], 4096); // lixo dá erro, nunca pânico
        }
    }

    #[test]
    fn newest_complete_version_wins() {
        let tmp = std::env::temp_dir().join(format!("vice-codex-test-{}", std::process::id()));
        let slot = tmp.join("data").join(TITLE_ID).join("saves/u/c/SARC0000~00");
        for v in ["v9", "v10", "v11"] {
            std::fs::create_dir_all(slot.join(v)).unwrap();
        }
        let names: Vec<u8> = ["a", "b", "Header", "Save Game Data"].iter().flat_map(|n| [&(n.len() as u32).to_le_bytes(), n.as_bytes()].concat()).collect();
        for v in ["v9", "v10"] {
            std::fs::write(slot.join(v).join("manifest"), &names).unwrap();
        }
        let found = story_files(&tmp);
        std::fs::remove_dir_all(&tmp).unwrap();
        assert_eq!(found, [("SARC0000~00".to_string(), slot.join("v10").join("1"))]); // a v11 ainda não tem manifest
    }

    #[test]
    fn reads_an_open_ps5_save_with_its_header() {
        let raw = make(&[(0, 41.5)]);
        let whole = decode(&raw).unwrap();
        let dir = std::env::temp_dir().join(format!("vice-codex-ps5-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        std::fs::write(dir.join("SARC0015.sav"), &whole.data).unwrap();
        let bare = read(&dir.join("SARC0015.sav")).unwrap();
        std::fs::write(dir.join("SARC0015.head"), &raw[..HEADER]).unwrap();
        let named = read(&dir.join("SARC0015.sav")).unwrap();
        let listed = downloaded(&dir);
        std::fs::remove_dir_all(&dir).unwrap();
        assert_eq!(bare.stats().unwrap(), whole.stats().unwrap());
        assert_eq!((named.label, named.saved_at), (whole.label, whole.saved_at));
        assert_eq!(listed.len(), 1);
    }
}
