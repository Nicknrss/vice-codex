"""Tudo com saves montados aqui: nenhum save de verdade entra no repositório."""

import json
import struct
import sys
from pathlib import Path

import pytest
from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes

sys.path.insert(0, str(Path(__file__).parents[1]))
from vice_codex import completion as C  # noqa: E402
from vice_codex import save as S  # noqa: E402


def lz4_store(data: bytes) -> bytes:
    n, out = len(data), bytearray([0xF0])
    n -= 15
    while n >= 255:
        out.append(255)
        n -= 255
    out.append(n)
    return bytes(out) + data


def make(progress: dict, percent=75.0) -> bytes:
    quals = list(progress)
    ints = lambda v: {"$content": "int_array", "$data": v}
    n = len(quals)
    stats = {"$0x085ee24c": {"$0x92f37a48": ints([0] * n), "$0x4d20ff5b": ints(list(range(n))),
                             "$0x46be9d78": ints([0] * n), "$0x450ce2f0": ints(list(progress.values()))},
             "$0x50983a95": ints([S.TOTAL_PROGRESS]), "$0x592f1d24": ints([hex(q) for q in quals]),
             "$0xe93457ea": ints([S.WHOLE_GAME])}
    parts = {S.STATS: stats, S.PLAYER: {"$0x0c928991": {"$x": 0.0, "$y": 0.0, "$z": 1.0}}}
    blobs = [(k, json.dumps({"$0x7a47cb05": {f"$0x{k:08x}": v}}).encode() + b"\0") for k, v in parts.items()]
    index, body, at = b"", b"", 16 + 20 * len(blobs)
    for k, b in blobs:
        index += struct.pack("<5I", k, 0, 0, at + len(body), len(b))
        body += b
    data = b"JSAV" + struct.pack("<3I", 3, 1, len(blobs) - 1) + index + body
    packed = lz4_store(data)
    pad = 16 - len(packed) % 16
    e = Cipher(algorithms.AES(S._KEY), modes.CTR(S._COUNTER)).encryptor()
    enc = e.update(packed + bytes([pad]) * pad)
    h = bytearray(S.HEADER)
    struct.pack_into("<4s5I", h, 0, b"ASAV", 2, 1, 3, 0x180, S.HEADER)
    struct.pack_into("<IIQ", h, 0x18, S.HEADER + len(packed), S.HEADER + len(data), 1767000000)
    h[0x28:0x28 + 8] = "Olá!".encode("utf-16-le")
    struct.pack_into("<f", h, 0x158, percent)
    struct.pack_into("<I", h, 0x168, S.HEADER + len(enc) + S.TAG)
    struct.pack_into("<I", h, 0x160, S.header_checksum(bytes(h)))
    return bytes(h) + enc + bytes(S.TAG)


def test_reads_label_position_and_progress():
    save = S.decode(make({0: 75.2, C.STORY: 100.0, 0x66D7B9DD: 5.0, 0x336165A1: 69.230774}))
    assert (save.label, S.player_position(save)) == ("Olá!", (512.0, 512.0))
    c = C.completion(save)
    by = {i["id"]: i for i in c["items"]}
    assert (c["overall"], c["story"]) == (75.2, 100.0)
    assert (by["flamingos"]["done"], by["gangs"]["done"]) == (5, 27)
    assert by["hoops"]["done"] is None  # o save não diz: não vira zero


def test_lz4_overlapping_copy():
    assert S.lz4_block(bytes([0x24]) + b"ab" + b"\x02\x00" + bytes([0x10]) + b"c", 11) == b"ab" * 5 + b"c"


@pytest.mark.parametrize("at", [0, 0x30, 0x160])
def test_damaged_header_is_refused(at):
    raw = bytearray(make({0: 1.0}))
    raw[at] ^= 0xFF
    with pytest.raises(S.SaveError):
        S.decode(bytes(raw))


def test_cut_file_is_refused():
    with pytest.raises(S.SaveError):
        S.decode(make({0: 1.0})[:-40])


def test_newest_complete_version_wins(tmp_path):
    slot = tmp_path / "data" / S.TITLE_ID / "saves" / "u" / "c" / "SARC0000~00"
    for v in ("v9", "v10", "v11"):
        (slot / v).mkdir(parents=True)
    names = b"".join(struct.pack("<I", len(n)) + n for n in (b"a", b"b", b"Header", b"Save Game Data"))
    for v in ("v9", "v10"):
        (slot / v / "manifest").write_bytes(names)
    assert S.story_files(tmp_path) == [slot / "v10" / "1"]  # a v11 ainda não tem manifest


def test_requirements_are_unique():
    assert len({r.key for r in C.REQUIREMENTS}) == len({r.id for r in C.REQUIREMENTS}) == len(C.REQUIREMENTS)
    assert {r.group for r in C.REQUIREMENTS} == set(C.GROUPS)
