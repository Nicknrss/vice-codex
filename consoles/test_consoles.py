"""python -m unittest: sem rede e sem save de verdade."""
import struct, tempfile, unittest
from pathlib import Path
import ps5, xbox


def container(body=b"x" * 64):
    head = bytearray(xbox.HEAD)
    head[:4] = b"ASAV"
    struct.pack_into("<I", head, 0x168, xbox.HEAD + len(body))
    return bytes(head) + body


class Consoles(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.TemporaryDirectory(); self.addCleanup(self.dir.cleanup)
        self.root = Path(self.dir.name)

    def keep(self, files):
        out = []
        for i, (name, raw) in enumerate(files):
            f = self.root / f"{i}.bin"; f.write_bytes(raw); out.append((name, f))
        return xbox.keep(out, self.root / "saves" / "x")

    def test_xbox_keeps_only_whole_story_saves(self):
        got = self.keep([("SARC0003/Save Game Data", container()), ("SARC0003/Save Game Header", container()[:200]), ("Player/Save Game Data", container())])
        self.assertEqual(got, ["SARC0003"])
        self.assertEqual((self.root / "saves/x/SARC0003.sav").read_bytes(), container())

    def test_ps5_keeps_the_header_beside_the_open_save(self):
        got = self.keep([("sce_sdmemory/memory.dat", b"JSAV1234"), ("sce_sdmemory/chives.dat", b"SLAYER1\0....." + container())])
        self.assertEqual(got, ["SARC0015"])
        self.assertEqual((self.root / "saves/x/SARC0015.head").read_bytes(), container()[:xbox.HEAD])

    def test_nothing_known_is_an_error_and_keeps_the_old_download(self):
        self.keep([("SARC0001/Save Game Data", container())])
        with self.assertRaises(xbox.XboxError):
            self.keep([("SARC0001/Save Game Data", b"????")])
        self.assertTrue((self.root / "saves/x/SARC0001.sav").is_file())

    def test_only_reads_and_only_known_hosts(self):
        for method, url in (("PUT", "https://titlestorage.xboxlive.com/a"), ("GET", "https://example.com/")):
            with self.assertRaises(xbox.XboxError):
                xbox.request(method, url, {})
        self.assertEqual(xbox.SCID, "00000000-0000-0000-0000-00007952987a")


if __name__ == "__main__":
    unittest.main()
