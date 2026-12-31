"""Monta public/map/map.json e public/data/*.json a partir das fontes abertas.

    python tools/build_data.py <pasta das fontes>

A pasta traz o que foi baixado das fontes (nada disso entra no repositório):
  locations.json, l10n-pt-BR.json   Open GTA 6 Map (CC BY 4.0): pontos, descrições e textos em português
  pages.json                        gta.wiki: só nomes, classes e nomes dos arquivos de imagem
  allw.html, allw2.html, wp_*.html  allthings.how: só números (dano, precisão, preço...) e nomes das variantes

As fotos não são copiadas: os JSON guardam o endereço, e o app baixa cada uma quando precisa.
"""
import glob
import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

SRC = Path(sys.argv[1])
ROOT = Path(__file__).resolve().parent.parent
MAP = ROOT / "public/map/map.json"
OUT = ROOT / "public/data"
load = lambda f: json.loads((SRC / f).read_text("utf-8"))
sys.stdout.reconfigure(encoding="utf-8")


def dump(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", "utf-8")
    print(f"{path.relative_to(ROOT)}: {path.stat().st_size // 1024} KB")


# ---------------------------------------------------------------- mapa
GROUPS = {"secret": "Segredos e eventos", "crime": "Crime e dinheiro", "collect": "Colecionáveis", "activity": "Atividades",
          "shop": "Lojas e serviços", "place": "Lugares"}
# id: (grupo, cor). A forma do pino vem do grupo; a cor distingue dentro dele.
CATS = {
    "easteregg": ("secret", "#ffb02e"), "event": ("secret", "#ff8f3f"), "portal": ("secret", "#ffd84d"),
    "gang": ("crime", "#e5484d"), "bank": ("crime", "#c2355f"), "safe": ("crime", "#b0413e"), "payday": ("crime", "#d96a6a"),
    "smash": ("crime", "#f07178"), "store": ("crime", "#e06a4e"), "towatm": ("crime", "#a8506b"), "fence": ("crime", "#8f2f4a"),
    "kittylab": ("crime", "#d1477e"), "weapon": ("crime", "#f2545b"), "loot": ("crime", "#c98a2b"),
    "flamingo": ("collect", "#ff7eb0"), "card": ("collect", "#2fc4b2"), "scoop": ("collect", "#1f9e8f"), "waink": ("collect", "#5cd6a0"),
    "magazine": ("collect", "#3aa9a0"), "underwater": ("collect", "#2f8fc4"), "playlist": ("collect", "#7ad0c4"), "doubloon": ("collect", "#e0c04a"),
    "watch": ("collect", "#8fd3a7"), "clothing": ("collect", "#58b89a"), "package": ("collect", "#1d8577"), "meteorite": ("collect", "#6f8f9c"),
    "treasure": ("collect", "#d6a93a"), "bottle": ("collect", "#4fb3d1"), "bookswap": ("collect", "#2d8a73"), "mural": ("collect", "#85c96b"),
    "streetart": ("collect", "#6bb344"), "vehicle": ("collect", "#0fa3a3"),
    "meditation": ("activity", "#9d8cf2"), "hoop": ("activity", "#7c6cf0"), "stunt": ("activity", "#5f7df2"), "race": ("activity", "#4c63d9"),
    "drone": ("activity", "#8aa4ff"), "range": ("activity", "#6a55c9"), "arcade": ("activity", "#a874e8"), "bridge": ("activity", "#4a86e8"),
    "knife": ("activity", "#6f9bd8"), "basejump": ("activity", "#3f74c4"), "fishing": ("activity", "#5aa0e0"), "hunting": ("activity", "#7a7fd1"),
    "bret": ("activity", "#8c6fc2"), "leisure": ("activity", "#b092e6"),
    "safehouse": ("shop", "#f3efe2"), "shop": ("shop", "#e3ddc9"), "food": ("shop", "#d9cda6"), "transport": ("shop", "#c4c9b8"),
    "civic": ("shop", "#b8c7cc"),
    "building": ("place", "#7f938f"), "landmark": ("place", "#93a69c"), "hotel": ("place", "#a69a86"), "residence": ("place", "#6d7d7b"),
    "other": ("place", "#8a8f86"),
}
MERGE = {"g-landmark": "landmark", "g-natural": "landmark", "g-public": "landmark", "g-hotel": "hotel", "g-leisure": "landmark",
         "g-retail": "landmark", "g-transportation": "landmark", "g-residential": "residence", "g-other": "residence"}
NEW_NAMES = {"portal": "Portal de Vice City (2002)", "bret": "Alvos do Bret", "landmark": "Pontos de referência", "hotel": "Hotéis", "residence": "Casas e outros prédios",
             "event": "Eventos aleatórios", "easteregg": "Segredos e easter eggs", "loot": "Caixas amarelas"}
P = lambda *d: list(d)
NEW_ICONS = {  # Lucide (ISC): zap, target, landmark, hotel, house
    "portal": P("M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"),
    "bret": P("M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20", "M12 6a6 6 0 1 0 0 12 6 6 0 1 0 0-12", "M12 10a2 2 0 1 0 0 4 2 2 0 1 0 0-4"),
    "residence": P("M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8", "M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"),
}
ADULT = re.compile(r"porn|\bsex|strip|nud[ei]|topless|pornô|masmorra|\bnua?\b|peladã|naturist|nudis|\"content\"|orgy|orgia", re.I)


def build_map():
    pack = json.loads(MAP.read_text("utf-8"))
    locations, l10n = {l["id"]: l for l in load("locations.json")}, load("l10n-pt-BR.json")
    names, types, items = l10n["names"], l10n["types"], l10n["items"]
    icons = {c["id"]: c.get("icon") for c in pack["categories"]}
    old = {c["id"]: c["name"]["pt-BR"] if isinstance(c["name"], dict) else c["name"] for c in pack["categories"]}
    for g, to in (("g-landmark", "landmark"), ("g-hotel", "hotel")):
        icons.setdefault(to, icons.get(g))
    icons.update(NEW_ICONS)
    seen, markers = set(), []

    def cat_of(kind, type_):
        if type_ == "Vice City Portal":
            return "portal"
        kind = MERGE.get(kind, kind)
        return kind if kind in CATS else "other"

    def add(id_, cat, name, x, y, desc, photo, type_, region):
        if id_ in seen or not (0 <= x <= pack["image"]["width"] and 0 <= y <= pack["image"]["height"]):
            return
        seen.add(id_)
        m = {"id": id_, "category": cat, "name": name, "x": round(x, 1), "y": round(y, 1)}
        if desc and desc != name:
            m["description"] = desc
        if photo and not ADULT.search(f"{name} {desc}"):
            m["photo"] = photo
        if type_:
            m["type"] = type_
        if region:
            m["region"] = region
        markers.append(m)

    for m in pack["markers"]:
        l = locations.get(m["id"])
        if l:
            continue
        text = lambda v: v.get("pt-BR") or v.get("en") if isinstance(v, dict) else v
        add(m["id"], cat_of(m["category"], m.get("type")), text(m["name"]), m["x"], m["y"], text(m.get("description")), m.get("photo"), m.get("type"), None)
    for l in locations.values():
        desc = (items.get(l["id"], {}).get("d") or l["description"] or "").strip()
        desc = re.sub(r"\s*(A member reports?|Unique find:?)\s*", " ", desc).strip()
        shot = (l["screenshot"] or "").rsplit("/", 1)[-1]
        t = types.get(l["type"], l["type"]) if l["type"] else None
        add(l["id"], cat_of(l["kind"], l["type"]), names.get(l["name"], l["name"]), 16 * l["x"] - 2048, 16 * l["y"] - 2048, desc, shot, t, None)
    used = {m["category"] for m in markers}
    pack["categories"] = [{"id": c, "name": NEW_NAMES.get(c) or old.get(c, c), "color": color, "group": GROUPS[g], "shape": g, **({"icon": icons[c]} if icons.get(c) else {})}
                          for c, (g, color) in CATS.items() if c in used]
    for r in pack["regions"]:
        if isinstance(r["name"], dict):
            r["name"] = r["name"].get("pt-BR") or r["name"]["en"]
    pack["photos"] = "https://gta6.fbritoferreira.com/screenshots/"
    pack["credit"] = {"text": "Pontos: Open GTA 6 Map (fbritoferreira e colaboradores). Imagem do mapa e pontos de referência: gtadb.org. CC BY 4.0. Ícones: Lucide (ISC).", "url": "https://github.com/fbritoferreira/gta6"}
    markers.sort(key=lambda m: m["id"])
    pack["markers"] = markers
    dump(MAP, pack)
    for m in markers:  # os nomes das armas são procurados em inglês
        m["en"] = locations[m["id"]]["name"] if m["id"] in locations else m["name"]
    print(len(markers), "pontos,", sum("photo" in m for m in markers), "com foto")
    return pack


# ---------------------------------------------------------------- tabelas
class Tables(HTMLParser):
    def __init__(self):
        super().__init__()
        self.out, self.row, self.cell, self.title, self.heading = [], None, None, "", False

    def handle_starttag(self, tag, attrs):
        if tag in ("h2", "h3"):
            self.heading, self.title = True, ""
        elif tag == "table":
            self.out.append((self.title.strip(), []))
        elif tag == "tr":
            self.row = []
        elif tag in ("td", "th"):
            self.cell = ""

    def handle_endtag(self, tag):
        if tag in ("h2", "h3"):
            self.heading = False
        elif tag in ("td", "th") and self.cell is not None and self.row is not None:
            self.row.append(re.sub(r"\s+", " ", self.cell).strip())
            self.cell = None
        elif tag == "tr" and self.row and self.out:
            self.out[-1][1].append(self.row)
            self.row = None

    def handle_data(self, data):
        if self.heading:
            self.title += data
        if self.cell is not None:
            self.cell += data


def tables(f):
    p = Tables()
    p.feed(Path(f).read_text("utf-8"))
    return [(h, rows[1:]) for h, rows in p.out if len(rows) > 1]


num = lambda s: float(s) if re.fullmatch(r"\d+(\.\d+)?", s) else None
money = lambda s: int(re.sub(r"\D", "", s)) if re.search(r"\d", s) else None
plain = lambda s: re.sub(r"[^a-z0-9]", "", re.sub(r"\(.*?\)|pistol|\bsmg\b", "", s.lower().replace("’", "'")))


def gallery(text):
    """[(cabeçalho, arquivo, legenda)] das galerias da wiki."""
    head = ""
    for line in text.splitlines():
        if m := re.match(r"\|header\s*=\s*([^{]+)", line):
            head = m[1].strip()
        elif m := re.match(r"\|([^|=]+\.(?:png|jpe?g|webp))\|([^|]*)(?:\|(.*))?$", line, re.I):
            yield head, m[1].strip(), (m[3] or m[2]).strip()


# Variantes sem ponto no mapa aberto: onde a fonte diz que estão, em palavras nossas.
WHERE = {
    "Money Bag 1922": "Num trailer isolado de Lummox County, onde um negócio de drogas deu errado.", "Russo's 1922": "No bunker do presidente Russo, em Sharktooth Island.",
    "Duval Signature ES9": "Bônus da Ultimate Edition.", "Caminos Signature K17": "Bônus da Ultimate Edition.", "Assassin Nipper .38": "Num barco naufragado em Permit Keys.",
    "Scrapper VF5C": "No hotel abandonado de Port Gellhorn, com a Kolt & Associates.", "Marabunta Grande Hobo": "Com a gangue M7, num armazém de Hamlet.", "Unpacked Comshot 12": "Numa casa de Key Lento.",
    "Smuggler Gorse 425": "Ao lado de um barco de contrabandistas naufragado, em Permit Keys.", "Black Eagle Import M306 TMR": "No armazém da Black Eagle, em Balsero.", "Buntosaurus Bat": "Nas gaiolas de rebatida do minigolfe abandonado.",
}
CLASSES = {"Pistols": ("pistol", "Pistolas"), "Revolvers": ("revolver", "Revólveres"), "SMGs": ("smg", "Submetralhadoras"), "Shotguns": ("shotgun", "Escopetas"),
           "Assault Rifles": ("assault", "Fuzis de assalto"), "Tactical Rifles": ("tactical", "Fuzis táticos"), "Sniper Rifles": ("sniper", "Rifles de precisão"),
           "Machine Guns": ("mg", "Metralhadoras"), "Launchers": ("launcher", "Lançadores")}
FIRE = {"Semi-Auto": "semiautomática", "Full Auto": "automática", "Break Action": "cano basculante", "Pump Action": "bombeamento", "Bolt Action": "ferrolho",
        "Single Shot": "tiro único", "Burst": "rajada", "Burst Fire": "rajada", "Lever Action": "alavanca", "Double Action": "ação dupla", "Single Action": "ação simples"}
WIKI_NAME = {"mustang357": "mustang357", "fff350": "laird350"}


def build_weapons(pack, pages):
    images = {plain(c): f for h, f, c in gallery(pages["Weapons in GTA VI/images"])}
    images |= {"556": images.get("carbinerifle", images.get("556"))} if images.get("556") else {}

    def image(name):
        words = plain(name)
        return next((f for k, f in sorted(images.items(), key=lambda i: -len(i[0])) if k and words.endswith(k)), None)

    unique = {}
    for m in pack["markers"]:
        if m["category"] == "weapon":
            unique.setdefault(plain(m["en"]), []).append(m)
    sold = {}
    found = {}
    for title, rows in tables(SRC / "allw2.html"):
        for r in rows:
            if "sold in gun stores" in title:
                sold[r[0]] = {"base": r[1], "store": r[2], "area": r[3], "price": money(r[4])}
            elif "found in the world" in title:
                found[r[0]] = {"base": r[1]}
    pagesof = {}
    for f in glob.glob(str(SRC / "wp_*.html")):
        got = {"parts": [], "variants": {}, "stores": [], "name": None}
        for title, rows in tables(f):
            if title.startswith("Where to buy"):
                got["name"] = re.sub(r"^Where to buy the ", "", title)
                got["stores"] = [[r[0], r[1]] for r in rows]
            elif "attachments and prices" in title:
                got["name"] = title.split(" attachments")[0]
                got["parts"] = [[r[0], r[1], money(r[2]), re.sub(r"^[—–-]$", "", r[3]) if len(r) > 3 else ""] for r in rows]
            elif title.startswith("Unique variants of"):
                got["variants"] = {r[0]: [num(x) for x in r[1:5]] for r in rows}
        if got["name"]:
            pagesof[plain(got["name"])] = got
    missing, out = [], []

    def variant(name, stats):
        v = {"name": name, "stats": stats}
        if name in sold:
            v |= {k: sold[name][k] for k in ("store", "area", "price")}
        at = unique.get(plain(name)) or next((m for k, m in unique.items() if len(plain(name)) > 5 and plain(name) in k), None)
        if at:
            v["at"] = [m["id"] for m in at]
        elif name in WHERE:
            v["where"] = WHERE[name]
        elif name not in sold:
            missing.append(name)
        return v

    for title, rows in tables(SRC / "allw.html"):
        key = title.split(" in GTA")[0]
        if key not in CLASSES:
            continue
        weapons = []
        for r in rows:
            page = pagesof.get(plain(r[0]), {"parts": [], "variants": {}, "stores": []})
            names = dict(page["variants"])
            for n, info in {**sold, **found}.items():
                if info["base"] == r[0] and n not in names:
                    names[n] = None
            weapons.append({"name": r[0], "stats": [num(x) for x in r[1:5]], "fire": FIRE.get(r[5], r[5].lower()), "caliber": r[6], "mag": num(r[7]) and int(num(r[7])), "price": money(r[8]),
                            "image": image(r[0]), "stores": page["stores"], "parts": page["parts"], "variants": [variant(n, s) for n, s in names.items()]})
        out.append({"id": CLASSES[key][0], "name": CLASSES[key][1], "weapons": weapons})
    melee = [{"name": c, "image": f} for h, f, c in gallery(pages["Weapons in GTA VI/images"]) if h.startswith(("Melee", "Thrown", "Explos"))]
    special = [variant(n, None) | {"base": i["base"]} for n, i in found.items() if i["base"] in ("Knife", "Baseball Bat", "Hammer", "Golf Club")]
    dump(OUT / "weapons.json", {"classes": out, "melee": melee, "meleeVariants": special})
    print("armas", sum(len(c["weapons"]) for c in out), "variantes", sum(len(w["variants"]) for c in out for w in c["weapons"]), "sem ponto no mapa:", missing)
    print("sem imagem:", [w["name"] for c in out for w in c["weapons"] if not w["image"]], "sem acessórios:", [w["name"] for c in out for w in c["weapons"] if not w["parts"]])


VCLASS = {"Coupes": "Cupês", "Muscle cars": "Muscle", "Off-road vehicles": "Off-road", "Pickups": "Picapes", "Sedans": "Sedãs", "Sports cars": "Esportivos", "Supercars": "Superesportivos",
          "SUVs": "SUVs", "Vans": "Vans", "Bikes": "Motos e bicicletas", "Watercraft": "Barcos", "Aircraft": "Aeronaves", "Trucks": "Caminhões", "Utility vehicles": "Utilitários",
          "Emergency vehicles": "Emergência", "Military vehicles": "Militares", "Industrial vehicles": "Industriais", "Transport vehicles": "Transporte", "Taxis": "Táxis"}
SKIP = {"Trains", "Trailers", "Unlisted"}


def build_vehicles(pack, pages):
    marks = [(re.findall(r"[a-z0-9]+", m["name"].lower()), m["id"]) for m in pack["markers"] if m["category"] == "vehicle"]
    out, seen = {}, set()
    for head, file, caption in gallery(pages["Vehicles in GTA VI/images"]):
        cls = VCLASS.get(head) or VCLASS.get(head.capitalize()) or head
        if caption in seen or head in SKIP:
            continue
        seen.add(caption)
        words = re.findall(r"[a-z0-9]+", re.sub(r"\(.*?\)", "", caption).lower())
        n = len(words)
        at = [i for w, i in marks if n and any(w[k:k + n] == words for k in range(len(w) - n + 1))] if (len(words) > 1 or len("".join(words)) > 2) else []
        out.setdefault(cls, []).append({"name": caption, "image": file, **({"at": at} if at else {})})
    dump(OUT / "vehicles.json", [{"name": k, "vehicles": v} for k, v in out.items()])
    print("veículos", {k: len(v) for k, v in out.items()})


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    wiki = load("pages.json")
    leonida = build_map()
    build_weapons(leonida, wiki)
    build_vehicles(leonida, wiki)
    # animals.json e missions.json saem de build_animals.py e build_missions.py
