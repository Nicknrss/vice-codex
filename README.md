<div align="center">

# VIce Codex

**The 100% guide for GTA VI story mode that reads your save.**
It shows what the game itself counts towards 100%, and what you have left.

</div>

> **Status: in development, nothing to download yet.** The save reader works. The app window is next.
> A fan project, not affiliated with Rockstar Games or Take-Two Interactive. It includes no game files.

## What it will do

- **100% guide:** the 34 requirements the game tracks, from gang operations to basketball hoops, with your count and the goal. The numbers come from your save.
- **Map of Leonida:** collectibles, activities and places, with your character where you last saved.
- **Achievements:** the ones you have, read from the save, and what is missing.
- **Made for a second monitor,** next to the game.

**Read-only.** VIce Codex never writes to your save, the game or its memory. Story mode only.

## From the same author

VIce Codex is one of four projects for playing GTA VI on PC. Each one works on its own.

<table>
<tr>
<td width="50%" valign="top">
<a href="https://github.com/Nicknrss/VIceStation"><img src="https://raw.githubusercontent.com/Nicknrss/VIceStation/HEAD/docs/images/overview.png" alt="VIceStation: the overview screen"></a>
<h3><a href="https://github.com/Nicknrss/VIceStation">VIceStation</a></h3>
<p><b>Start here to play.</b> One app that installs the PC port that fits your graphics card, tunes it, explains crashes and backs up your saves.</p>
<p><a href="https://github.com/Nicknrss/VIceStation/releases/latest"><b>Download VIceStation</b></a></p>
</td>
<td width="50%" valign="top">
<h3><a href="https://github.com/Nicknrss/VIceMenu">VIceMenu</a></h3>
<p><b>The in-game menu.</b> Play as Niko Bellic, Brian, Vicki or about 300 others, and spawn 281 vehicles. Story mode only, with keyboard or controller.</p>
<p>Early version: back up your saves first.</p>
<p><a href="https://github.com/Nicknrss/VIceMenu/releases"><b>Get VIceMenu</b></a></p>
</td>
</tr>
<tr>
<td colspan="2" valign="top">
<h3><a href="https://github.com/Nicknrss/VIceTubeRadio">VIceTubeRadio</a></h3>
<p><b>YouTube Music on the game's radio.</b> A station of its own on the wheel, with the player over the game and your phone as the remote.</p>
<p>Early version: not tried in the game yet.</p>
</td>
</tr>
</table>

Playing Crimson Desert too? [Pywel Codex](https://github.com/Nicknrss/pywel-codex) is where the idea came from.

## Where it reads

Story saves of the Xbox Series version, as the PC ports keep them, in `data\7952987A\saves` of the port's folder. Checked with VIctory Bogdy saves. The other ports use the same folder layout.

## Running the tests

```
pip install -r requirements.txt pytest
python -m pytest tests
```

The tests build their own saves. **Never attach your save to an issue:** it is personal.

## Licence and credits

GPL-3.0, see [`LICENSE`](LICENSE).

- **Save format:** the reader comes from VIceStation, ported from Makita Launcher (GPL-3.0) and based on the research of [Save Garage](https://github.com/NotHGM/save-garage) (GPL-3.0). Section names from [gta6-save-editor](https://github.com/0x000NULL/gta6-save-editor) (MIT).
- **Names of the save's fields:** [gta6-hash-database](https://github.com/NotHGM/gta6-hash-database) by NotHGM (MIT).
- **100% goals:** [100% Completion in GTA VI](https://gta.wiki/w/100%25_Completion_in_GTA_VI), gta.wiki.

Grand Theft Auto and its names belong to Rockstar Games and Take-Two Interactive.
