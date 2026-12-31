/** O progresso que chegou do app: a pessoa confere e aceita antes de qualquer coisa mudar aqui. */
import { useEffect, useState } from 'react';
import { arrived, keepPack, type Pack } from './handoff';
import { pct, relative, Sheet } from './ui';

export function Arrival({ done }: { done(): void }) {
  const [pack, setPack] = useState<Pack | null>(null);
  useEffect(() => void arrived().then(setPack), []);
  if (!pack) return null;
  const { read, docs } = pack;
  const marks = Object.keys((docs['vice-codex-map']?.done as object) ?? {}).length + Object.keys(docs['vice-codex-checks'] ?? {}).length;
  return (
    <Sheet label="Seu progresso chegou" onClose={() => setPack(null)}>
      <div className="sheet-body"><h2>Seu progresso chegou</h2>
        {read && <p><b>{pct(read.completion.overall)}</b> do jogo, salvo {relative(read.savedAt * 1000)}.</p>}
        {marks > 0 && <p>{marks === 1 ? '1 item marcado por você.' : `${marks} itens marcados por você.`}</p>}
        <p className="soft">Ele fica guardado só neste navegador e se junta ao que você já marcou aqui.</p>
        <div className="row"><button className="btn main" onClick={() => { keepPack(pack); done(); }}>Usar neste aparelho</button><button className="btn" onClick={() => setPack(null)}>Agora não</button></div></div>
    </Sheet>
  );
}
