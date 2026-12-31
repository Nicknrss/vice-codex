"""Monta os ladrilhos do mapa a partir dos do gtadb.org (estilo "day", CC BY 4.0), o mesmo mapa do VIceStation.

    git clone --depth 1 --filter=blob:none --sparse https://github.com/rolux/gtadb.org
    cd gtadb.org && git sparse-checkout set --no-cone "maps/tiles/6/day/6/*"
    python tools/make_tiles.py gtadb.org/maps/tiles/6/day          (precisa do Pillow e do numpy)

Também aceita uma imagem só, de 8704 x 11264 (nível 2 em diante):  python tools/make_tiles.py map.webp

O nível 2 tem a escala das coordenadas do map.json; o 0, 4 vezes mais. Saem dois estilos: "jogo", com as cores de origem,
e "relevo", que pinta de marrom as serras. Ele usa o sombreado que o mapa já tem: não são altitudes medidas.
"""
import os
import shutil
import sys
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
SOURCE = Path(sys.argv[1]) if len(sys.argv) > 1 else None
MAP = Path(__file__).parent.parent / "public" / "map"
OUT = MAP / "tiles"
SIZE, W, H = 1024, 8704, 11264
WATER = (47, 144, 176)
RAMP = ((0, (126, 164, 104)), (0.25, (168, 178, 112)), (0.5, (196, 170, 108)), (0.8, (170, 124, 78)), (1, (142, 98, 66)))


def write(im, style, level, x, y):
    im.save(OUT / style / str(level) / f"{x}_{y}.webp", quality=84, method=4)


def fine(job):
    """Um ladrilho de 1024 feito de 16 de origem. Devolve a versão no nível 2, para montar a imagem inteira."""
    level, x, y = job
    zoom, first = 6 - level, 8 * 2 ** (2 - level)
    im, any_ = Image.new("RGB", (SIZE, SIZE), WATER), False
    for j in range(4):
        for i in range(4):
            f = SOURCE / str(zoom) / f"{zoom},{y * 4 + j + first},{x * 4 + i + first}.jpg"
            if f.exists():
                im.paste(Image.open(f), (i * 256, j * 256))
                any_ = True
    if any_ and np.abs(np.asarray(im.resize((64, 64))).astype(int) - WATER).max() > 4:  # mar liso não precisa de ladrilho
        write(im, "jogo", level, x, y)
    small = SIZE >> (2 - level)
    return x * small, y * small, im.resize((small, small), Image.LANCZOS)


def half(job):
    """O nível 1, com quatro ladrilhos do nível 0."""
    x, y = job
    im, any_ = Image.new("RGB", (SIZE, SIZE), WATER), False
    for j in range(2):
        for i in range(2):
            f = OUT / "jogo" / "0" / f"{x * 2 + i}_{y * 2 + j}.webp"
            if f.exists():
                im.paste(Image.open(f).resize((SIZE // 2, SIZE // 2), Image.LANCZOS), (i * SIZE // 2, j * SIZE // 2))
                any_ = True
    if any_:
        write(im, "jogo", 1, x, y)


def relief(im):
    """Terra verde pintada conforme a serra: quanto mais o sombreado varia em volta, mais marrom."""
    def blur(a, r):
        for axis in (0, 1, 0, 1):
            pad = [(r + 1, r) if k == axis else (0, 0) for k in (0, 1)]
            c = np.cumsum(np.pad(a, pad, mode="edge"), axis=axis, dtype=np.float64)
            n = 2 * r + 1
            a = ((c[n:] - c[:-n]) if axis == 0 else (c[:, n:] - c[:, :-n])) / n
        return a.astype(np.float32)

    half = im.resize((W // 4, H // 4), Image.BOX)
    a = np.asarray(half).astype(np.float32)
    land = ((a[..., 1] > a[..., 0] + 14) & (a[..., 1] > a[..., 2] + 4)).astype(np.float32)
    light = a.sum(axis=2) / 3
    open_ = (blur(land, 1) > 0.98).astype(np.float32)  # terra longe de estrada, água e prédio
    open_ = (blur(open_, 1) > 0.98).astype(np.float32)
    slope = np.minimum(np.hypot(*np.gradient(light)), 8)
    hill = blur(slope * open_, 28) / (blur(open_, 28) + 0.06)
    hill = np.clip((hill - 1.7) / 3, 0, 1)
    wide = blur(light * land, 40) / (blur(land, 40) + 1e-3)
    hill, wide = (Image.fromarray(v.astype(np.float32)).resize((W, H), Image.BILINEAR) for v in (hill, wide))
    out = np.asarray(im).copy()
    for y in range(0, H, 1024):
        c = out[y:y + 1024].astype(np.float32)
        t = np.asarray(hill.crop((0, y, W, y + c.shape[0])))
        shade = np.clip(c.sum(axis=2) / 3 / np.maximum(np.asarray(wide.crop((0, y, W, y + c.shape[0]))), 40), 0.4, 1.35) ** 1.7
        tint = np.stack([np.interp(t, [k for k, _ in RAMP], [v[i] for _, v in RAMP]) for i in range(3)], axis=2) * shade[..., None]
        green = np.clip((c[..., 1] - np.maximum(c[..., 0] - 0, c[..., 2]) - 3) / 12, 0, 1)[..., None]
        out[y:y + 1024] = np.clip(c + (tint - c) * green, 0, 255)
    return Image.fromarray(out)


def pyramid(im, style, first=2):
    with ThreadPoolExecutor(12) as pool:
        for level in range(2, 7):
            if level >= first:
                for y in range(0, im.height, SIZE):
                    for x in range(0, im.width, SIZE):
                        pool.submit(write, im.crop((x, y, min(x + SIZE, im.width), min(y + SIZE, im.height))), style, level, x // SIZE, y // SIZE)
            if level == 5:  # inteiro, fica por baixo enquanto os ladrilhos chegam
                im.save(OUT / style / "base.webp", quality=86)
            im = im.resize((im.width // 2, im.height // 2), Image.LANCZOS)


def main():
    whole = SOURCE.is_file()
    for style in ("jogo", "relevo"):
        shutil.rmtree(OUT / style, ignore_errors=True)
        for level in range(7):
            (OUT / style / str(level)).mkdir(parents=True)
    if whole:
        im = Image.open(SOURCE).convert("RGB")
    else:
        im = Image.new("RGB", (W, H), WATER)
        jobs = [(0, x, y) for y in range(H * 4 // SIZE) for x in range(W * 4 // SIZE)]
        with ProcessPoolExecutor(os.cpu_count()) as pool:
            for x, y, small in pool.map(fine, jobs, chunksize=8):
                im.paste(small, (x, y))
            list(pool.map(half, [(x, y) for y in range(H * 2 // SIZE) for x in range(W * 2 // SIZE)], chunksize=8))
    im.resize((1400, 1812), Image.LANCZOS).save(MAP / "cover.webp", quality=84)  # fundo da Início sem o jogo instalado
    pyramid(im, "jogo")
    pyramid(relief(im), "relevo")


if __name__ == "__main__":
    main()
