"""Monta src-tauri/src/collect.json: o que cada registro do save quer dizer no mapa e no guia.

    python tools/build_save_data.py <gta6-hash-database> <astraxo-gta6-save-editor>

De onde vêm os nomes (nada das fontes entra no repositório, só os códigos e os nossos ids):
  gta6-hash-database (NotHGM, MIT): colecionáveis, espécies e veículos
  Save Garage, na cópia do Astra XO (NotHGM e jazzbuzz, GPL-3.0): as 480 cartas, os livros e os tesouros do Kenton
"""
import csv
import json
import re
import sys
import unicodedata
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
HDB, ASTRA = Path(sys.argv[1]), Path(sys.argv[2]) / "engine/sgx"
ROOT = Path(__file__).resolve().parent.parent
MARKERS = json.loads((ROOT / "public/map/map.json").read_text("utf-8"))["markers"]


def joaat(s):
    h = 0
    for b in s.lower().encode():
        h = (h + b) & 0xFFFFFFFF
        h = (h + (h << 10)) & 0xFFFFFFFF
        h ^= h >> 6
    h = (h + (h << 3)) & 0xFFFFFFFF
    h ^= h >> 11
    return (h + (h << 15)) & 0xFFFFFFFF


table = lambda f: list(csv.DictReader((HDB / "data/save" / f).open(encoding="utf-8"), delimiter="\t"))
plain = lambda s: re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode().lower())
ids = lambda *cats: sorted(m["id"] for m in MARKERS if m["category"] in cats)

spots = {}  # colecionável -> pontos do mapa que ele resolve

# ------------------------------------------------ murais
MURALS = {0x59818DA8: "Loophole", 0x9C16F4D0: "Extraction", 0x8AC4522B: "Compliance", 0xC18EBFBF: "Privatized", 0xAE5F1960: "You Signed"}
for h, name in MURALS.items():
    spots[h] = [m["id"] for m in MARKERS if m["category"] == "mural" and name in m["name"]]
    assert len(spots[h]) == 1, name

# ------------------------------------------------ cartas: time + jogador + cor
TEAMS = {"amhero": "Right Wing: America's Hero", "bywrestling": "Backyard Wrestling", "clubfutbol": "Vice City Club de Futbol", "corkers": "Los Santos Corkers",
         "delights": "Delights", "eduni": "Ed Comics Universe", "flamingos": "Vice City Flamingos", "hooker": "America's Next Top Hooker", "joh": "Jack of Hearts",
         "manatees": "Vice City Manatees", "n1n": "Nine1Nine", "narcos": "Vice City Narcos", "panic": "Los Santos Panic", "penetrators": "Liberty City Penetrators",
         "pounders": "Los Santos Pounders", "ratface": "Legends of Ratface", "swingers": "Liberty City Swingers", "wrath": "Liberty City Wrath"}
COLORS = {"normal": "", "prata": "silver", "prateado": "silver", "ouro": "gold", "dourado": "gold", "azul": "blue", "azulmarinho": "blue", "azulclaro": "blue", "azulpetroleo": "teal", "verde": "green", "vermelho": "red",
          "vermelhoescuro": "maroon", "grena": "maroon", "roxo": "purple", "amarelo": "yellow", "laranja": "orange", "laranjavivo": "orange", "rosa": "pink", "rosavelho": "pink", "dustypink": "pink", "branco": "white"}
rows = [(int(a, 16), team, name) for a, team, name in re.findall(r"^    \((0x[0-9a-f]+), 0x[0-9a-f]+, '(\w+)', '\w+', [\"'](.*)[\"']\),$", (ASTRA / "carddata.py").read_text("utf-8"), re.M)]
assert len(rows) == 480, len(rows)
split = lambda s: re.match(r"^(.*?)(?:\s*\(([^)]*)\))?$", s.replace("\\'", "'")).groups("")
cards = {}
for h, team, label in rows:
    player, color = split(label)
    cards.setdefault((plain(TEAMS[team]), plain(player)), {})[plain(color)] = h
lost = 0
for m in (m for m in MARKERS if m["category"] == "card"):
    name = re.sub(r"^Cartão\s+(The )?|\s+card(?=:)", "", m["name"])
    team, _, rest = name.rpartition(": ") if name.count(": ") < 2 else (name[:name.rindex(": ")], "", name[name.rindex(": ") + 2:])
    player, color = split(rest)
    have = next((v for (t, p), v in cards.items() if p == plain(player) and (t in plain(team) or plain(team) in t)), None)
    color = COLORS.get(plain(color), plain(color))
    # sem a cor no mapa, só vale quando o jogador tem uma carta só
    h = have and (have.get(color) if color or "" in have else next(iter(have.values())) if len(have) == 1 else None)
    if h:
        spots.setdefault(h, []).append(m["id"])
    else:
        lost += 1
print("cartas do mapa com par:", sum(m["category"] == "card" for m in MARKERS) - lost, "sem par:", lost)

# ------------------------------------------------ coleções: quantos de cada
rows = table("collectibles.tsv")
by = lambda rx: sorted(int(r["key_hash"], 16) for r in rows if re.match(rx, r["name"]))
src = (ASTRA / "collectibles2.py").read_text("utf-8")
KENTON = sorted(int(x, 16) for x in re.findall(r"0x[0-9a-f]{8}", src[src.index("\nKENTON_TREASURES = ("):].split(")")[0]))


def family(prefix, fmt, numbers):
    """joaat a partir do estado interno de um prefixo desconhecido."""
    out = []
    for n in numbers:
        h = prefix
        for b in (fmt % n).encode():
            h = (h + b) & 0xFFFFFFFF
            h = (h + (h << 10)) & 0xFFFFFFFF
            h ^= h >> 6
        h = (h + (h << 3)) & 0xFFFFFFFF
        h ^= h >> 11
        out.append((h + (h << 15)) & 0xFFFFFFFF)
    return out


# as revistas de estilo vêm da lista do guia, que já diz o ponto de cada uma
STYLE = Path("src/content/style.ts").read_text("utf-8")
mags = lambda kind: re.findall(rf"m\('{kind}', '[^']*', '([\w-]+)'", STYLE)

GROUPS = [
    # id, códigos, categorias do mapa que a coleção completa fecha
    ("flamingos", by(r"pinkflamingos"), ["flamingo"]), ("grafites", by(r"streetart"), ["streetart"]), ("relogios", by(r"watch"), ["watch"]), ("cestas", by(r"basketballhoop"), ["hoop"]),
    ("dobroes", by(r"golddoubloon"), []), ("cartas", sorted(h for v in cards.values() for h in v.values()), ["card"]), ("meteoritos", sorted(set(family(0xD693C97F, "%03d", range(1, 304)))), ["meteorite"]),
    ("livros", by(r"collectiblelibrarybook"), ["bookswap"]), ("tesouros", KENTON, []), ("murais", sorted(MURALS), ["mural"]),
    ("varreduras", family(0x73EB3813, "%03d", range(1, 147)), ["waink", "underwater"]),
    ("tatuagens", by(r"uniquelooktattoo"), mags("tatuagem")), ("maquiagem", by(r"uniquelookmakeup"), mags("maquiagem")), ("cabelo-lucia", by(r"uniquelookhairstylefemale"), mags("cabelo-lucia")), ("cabelo-jason", by(r"uniquelookhairstylemale"), mags("cabelo-jason")),
]
groups = [{"id": g, "keys": k, "spots": c if c and "-" in c[0] else ids(*c) if c else []} for g, k, c in GROUPS]
print("coleções:", {g["id"]: len(g["keys"]) for g in groups})

# ------------------------------------------------ espécies e veículos
animals = {r["hash"]: r["name"][18:] for r in table("stat_qualifiers.tsv") if r["name"].startswith("discoverable_name_")}
animals = {h: "crab_mutated" if n == "crab_secrearo" else n for h, n in animals.items()}  # o mesmo Karkinos, com dois registros
# filhote, macho e fêmea têm registro próprio no compêndio, mas são a mesma espécie na nossa lista; "poi" são os bichos fantasiados
AGES = {"deer_whitetailed_male": "group_deer_whitetailed", "deer_whitetailed_female": "group_deer_whitetailed", "cattle_holstein_male": "group_holstein_cattle", "cattle_holstein_female": "group_holstein_cattle", "sheep_gulfcoast": "sheep_gulfcoast_female", "chimpanzee": "chimpanzee_western"}
for f in sorted((HDB / "data/community").glob("hashes_*.tsv")):
    for line in f.read_text("utf-8").splitlines():
        h, _, rest = line.partition("\t")
        m = re.match(r"discoverable_name_(\w+)", rest, re.I)
        if m and h not in animals:
            n = m[1].lower()
            base = AGES.get(n) or re.sub(r"_(adult|adolescent|juvenile|male|female)$", "", n)
            if "_poi_" in n or base in animals.values():
                animals[h] = base
game = {}  # nome no jogo, sem o ano -> códigos dos modelos
for r in csv.DictReader((HDB / "data/game/vehicles.tsv").open(encoding="utf-8"), delimiter="\t"):
    game.setdefault(plain(r["display_name"]), set()).add(r["model_hash"])
vehicles = {}
every = [v["name"] for c in json.loads((ROOT / "public/data/vehicles.json").read_text("utf-8")) for v in c["vehicles"]]
for name in every:
    base, year = re.match(r"^(.*?)(?: \((\d{4})\))?$", name).groups()
    for h in game.get(plain((year or "")[2:] + base)) or game.get(plain((year or "") + base)) or (game.get(plain(base), ()) if len([n for n in every if n == base or n.startswith(base + " (")]) == 1 else ()):
        vehicles[h] = name
names = {n: n for n in every}
print("espécies:", len(animals), "| veículos com par:", len(set(vehicles.values())), "de", len(names), "| sem par:", sorted(set(names.values()) - set(vehicles.values())))

# ------------------------------------------------ carros únicos: a pintura exclusiva entra no compêndio com código próprio
own = {}
for v in json.loads((Path(sys.argv[2]) / "docs/community-reference/unique-vehicles.json").read_text("utf-8"))["vehicles"]:
    label = v.get("display", "")
    if label:
        own.setdefault(plain(label), set()).add(int(v["hash"], 16))
seen = 0
for m in (m for m in MARKERS if m["id"].startswith("standout-vehicle")):
    name = plain(re.sub(r"\s*\([^)]*\)$", "", m["name"]))
    best = max((n for n in own if len(n) > 7 and name.endswith(n)), key=len, default=None)
    # dois carros com o mesmo nome: não dá para saber qual é qual
    if best and len(own[best]) == 1:
        spots.setdefault(next(iter(own[best])), []).append(m["id"])
        seen += 1
print("carros únicos do mapa com par:", seen)

# ------------------------------------------------ lugares com estatística própria
at = lambda cat, rx: [m["id"] for m in MARKERS if m["category"] == cat and re.search(rx, m["name"], re.I)]
VENUES = {
    "gymused": {"grandmajestic": at("leisure", "Grand Majestic Gym"), "ajax": at("leisure", "^Ajax Gym"), "musclesands": at("leisure", "ar livre de Vice Beach"), "viceseven": at("leisure", "Vice Seven"), "aichi": at("leisure", "Aichi"),
                "venus": at("leisure", "Venus Fitness"), "yhotel": at("leisure", "Y Hotel Fitness"), "zenith": at("leisure", "^Zenith"), "dynamix": at("leisure", "Dynamix")},
}
for used in VENUES.values():
    assert all(len(v) == 1 for v in used.values()), used
venues = {str(joaat(base)): {str(joaat(q)): v[0] for q, v in used.items()} for base, used in VENUES.items()}
tools = {str(joaat(t)): t for t in ("binoculars", "flashlight", "dufflebag", "metaldetector", "slimjim", "prybar", "cutofftool", "snapgun", "keycloner", "dyepackjammer", "headphones", "masks")}

(ROOT / "src-tauri/src/safes.json").write_text(json.dumps([[m["id"], m["x"], m["y"]] for m in MARKERS if m["category"] == "safe"], separators=(",", ":")) + "\n", "utf-8")
out = ROOT / "src-tauri/src/collect.json"
hexed = lambda d: {str(int(k, 16)): v for k, v in d.items()}
out.write_text(json.dumps({"spots": {str(k): v for k, v in sorted(spots.items()) if v}, "groups": groups, "animals": hexed(animals), "vehicles": hexed(vehicles), "venues": venues, "tools": tools}, ensure_ascii=False, separators=(",", ":")) + "\n", "utf-8")
print(out.relative_to(ROOT), out.stat().st_size // 1024, "KB")
