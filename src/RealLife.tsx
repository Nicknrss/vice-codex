import { openLink } from './api';
import { useData } from './data';
import { Photo } from './ui';

interface Real { base: string; also?: string[]; page?: string; photo?: string; file?: string; by?: string; licence?: string }
/** O carro ou a arma de verdade em que o jogo se inspirou. */
export function RealLife({ kind, name }: { kind: 'cars' | 'guns'; name: string }) {
  const r = useData<Record<'cars' | 'guns', Record<string, Real>>>('real')?.[kind][name];
  if (!r) return null;
  return (
    <figure>{r.photo && <Photo url={r.photo} alt={r.page ?? r.base} />}
      <figcaption><strong>Na vida real</strong><span>{r.base}</span>{r.also && <small>Também lembra {r.also.join(' e ')}.</small>}
        <small>{r.page && <button className="link" onClick={() => openLink(`https://en.wikipedia.org/wiki/${encodeURIComponent(r.page!.replaceAll(' ', '_'))}`)}>Abrir na Wikipédia</button>}{r.file && <> Foto: <button className="link" onClick={() => openLink(`https://commons.wikimedia.org/wiki/File:${encodeURIComponent(r.file!.replaceAll(' ', '_'))}`)}>{r.by || 'Wikimedia Commons'}</button>, {r.licence}</>}</small></figcaption></figure>
  );
}
