"""Lê (nunca grava) um save de história do GTA 6, como os ports de PC o guardam.

Arquivo: cabeçalho ASAV de 0x170 bytes, AES-256-CTR, bloco LZ4 e, dentro, um JSAV: um índice de seções
e um JSON por seção. As chaves são hashes (joaat) dos nomes.

O formato e as constantes vêm do leitor do VIceStation (GPL-3.0), portado do Makita Launcher (GPL-3.0),
que se apoia na pesquisa do Save Garage. A lista de seções segue o FORMAT.txt de 0x000NULL (MIT).
"""

from __future__ import annotations

import json
import re
import struct
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path

from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes

HEADER, TAG = 0x170, 32
MAX_SAVE, MAX_DECODED = 32 << 20, 64 << 20
TITLE_ID = "7952987A"
# iguais para todo mundo: não dependem de conta nem de jogador
_KEY = bytes.fromhex("76a15074d1daeea87a1d19efac61e8bab3cce5a19658c5f5cb998d2261919eb2")
_COUNTER = bytes.fromhex("6370edc3c58aa56eaac4550b68556e06")

STATS, PLAYER = 0x0635CBD9, 0xE528FE31
WHOLE_GAME = 0x5B5EEFFE      # dono "o jogo todo"; Jason e Lucia têm os seus
TOTAL_PROGRESS = 0xD3526971  # base "totalprogressmade": a lista de 100% do próprio jogo


class SaveError(ValueError):
    """O arquivo não é um save de história íntegro."""


def header_checksum(head: bytes) -> int:
    """Jenkins one-at-a-time com bytes com sinal, pulando o próprio campo da soma."""
    x = 0x4BF672ED
    for i in range(HEADER):
        b = 0 if 0x160 <= i < 0x164 else head[i]
        x = (x + (b - 256 if b > 127 else b)) & 0xFFFFFFFF
        x = (x + (x << 10)) & 0xFFFFFFFF
        x ^= x >> 6
    x = (x + (x << 3)) & 0xFFFFFFFF
    x ^= x >> 11
    return (x + (x << 15)) & 0xFFFFFFFF


def lz4_block(src: bytes, size: int) -> bytes:
    """Descompacta um bloco LZ4 puro, conferindo os limites e o tamanho final."""
    out, i, end = bytearray(), 0, len(src)
    try:
        while i < end:
            token = src[i]
            i += 1
            n = token >> 4
            if n == 15:
                while True:
                    b = src[i]
                    i += 1
                    n += b
                    if b != 255:
                        break
            if i + n > end:
                raise SaveError("bloco LZ4 inválido")
            out += src[i:i + n]
            i += n
            if i == end:
                break
            back = src[i] | src[i + 1] << 8
            i += 2
            n = token & 15
            if n == 15:
                while True:
                    b = src[i]
                    i += 1
                    n += b
                    if b != 255:
                        break
            n += 4
            if not 0 < back <= len(out) or len(out) + n > size:
                raise SaveError("bloco LZ4 inválido")
            start = len(out) - back
            if back >= n:
                out += out[start:start + n]
            else:  # a cópia se sobrepõe: o trecho se repete
                out += (bytes(out[start:]) * (n // back + 1))[:n]
    except IndexError:
        raise SaveError("bloco LZ4 cortado") from None
    if len(out) != size:
        raise SaveError("bloco LZ4 com tamanho errado")
    return bytes(out)


@dataclass
class Save:
    label: str
    saved_at: datetime
    percent: float
    raw: dict[int, bytes]

    def section(self, name: int) -> dict:
        """O conteúdo de uma seção, já fora dos dois invólucros."""
        if name not in self.raw:
            raise SaveError(f"save sem a seção {name:08x}")
        try:
            root = json.loads(self.raw[name])
            return next(iter(root.values()))[f"$0x{name:08x}"]
        except (ValueError, KeyError, StopIteration, AttributeError, TypeError) as e:
            raise SaveError(f"seção {name:08x} ilegível") from e


def decode(raw: bytes) -> Save:
    if not HEADER + TAG < len(raw) <= MAX_SAVE or raw[:4] != b"ASAV":
        raise SaveError("não é um save de história")
    u32 = lambda o: struct.unpack_from("<I", raw, o)[0]
    packed_end, decoded_end, end = u32(0x18), u32(0x1C), u32(0x168)
    percent = struct.unpack_from("<f", raw, 0x158)[0]
    if (u32(8) != 1 or u32(0x14) != HEADER or end > len(raw) or header_checksum(raw) != u32(0x160)
            or not 0 <= percent <= 100 or not HEADER < decoded_end <= HEADER + MAX_DECODED
            or not HEADER < packed_end < end - TAG):
        raise SaveError("cabeçalho inválido")
    dec = Cipher(algorithms.AES(_KEY), modes.CTR(_COUNTER)).decryptor()
    plain = dec.update(raw[HEADER:end - TAG]) + dec.finalize()
    data = lz4_block(plain[:packed_end - HEADER], decoded_end - HEADER)
    if data[:4] != b"JSAV":
        raise SaveError("conteúdo inválido")
    count = sum(struct.unpack_from("<II", data, 8))
    if not 0 < count <= 4096 or 16 + count * 20 > len(data):
        raise SaveError("índice inválido")
    parts = {}
    for i in range(count):
        name, _, _, at, size = struct.unpack_from("<5I", data, 16 + i * 20)
        parts[name] = data[at:at + size].rstrip(b"\0")
    when = datetime.fromtimestamp(struct.unpack_from("<Q", raw, 0x20)[0], timezone.utc)
    label = raw[0x28:0x128].decode("utf-16-le", "replace").split("\0", 1)[0]
    return Save(label, when, percent, parts)


def _list(node) -> list:
    """Lista do save: pura ou embrulhada em {$content, $data}, com inteiros às vezes em texto hexadecimal."""
    if isinstance(node, dict):
        node = node.get("$data") or []
    return [int(v, 16) if isinstance(v, str) else v for v in node]


def stats(save: Save) -> dict[tuple[int, int, int], float]:
    """Todas as estatísticas: (base, qualificador, dono) -> valor."""
    s = save.section(STATS)
    names = [[v & 0xFFFFFFFF for v in _list(s[k])] for k in ("$0x50983a95", "$0x592f1d24", "$0xe93457ea")]
    out = {}
    for table in s.values():
        if isinstance(table, dict) and "$0x92f37a48" in table:
            cols = [_list(table[k]) for k in ("$0x92f37a48", "$0x4d20ff5b", "$0x46be9d78", "$0x450ce2f0")]
            for b, q, o, value in zip(*cols):
                out[names[0][b], names[1][q], names[2][o]] = value
    return out


def player_position(save: Save) -> tuple[float, float]:
    """Onde o personagem estava ao salvar, nas unidades do Open GTA 6 Map (1 unidade = 32 m)."""
    p = save.section(PLAYER)["$0x0c928991"]
    return (p["$x"] + 16384) / 32, (16384 - p["$y"]) / 32


def _blob_names(manifest: Path) -> list[str]:
    """manifest: textos com o tamanho (u32) antes; os dois primeiros são o nome, o resto são os arquivos."""
    b, i, out = manifest.read_bytes(), 0, []
    while i + 4 <= len(b):
        n = struct.unpack_from("<I", b, i)[0]
        if i + 4 + n > len(b):
            raise SaveError("manifest inválido")
        out.append(b[i + 4:i + 4 + n].decode("utf-8", "replace"))
        i += 4 + n
    return out[2:]


def story_files(port: Path) -> list[Path]:
    """O arquivo da versão mais nova de cada save de história de um port."""
    out = []
    for slot in (port / "data" / TITLE_ID / "saves").glob("*/*/SARC*"):
        if slot.name.endswith(".gone"):
            continue
        if "~" not in slot.name:  # formato antigo: o arquivo fica direto na pasta
            out += [f for f in (slot / "Save Game Data", slot / "Save%20Game%20Data") if f.is_file()][:1]
            continue
        versions = [v for v in slot.iterdir() if re.fullmatch(r"v[1-9]\d*", v.name)]
        for v in sorted(versions, key=lambda v: -int(v.name[1:])):
            try:
                out.append(v / str(_blob_names(v / "manifest").index("Save Game Data")))
                break
            except (OSError, ValueError):  # versão ainda sendo gravada: vale a anterior
                continue
    return out
