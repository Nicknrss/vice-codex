"""Os nomes e descrições do mapa nos outros idiomas: public/map/text-<idioma>.json.

    python tools/map_text.py <pasta das fontes> en es ...

A pasta traz locations.json (inglês) e l10n-<idioma>.json do Open GTA 6 Map (CC BY 4.0). Os pontos que só existem no
nosso map.json (gtadb.org) têm nome próprio e a descrição "Inspirado em: ...", traduzida aqui.
"""
import json
import re
import sys
from pathlib import Path

SRC, LANGS = Path(sys.argv[1]), sys.argv[2:]
OUT = Path(__file__).resolve().parent.parent / "public/map"
load = lambda f: json.loads((SRC / f).read_text("utf-8"))
FIXED = {"en": {"Inspirado em:": "Inspired by:", "Dá para entrar.": "You can go inside."}}
markers = json.loads((OUT / "map.json").read_text("utf-8"))["markers"]
places = {l["id"]: l for l in load("locations.json")}
for lang in LANGS:
    l10n = {"names": {}, "items": {}} if lang == "en" else load(f"l10n-{lang}.json")
    out, left = {}, 0
    for m in markers:
        l = places.get(m["id"])
        if l:
            d = (l10n["items"].get(m["id"], {}).get("d") or l["description"] or "").strip()
            d = re.sub(r"\s*(A member reports?|Unique find:?)\s*", " ", d).strip()
            name = l10n["names"].get(l["name"], l["name"])
        else:
            name, d = m["name"], m.get("description", "")
            for a, b in FIXED[lang].items():
                d = d.replace(a, b)
            left += bool(re.search(r"[ãõçáéíóúâêô]", d))
        kind = l["type"] if l and lang == "en" else l10n.get("types", {}).get(l["type"], l["type"]) if l else m.get("type")
        row = [name, d if d != name else "", kind or ""]
        while not row[-1]:
            row.pop()
        out[m["id"]] = row
    (OUT / f"text-{lang}.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n", "utf-8")
    print(lang, len(out), "pontos;", left, "sem fonte e com acento")
