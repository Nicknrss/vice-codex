"""Monta o ViceCodexConsoles em src-tauri/consoles, de onde ele vai para o instalador. Serve para Windows, Linux e Mac."""
import sys
from pathlib import Path

import PyInstaller.__main__

HERE = Path(__file__).resolve().parent
args = ["--noconfirm", "--noupx", "--onefile", "--console", "--name", "ViceCodexConsoles", "--paths", str(HERE), "--paths", str(HERE / "ps5helper"),
        "--hidden-import", "ps5helper", "--distpath", str(HERE.parent / "src-tauri" / "consoles"), "--workpath", str(HERE / "build"), "--specpath", str(HERE / "build")]
if sys.platform == "win32":
    args += ["--icon", str(HERE.parent / "src-tauri" / "icons" / "icon.ico")]
PyInstaller.__main__.run([*args, str(HERE / "main.py")])
