# consoles

Programa à parte que traz os saves de história do GTA VI do console do jogador para o VIce Codex. O app o chama e lê um JSON por linha (ver `main.py`).

- **Xbox** (`xbox.py`): código na página da Microsoft e leitura da nuvem de saves da própria conta. Baseado no xbox-cloud-save-downloader (MIT, aviso no arquivo).
- **PS5** (`ps5.py` e `ps5helper/`): a Transferência de Dados do console, pela rede local. As chaves e a abertura do save passam pelo [GarlicSaves](https://garlicsaves.com), com a conta gratuita do jogador. `ps5helper/poc` vem do GarlicTransfer e do Save Garage, GPL-3.0 (ver `LICENSE` e `NOTICE-save-garage.txt`).

Só lê. Montar: `pip install -r requirements.txt` e `python build.py`, que põe o programa em `src-tauri/consoles/`.
