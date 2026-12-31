<div align="center">

# VIce Codex

**The 100% guide for GTA VI story mode that reads your save.**
It shows what the game itself counts towards 100%, and what you have left.

<sub>made by <b>Nicknrss</b></sub>

</div>

**[Open the site](https://nicknrss.github.io/vice-codex/)** · **[Download](https://github.com/Nicknrss/vice-codex/releases/latest)** for Windows, Linux and Mac

**1.0 beta.** Found something new, or something wrong? Tell us from the app or the site, under Comunidade: see [`CONTRIBUTING.md`](CONTRIBUTING.md).

> A fan project, not affiliated with Rockstar Games or Take-Two Interactive. It includes no game files. The interface is in Brazilian Portuguese for now.

If it helps you, a star on this repository helps other players find it.

## What it does

- **100% guide:** the 34 requirements the game tracks, with your count, steps and places. The numbers come from your save, always the newest one.
- **Map of Leonida:** over 11,000 places, sharp down to the street, with a relief style and fog over the cities you have not reached.
- **Achievements:** all 55, each with how to get it, what it needs and where.
- **Missions:** all 101 with where they start, steps and what they unlock. The ending stays behind a spoiler warning.
- **Secrets and events,** with requirements, steps, and safe and door codes.
- **Tips:** ways to earn money and who buys what, tools, shops, tattoos, hair, make-up and nails, characters, and every known animal, including the legendary ones.
- **Search** across all of it.
- **Weapons and cars:** where to find each one, legendary guns, and which shop sells the part you want.
- **Cheats** of GTA VI and of the classic games.
- **On your phone:** scan a QR code and use the map and guide on the same Wi-Fi.
- **Community:** report a mistake, a new place or a mission from inside the app.

**Your save, found for you.** The app looks for your port's folder, or takes the one VIceStation uses. It can also bring the saves of an Xbox or a PS5.

**Read-only.** VIce Codex never writes to your save, the game or its memory. Story mode only.

## Download

| System | File |
| --- | --- |
| Windows 10 and 11 | `VIce-Codex-Windows-setup.exe` |
| Linux, any distribution | `VIce-Codex-Linux.AppImage` (make it executable and open it) |
| Debian, Ubuntu / Fedora | `VIce-Codex-Linux.deb` / `VIce-Codex-Linux.rpm` |
| Mac with Apple Silicon / Intel | `VIce-Codex-Mac-Apple.dmg` / `VIce-Codex-Mac-Intel.dmg` |

The files are not signed with a paid certificate. Windows may show SmartScreen: choose "More info", then "Run anyway". On a Mac, allow the app in System Settings, Privacy & Security.

On the site there is no save to read: you tick things by hand, and they stay in your browser.

## From the same author

VIce Codex is one of four projects for playing GTA VI on PC. Each one works on its own.

<table>
<tr>
<td width="33%" valign="top">
<img src="public/projects/vicestation.webp" width="72" alt="">
<h3><a href="https://github.com/Nicknrss/VIceStation">VIceStation</a></h3>
<p><b>Start here to play.</b> One app that installs the PC port that fits your graphics card, tunes it, explains crashes and backs up your saves.</p>
<p><a href="https://github.com/Nicknrss/VIceStation/releases/latest"><b>Download VIceStation</b></a></p>
</td>
<td width="33%" valign="top">
<img src="public/projects/vicemenu.webp" width="72" alt="">
<h3><a href="https://github.com/Nicknrss/VIceMenu">VIceMenu</a></h3>
<p><b>The in-game menu.</b> Play as Niko Bellic, Brian, Vicki or about 300 others, and spawn 281 vehicles. Story mode only.</p>
<p>Early version: back up your saves first.</p>
<p><a href="https://github.com/Nicknrss/VIceMenu"><b>See VIceMenu</b></a></p>
</td>
<td width="33%" valign="top">
<img src="public/projects/vicetuberadio.webp" width="72" alt="">
<h3><a href="https://github.com/Nicknrss/VIceTubeRadio">VIceTubeRadio</a></h3>
<p><b>Your music on the car radio.</b> YouTube Music as a real station on the game's wheel, with your phone as the remote.</p>
<p>Early version.</p>
<p><a href="https://github.com/Nicknrss/VIceTubeRadio/releases"><b>Get VIceTubeRadio</b></a></p>
</td>
</tr>
</table>

<img src="public/projects/pywel-codex.webp" width="56" align="left" alt="">

**Playing Crimson Desert too?** [Pywel Codex](https://github.com/Nicknrss/pywel-codex) is the older brother of this project, and where the idea came from: map, guides and 100%, read from your save. It also runs [in the browser](https://pywel-codex.github.io/).

## Where it reads

Story saves of the Xbox Series version, as the PC ports keep them, in `data\7952987A\saves` of the port's folder. Checked with VIctory Bogdy saves. The other ports use the same folder layout.

## Running it

You need [Rust](https://rustup.rs) and [Node.js](https://nodejs.org) 22 or newer. On Linux, also [Tauri's packages](https://tauri.app/start/prerequisites/).

```
npm install
npm run tauri dev
```

The part that talks to the consoles is built with Python, see [`consoles/`](consoles/README.md).

Tests: `cargo test` inside `src-tauri`. They build their own saves. **Never attach your save to an issue:** it is personal.

## Licence and credits

GPL-3.0, see [`LICENSE`](LICENSE).

- **Save format:** the reader comes from VIceStation, ported from Makita Launcher (GPL-3.0) and based on the research of [Save Garage](https://github.com/NotHGM/save-garage) (GPL-3.0). Section names from [gta6-save-editor](https://github.com/0x000NULL/gta6-save-editor) (MIT).
- **Names of the save's fields:** [gta6-hash-database](https://github.com/NotHGM/gta6-hash-database) by NotHGM (MIT).
- **Map:** [Open GTA 6 Map](https://github.com/fbritoferreira/gta6) by fbritoferreira and contributors, and [gtadb.org](https://map.gtadb.org), CC BY 4.0. Details in [`public/map/LICENSE.txt`](public/map/LICENSE.txt).
- **Look, map viewer and achievement list:** VIceStation (GPL-3.0). Lettering: Barlow and Barlow Condensed (OFL).
- **Consoles:** [Save Garage](https://github.com/NotHGM/save-garage) and GarlicTransfer (GPL-3.0), xbox-cloud-save-downloader (MIT). See `consoles/`.
- **Pictures:** shown from [gta.wiki](https://gta.wiki) and Open GTA 6 Map, not included here.
- **Mission names:** Astra XO by jazzbuzz (GPL-3.0).
- **Real cars and guns:** Wikipedia and Wikimedia Commons. Each picture names its author and licence, and is loaded from there.
- **Tips, missions and animals:** facts checked against gta.wiki (CC BY-NC-SA 3.0), [allthings.how](https://allthings.how), [GAMES.GG](https://games.gg) and [Shacknews](https://www.shacknews.com), written in our own words.
- **100% goals:** [100% Completion in GTA VI](https://gta.wiki/w/100%25_Completion_in_GTA_VI), gta.wiki.

Grand Theft Auto and its names belong to Rockstar Games and Take-Two Interactive.
