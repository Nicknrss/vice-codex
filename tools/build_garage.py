"""Onde conseguir cada veículo e qual a oficina dele, em public/data/vehicles.json, e as missões ligadas aos ícones do mapa, em links.json.

    python tools/build_garage.py <wikiveh.json>

wikiveh.json: [[nome, título, wikitexto]] das páginas de veículos da gta.wiki. Rode depois de build_data.py e build_missions.py."""
import collections, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA, MAP = ROOT / "public/data", ROOT / "public/map/map.json"
load = lambda p: json.loads(Path(p).read_text(encoding="utf8"))
save = lambda p, d: Path(p).write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")), encoding="utf8", newline="\n")
words = lambda s: re.findall(r"[a-z0-9]+", s.lower())
low = lambda s: s.replace("’", "'").lower()
has = lambda k, s: re.search(r"(?<!\w)" + re.escape(k) + r"(?!\w)", s)
# apelidos usados nos nomes dos pontos
ALIAS = {"Itali RSX": ["rsx"], "Caracara 4x4": ["caracara"], "Windsor Drop": ["windsor"], "Alvino V1": ["alvino"], "Cavalcade XL": ["cavalcade"], "Sovereign 107": ["sovereign"], "Wastelander": ["waste", "lander"],
         "SFB 1000": ["sfb1000"], "Vigero ZX Convertible": ["vigero", "zx", "cabrio"], "Taco Van": ["taco", "truck"], "Spritz": ["spiritz"], "Carbon RS": ["carbos", "rs"], "Street Blazer": ["trail", "blazer"]}
FIX = {"vehicle-spawn-004": "Stanier (1955)"}
ENGLISH = [("Unlocked: Chapter 2 (Moses). the code 2727.", "Libera no Capítulo 2, com a missão Moses. O código é 2727."), ("Unlocked: Chapter 2 (Moses)", "Libera no Capítulo 2, com a missão Moses."), ("Unlocked: Chapter 3 (Clonin' Keys, Makin' Gs)", "Libera no Capítulo 3, com a missão Clonin' Keys, Makin' Gs."),
           ("Standout vehicle. In the junkyard.", "Veículo especial, no ferro-velho."), ("Standout vehicle. In the last garage on the right: the car without a plate.", "Veículo especial, na última garagem à direita: é o carro sem placa."),
           ("Standout vehicle. Set: Leonida Man; Souped-up Maibatsu Boomazoom with extra speed for a competitive edge. Discovered in a garage in Little Cuba.", "Veículo especial do conjunto Leonida Man: uma Boomazoom preparada para correr mais. Fica numa garagem em Little Cuba."),
           ("Vehicle spawn.", "Costuma aparecer aqui."), ("Standout vehicle. In the second garage on the right.", "Veículo especial, na segunda garagem à direita."), ("Standout vehicle. Inside the dealership.", "Veículo especial, dentro da concessionária."),
           ("Standout vehicle. A police recruitment event with 5 police cars, including a Pegassi Interceptor.", "Evento de recrutamento da polícia com cinco viaturas, entre elas um Pegassi Interceptor."), ("Computer password: CLEAVES.; Code: 0072", "Senha do computador: CLEAVES. Código: 0072"),
           ("Set: Ultra-Luxe", "Conjunto Ultra-Luxe."), ("Set: Retro", "Conjunto Retro.")]
NAMES = [(" (dealership)", " (concessionária)"), (" (police recruitment event)", " (evento de recrutamento da polícia)")]
# missões que começam na casa ou na loja de alguém que tem ícone no mapa
STARTS = {"safehouse-001": ["Feng Shui", "Recalibration", "Home Sweet Home"], "safehouse-002": ["Meet the Heders", "Caught Slipping", "Bricked Up", "Ocean Beach"], "fence-007": ["Moses"], "fence-012": ["Tyrone"], "fence-009": ["Delivery Day"],
          "food-and-drink-002": ["Coming Home"], "landmark-002": ["Down to Earth", "Swamped"], "landmark-022": ["Thrillbillies"], "car-dealership-001": ["Company Cars"]}
# nomes que também são de lugares, pessoas ou lojas: citar não basta
COMMON = {"Sunset", "Ocean Beach", "Coffee Break", "Moses", "Tyrone", "Island Dreams", "Company Cars"}


def matcher(vehicles):
    known = []
    for v in vehicles:
        year, tag = re.search(r"\((\d{4})\)", v["name"]), re.search(r"\((?!\d{4}\))[^)]*\)", v["name"])
        for w in [words(re.sub(r"\(.*?\)", "", v["name"]))] + ([ALIAS[v["name"]]] if v["name"] in ALIAS else []):
            known.append((v["name"], w, year and year[1][2:], bool(tag)))

    def find(text):
        w, n = words(text), text.replace("’", "'")
        years = set(re.findall(r"'(\d\d)\b", n)) | {y[2:] for y in re.findall(r"\b(19\d\d|20[0-2]\d)\b", n)}
        hit = [k for k in known if k[1] and any(w[i:i + len(k[1])] == k[1] for i in range(len(w) - len(k[1]) + 1))]
        if not hit:
            return []
        top = max(len(k[1]) for k in hit)
        hit = [k for k in hit if len(k[1]) == top]
        hit = [k for k in hit if not k[3]] or hit
        if years and any(k[2] in years for k in hit): hit = [k for k in hit if k[2] in years]
        else: hit = [k for k in hit if not k[2]] or hit
        return sorted({k[0] for k in hit})
    return find


def profile(text):
    m = re.search(r"\{\{Vehicle Profile(.*?)\n\}\}", text, re.S)
    f = {k: v.strip() for k, v in re.findall(r"\|\s*(\w+)\s*=\s*([^\n<|]*)", m[1])} if m else {}
    return f if f.get("access") or f.get("tracker") else {}


def main():
    wiki = {a: t for a, _, t in load(sys.argv[1])}
    pack, classes, chapters = load(MAP), load(DATA / "vehicles.json"), load(DATA / "missions.json")
    for m in pack["markers"]:
        for a, b in ENGLISH:
            if m.get("description") == a: m["description"] = b
        if m["id"].startswith("vehicle-spawn") and m.get("type") == "Veículo de destaque": m["type"] = "Ponto de veículo"
        for a, b in NAMES: m["name"] = m["name"].replace(a, b)
    save(MAP, pack)
    all_ = [v for c in classes for v in c["vehicles"]]
    by = {v["name"]: v for v in all_}
    where, style = {}, {}
    for line in (ROOT / "tools/garage.txt").read_text(encoding="utf8").splitlines():
        if line.startswith("= "):
            kind, names = line[2:].split(":", 1)
            for n in names.split(";"): assert n.strip() in by, n; assert n.strip() not in style, n; style[n.strip()] = kind
        elif line and line[0] != "#":
            n, t = line.split(" | "); assert n in by, n; where[n] = t
    find, spots, lost = matcher(all_), collections.defaultdict(list), []
    for m in pack["markers"]:
        if m["category"] != "vehicle" or m.get("description") == "Destroços.":
            continue
        names = [FIX[m["id"]]] if m["id"] in FIX else find(m["name"])
        if len(names) != 1:
            other = find(m.get("description", "").split(". ")[0])
            names = other if len(other) == 1 or not names else names
        for n in names: spots[n].append(m["id"])
        if not names: lost.append(m["name"])
    for v in all_:
        p = profile(wiki.get(v["name"], ""))
        for k in ("at", "specialist", "style", "where", "traffic", "waink"): v.pop(k, None)
        if spots[v["name"]]: v["at"] = spots[v["name"]]
        if v["name"] in where: v["where"] = where[v["name"]]
        # a wiki marca como donks uma moto que nenhuma oficina de carro atende: fica só a sugestão
        if p.get("specialist") and not style.get(v["name"], "").endswith("bike"): v["specialist"] = p["specialist"]
        if v["name"] in style and style[v["name"]] != v.get("specialist"): v["style"] = style[v["name"]]
        if re.search(r"spawn_traffic\s*=\s*\*?Yes", wiki.get(v["name"], "")) and (p or "''GTA VI''" in wiki[v["name"]]): v["traffic"] = 1
        w = {k: p[k].lower() for k in ("access", "security", "tracker") if p.get(k) and p[k] != "varies"}
        if p.get("register"): w["register"] = int(re.sub(r"\D", "", p["register"]) or 0)
        if w: v["waink"] = w
    save(DATA / "vehicles.json", classes)

    links = collections.defaultdict(list)
    add = lambda i, n: links[i].append(n) if n not in links[i] else None
    missions = [m for c in chapters for m in c["missions"]]
    names = {m["name"] for m in missions}
    for i, ns in STARTS.items():
        for n in ns: assert n in names, n; add(i, n)
    for m in pack["markers"]:
        key = low(re.sub(r"\s*\(.*?\)", "", m["name"])).strip()
        text = low(m["name"] + " . " + m.get("description", ""))
        place = m["category"] in ("safehouse", "shop", "landmark", "food", "leisure", "fence") and not m["id"].startswith(("city-", "landmark-019"))
        for q in missions:
            if place and len(key) >= 8 and has(key, low(q["where"])): add(m["id"], q["name"])
            if q["name"] not in COMMON and has(low(q["name"]), text) or f"com a missão {q['name']}." in m.get("description", ""): add(m["id"], q["name"])
        if m["category"] == "kittylab": add(m["id"], "Here, Kitty Kitty")
    order = [m["name"] for m in missions]
    # da missão para o mapa só valem os lugares onde ela começa
    start = {}
    for q in missions:
        ids = [i for i, ns in links.items() if q["name"] in ns and i.startswith(("safehouse", "ammu", "vehicle-mod", "landmark", "food", "nightclub", "gym", "car-dealer", "fence"))]
        ids = [i for i in ids if i in STARTS and q["name"] in STARTS[i] or any(m["id"] == i and has(low(re.sub(r"\s*\(.*?\)", "", m["name"])).strip(), low(q["where"])) for m in pack["markers"])]
        if ids: start[q["name"]] = ids[0]
    save(DATA / "links.json", {"missions": {i: sorted(ns, key=order.index) for i, ns in sorted(links.items())}, "start": start})
    skip = {"Barcos", "Aeronaves", "Militares", "Industriais", "Emergência", "Transporte", "Caminhões"}
    cars = [v for c in classes if c["name"] not in skip for v in c["vehicles"] if not v.get("bike")]
    print(len(cars), "veículos;", sum("at" in v for v in cars), "com ponto;", "sem nada:", [v["name"] for v in cars if not ({"at", "where", "traffic"} & set(v))])
    print("oficina confirmada", sum(v.get("specialist") not in (None, "none") for v in cars), "sugerida", sum("style" in v and v.get("specialist") in (None, "none") for v in cars), "nenhuma", [v["name"] for v in cars if "style" not in v and "specialist" not in v])
    print(len(links), "ícones com missão;", len(start), "missões com lugar;", "pontos sem veículo:", len(lost), lost)


if __name__ == "__main__":
    main()
