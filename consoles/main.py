"""Busca os saves de história do GTA VI no Xbox ou no PS5 do próprio jogador, para o VIce Codex.

    main.py xbox <pasta do app>
    main.py ps5 <pasta do app> [ip do console]
    main.py helper <verbo> ...        a parte que fala com o PS5 (ps5helper), chamada por ps5.py

Escreve um JSON por linha a cada passo e termina em {"step": "done"} ou {"step": "error"}. Lê da
entrada {"pick": "<usuário>"}; quando a entrada fecha, cancela e solta o console. Só lê: nada é gravado
no console nem na nuvem. Os saves ficam em <pasta do app>/saves/<xbox|ps5>.
"""

import json
import sys
import threading
import time
from pathlib import Path

sys.path.insert(0, str(Path(getattr(sys, "_MEIPASS", Path(__file__).parent)) / "ps5helper"))


def main() -> None:
    verb = sys.argv[1] if len(sys.argv) > 2 else ""
    if verb == "helper":
        import ps5helper
        sys.argv = ["ps5helper", *sys.argv[2:]]
        ps5helper.main()
        return
    if verb not in ("xbox", "ps5"):
        raise SystemExit(__doc__)
    import ps5
    import xbox
    sys.stdout.reconfigure(encoding="utf-8")
    xbox.HOME = Path(sys.argv[2])
    ended = threading.Event()

    def tell(state: dict) -> None:
        print(json.dumps(state, ensure_ascii=False), flush=True)
        if state.get("step") in ("done", "error", "consoles", "idle"):
            ended.set()

    if verb == "xbox":
        trip = xbox.Cloud(tell)
        trip.sync() or trip.start()
    else:
        trip = ps5.Ps5(tell)
        trip.start(sys.argv[3] if len(sys.argv) > 3 else None)

    def orders() -> None:
        for line in sys.stdin:
            try:
                who = json.loads(line).get("pick")
            except (ValueError, AttributeError):
                continue
            if who and verb == "ps5":
                trip.pick(str(who))
        trip.cancel()
        time.sleep(10 if verb == "ps5" else 0)  # o PS5 precisa ser avisado para sair do modo de transferência
        ended.set()

    threading.Thread(target=orders, daemon=True).start()
    ended.wait()


if __name__ == "__main__":
    main()
