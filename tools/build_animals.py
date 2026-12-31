"""Monta public/data/animals.json: as espécies do compêndio, com foto, habitat, arma e pontos do mapa.

    python tools/build_animals.py <gta6-hash-database> <animals.txt da gta.wiki> <allimages "ProgressMenu-GTAVI-Animals" da gta.wiki, em json>

Espécies: gta6-hash-database (NotHGM, MIT). Fotos (só o nome do arquivo), classe, arma e habitat: gta.wiki (CC BY-NC-SA 3.0).
Nomes em português e onde procurar: tools/animals.txt, escrito para o VIce Codex.
"""
import csv
import json
import re
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
ROOT = Path(__file__).resolve().parent.parent
MARKERS = [m for m in json.loads((ROOT / "public/map/map.json").read_text("utf-8"))["markers"] if m["category"] in ("hunting", "fishing", "bret")]
HABITAT = {"Wetland": "pântano", "Coastal": "litoral", "Forest": "mata", "Urban": "cidade", "Marine": "mar", "Freshwater": "água doce"}
KIND = {"Reptile": "réptil", "Mammal": "mamífero", "Bird": "ave", "Amphibian": "anfíbio"}
SIZE = {"Small": "pequeno", "Medium": "médio", "Large": "grande"}
GROUPS = {"H": "Caça", "P": "Pesca", "M": "Mamíferos", "C": "Cães e gatos", "R": "Répteis e anfíbios", "A": "Aves", "Q": "Aquáticos", "E": "Mutantes e secretos", "F": "Fantasiados"}
EXTRA = {"group_deer_whitetailed": "WhitetailDoe-GTAVI.jpg", "fox_americanred": "AmericanRedFox-GTAVI.jpg", "group_holstein_cattle": "Cow-GTAVI.jpg", "sheep_gulfcoast_female": "GulfCoastSheep-GTAVI.jpg", "horse": "Horse-GTAVI.jpg",
         "otter_rare_white": "WhiteRiverOtter-GTAVI.jpg", "chicken_leghorn": "LeghornHen-GTAVI.jpg", "fox_gray": "Foxes-GTAVI-GrayFox-Grassrivers.png", "crab_mutated": "Karkinos-GTAVI.jpg", "cat_poi_secrepc": "PoliceCat-GTAVI.jpg"}
# os fantasiados: nome no jogo
PETS = {"cat_poi_baby": "Baby Bonnet Cat", "cat_poi_discocp": "Patriot Cat", "cat_poi_secrepc": "Police Cat", "dog_poi_cowboy": "Ride 'em Chihuahua", "dog_poi_discoufohp": "Alien Frenchie", "dog_poi_discohh": "Festive Poodle", "dog_poi_discodho": "Gertrude", "dog_poi_salon": "Diva Poodle",
        "dog_poi_rainbow": "Rainbow Poodle", "dog_poi_policedressup": "Police Poodle", "dog_poi_doodled": "Cartoon Labrador", "dog_poi_badgroom": "Bob-Cut Maltese", "pig_poi_dress": "Pretty Pig", "raccoon_poi_patriotic": "Star-Spangled Raccoon", "raccoon_poi_leonida": "Snowbird Raccoon"}
# a figura do compêndio, quando o nome dela não é o do save
CARD = {"seagull_mutated": "SeagullMutated", "dolphin_shortbeakedcommon": "DolphinShortBeakedCommon", "squirrel_easterngray": "SquirrelGray", "chimpanzee_western": "Chimpanzee"}
norm = lambda s: re.sub(r"[^a-z]", "", s.lower())

label = {r["name"][18:]: r["game_label"] for r in csv.DictReader((Path(sys.argv[1]) / "data/save/stat_qualifiers.tsv").open(encoding="utf-8"), delimiter="\t") if r["name"].startswith("discoverable_name_")} | PETS
letters = lambda s: "".join(sorted(re.sub(r"[^a-z]|poi", "", s.lower())))
cards = {letters(i["name"].split("Animals-")[1][:-4]): i["name"] for i in json.loads(Path(sys.argv[3]).read_text("utf-8"))}
page = Path(sys.argv[2]).read_text("utf-8")
facts = {norm(c[1]): c for c in ([x.strip() for x in row.split("||")] for row in re.findall(r"^\|(\d+\|\|.*)$", page, re.M))}
photos = {}
for file, _, name in re.findall(r"^\|([^|\n]+\.(?:jpg|png))\|([^|\n]*)\|([^\n|]*)", page[page.find("==Gallery"):], re.M):
    stem = norm(file.split("-")[0])
    for k in (norm(name), norm(name).rstrip("s"), stem, re.sub(r"^(cat|dog)", "", stem)):
        photos.setdefault(k, file)

groups, seen = {g: [] for g in GROUPS.values()}, set()
for line in (Path(__file__).parent / "animals.txt").read_text("utf-8").splitlines():
    if not line or line.startswith("#"):
        continue
    key, g, pt, rx, note = line.split("|") if line.count("|") == 4 else (line.split("|")[0], line.split("|")[1], line.split("|")[2], "|".join(line.split("|")[3:-1]), line.split("|")[-1])
    assert key in label and key not in seen, key
    seen.add(key)
    name = label[key].title().replace("'S", "'s").replace("And-", "and-") if label[key].isupper() else label[key]
    f = facts.get(norm(name)) or facts.get(norm(name) + "snake") or facts.get(norm(name).removesuffix("snake")) or []
    a = {"id": key, "name": name, "pt": pt}
    if g == "H" and len(f) > 4:
        a["habitat"] = ", ".join(HABITAT.get(h.strip(), h.strip()) for h in f[4].split(",") if h.strip())
        a["weapon"], a["kind"] = re.sub(r"Shrewbury", "Shrewsbury", f[3]), KIND.get(f[2], f[2])
    if g == "P" and len(f) > 3:
        a["habitat"], a["size"] = HABITAT.get(f[2], f[2]), SIZE.get(f[3], f[3])
    a["image"] = EXTRA.get(key) or photos.get(norm(name)) or photos.get(norm(name).removesuffix("snake")) or cards.get(letters(CARD.get(key, key)))
    a["at"] = [m["id"] for m in MARKERS if rx and re.search(rx, m["name"])]
    a["note"] = note
    a["rank"] = "lendário" if "_legendary" in key else "raro" if "_rare_" in key else ""
    groups[GROUPS[g]].append({k: v for k, v in a.items() if v})
missing = sorted(set(label) - seen)
print("fora da lista:", [(k, label[k]) for k in missing])
out = ROOT / "public/data/animals.json"
out.write_text(json.dumps([{"name": k, "animals": v} for k, v in groups.items()], ensure_ascii=False, separators=(",", ":")) + "\n", "utf-8")
every = [a for v in groups.values() for a in v]
print({k: len(v) for k, v in groups.items()}, "total", len(every), "| com foto", sum("image" in a for a in every), "| com ponto", sum("at" in a for a in every), out.stat().st_size // 1024, "KB")
print("caça e lendários sem ponto:", [a["id"] for a in groups["Caça"] if "at" not in a])
print("caça sem ficha:", [a["name"] for a in groups["Caça"] if "weapon" not in a])
print("pesca sem ponto:", [a["id"] for a in groups["Pesca"] if "at" not in a])
