import { useMemo, useState } from 'react';
import { wiki } from './api';
import type { Page, Spots } from './content/types';
import { codesAt } from './content/codes';
import { GOALS } from './content/goals';
import { SECRETS, type Secret } from './content/secrets';
import { report } from './report';
import { REQUIREMENTS } from './guide';
import type { MapMarker, MapPack } from './shared/map';
import { LOCALE } from './strings';
import { Icon, Photo, photoOf, plain, Section, Sheet, useCodex, type Codex } from './ui';

export const nameOf = (m: MapMarker) => m.name as string;
export const textOf = (m: MapMarker) => (m.description as string | undefined) ?? '';

export function resolve(pack: MapPack | null, s: Spots): MapMarker[] {
  if (!pack) return [];
  const ids = new Set(s.ids);
  return pack.markers.filter(m => ids.has(m.id) || (s.cats?.includes(m.category) && (!s.types || s.types.includes(m.type ?? '')) && (!s.match || s.match.test(m.id) || s.match.test(nameOf(m)))))
    .sort((a, b) => (s.ids ? s.ids.indexOf(a.id) - s.ids.indexOf(b.id) : 0));
}
export const coverOf = (pack: MapPack | null, p: Pick<Page, 'photo' | 'image' | 'spots'>, shown = 420) => {
  if (p.image) return wiki(p.image, shown);
  const first = p.photo && pack?.markers.find(m => m.id === p.photo);
  if (first && first.photo) return photoOf(pack, first);
  for (const s of p.spots ?? []) {
    const m = resolve(pack, s).find(x => x.photo);
    if (m) return photoOf(pack, m);
  }
  return null;
};

/** O save prova que este segredo foi feito: a arma única dele, a missão ou o encontro. */
export const proven = (s: Secret, by: Codex['bySave']) => !!s.proof && (!!s.proof.spots?.every(x => by.spots.has(x)) || (['weapons', 'tasks', 'events'] as const).some(k => s.proof![k]?.some(x => by[k].has(x))));
/** A foto de um segredo; sem foto, o pedaço do mapa onde ele fica. */
export function Cover({ page, shown }: { page: Page; shown?: number }) {
  const { pack } = useCodex();
  const url = coverOf(pack, page, shown);
  const first = url ? null : page.spots?.flatMap(s => resolve(pack, s))[0];
  return first ? <MapCrop m={first} /> : <Photo url={url} />;
}

/** A página de guia que fala deste marcador, para o cartão do mapa. */
export function guideOf(m: MapMarker): { page: 'guia' | 'segredos'; id: string; title: string; line?: boolean } | null {
  const secret = SECRETS.find(s => s.spots?.some(x => x.ids?.includes(m.id) || (x.match && x.cats?.includes(m.category) && x.match.test(nameOf(m)))));
  if (secret) return { page: 'segredos', id: secret.id, title: secret.title, line: secret.kind === 'line' };
  const goal = Object.entries(GOALS).find(([id, g]) => REQUIREMENTS[id].map?.includes(m.category) && g.spots?.some(s => s.cats?.includes(m.category) && (!s.types || s.types.includes(m.type ?? ''))));
  return goal ? { page: 'guia', id: goal[0], title: REQUIREMENTS[goal[0]].name } : null;
}

const TILE = 512;
/** Um pedaço nítido do mapa em volta de um ponto, com o pino no meio. */
export function MapCrop({ m }: { m: { x: number; y: number } }) {
  const [x, y] = [Math.floor(m.x / TILE), Math.floor(m.y / TILE)];
  return (
    <span className="crop" aria-hidden="true">
      {[-1, 0, 1].flatMap(i => [-1, 0, 1].map(j => <img key={`${i}${j}`} src={`${import.meta.env.BASE_URL}map/tiles/jogo/1/${x + i}_${y + j}.webp`} alt="" loading="lazy" onError={e => (e.currentTarget.hidden = true)} style={{ left: `calc(50% + ${(x + i) * TILE - m.x}px)`, top: `calc(50% + ${(y + j) * TILE - m.y}px)` }} />))}
      <Icon id="pin" />
    </span>
  );
}
/** Leonida inteira com os pontos de um grupo: acesos os que faltam, apagados os feitos. */
export function MiniMap({ list, title }: { list: MapMarker[]; title: string }) {
  const { pack, progress, openMap, player } = useCodex();
  if (!pack || !list.length) return null;
  const { width: w, height: h } = pack.image;
  const left = list.filter(m => !progress.done[m.id]).length;
  return (
    <button className="mini" onClick={() => openMap({ title, ids: list.map(m => m.id), ...(list.length === 1 && { focus: list[0].id }) })}>
      <img src={`${import.meta.env.BASE_URL}map/cover.webp`} alt="" />
      <svg viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
        {list.map(m => <circle key={m.id} cx={m.x} cy={m.y} r={list.length > 150 ? 62 : 95} className={progress.done[m.id] ? 'done' : ''} />)}
        {player && <circle cx={player.x} cy={player.y} r={120} className="you" />}
      </svg>
      <span><Icon id="pin" />{left ? `Abrir o mapa com ${left === 1 ? 'o que falta' : `os ${left} que faltam`}` : 'Tudo feito. Ver no mapa'}</span>
    </button>
  );
}

/** O código do cofre ou da porta deste ponto, se alguém já descobriu. */
export const CodeTag = ({ id }: { id: string }) => {
  const list = codesAt(id);
  return list.length ? <div className="code-tag">{list.map(c => <p key={c.name}><span>{c.kind === 'porta' ? 'Código da porta' : 'Código do cofre'}{c.codes.length > 1 && ' (um destes)'}</span><b className="num">{c.codes.join('  ')}</b></p>)}</div> : null;
};
/** Um lugar: a foto com o nome. Tocar abre o lugar inteiro, e é lá dentro que se marca. */
export function SpotCard({ m, title, away }: { m: MapMarker; title?: string; away?: number }) {
  const { pack, progress, mark, regionOf, openMap, zoom, bySave } = useCodex();
  const [open, setOpen] = useState(false);
  const done = !!progress.done[m.id];
  const auto = bySave.spots.has(m.id);
  const url = photoOf(pack, m);
  const region = regionOf(m);
  const sub = [away !== undefined && (away < 1000 ? `${away} m` : `${(away / 1000).toLocaleString(LOCALE, { maximumFractionDigits: 1 })} km`), m.type, region].filter(Boolean).join(', ');
  return (
    <li>
      <button className={`enter${done ? ' done' : ''}`} onClick={() => setOpen(true)}>
        {url ? <Photo url={url} /> : <MapCrop m={m} />}
        <span><strong>{nameOf(m)}</strong><small>{sub}</small></span>
        {done && <em><Icon id="check" />{auto ? 'Feito no save' : 'Feito'}</em>}
      </button>
      {open && (
        <Sheet label={nameOf(m)} onClose={() => setOpen(false)}>
          {url ? <Photo url={url} alt={nameOf(m)} onClick={() => zoom(url)} /> : <MapCrop m={m} />}
          <div className="sheet-body">
            <div><h2>{nameOf(m)}</h2><p className="soft">{sub}</p></div>
            <CodeTag id={m.id} />
            {textOf(m) && <p>{textOf(m)}</p>}
            {url && <button className="where" aria-label="Ver no mapa" onClick={() => openMap({ title, ids: [m.id], focus: m.id })}><MapCrop m={m} /></button>}
            <div className="row">
              <button className="btn main" onClick={() => openMap({ title, ids: [m.id], focus: m.id })}><Icon id="pin" />Ver no mapa</button>
              {auto ? <span className="proof"><Icon id="check" />Feito no seu save</span> : <button className={`btn${done ? ' on' : ''}`} aria-pressed={done} onClick={() => mark(m.id, !done)}>{done ? <><Icon id="check" />Feito</> : 'Já fiz este'}</button>}
            </div>
            <button className="link" onClick={() => report('erro', { onde: `${nameOf(m)} (${m.id})` })}><Icon id="flag" /> Algo errado neste lugar? Relate</button>
          </div>
        </Sheet>
      )}
    </li>
  );
}

const STEP = 12;
/** Todos os lugares de um grupo, com busca, região e o que falta. */
export function SpotList({ spots, page }: { spots: Spots; page: string }) {
  const { pack, progress, openMap, regionOf } = useCodex();
  const all = useMemo(() => resolve(pack, spots), [pack, spots]);
  const [query, setQuery] = useState('');
  const [region, setRegion] = useState('');
  const [type, setType] = useState('');
  const [left, setLeft] = useState(true);
  const [shown, setShown] = useState(STEP);
  const regions = useMemo(() => [...new Set(all.map(regionOf))].filter(Boolean).sort((a, b) => a.localeCompare(b, LOCALE)), [all, regionOf]);
  const types = useMemo(() => [...new Set(all.map(m => m.type ?? ''))].filter(Boolean), [all]);
  if (!all.length) return null;
  const q = plain(query.trim());
  const list = all.filter(m => (!q || plain(`${nameOf(m)} ${textOf(m)}`).includes(q)) && (!region || regionOf(m) === region) && (!type || m.type === type) && (!left || !progress.done[m.id]));
  const many = all.length > STEP;
  const gone = left ? all.filter(m => progress.done[m.id]).length : 0;
  const title = all.length > 1 ? spots.title : page;
  return (
    <Section title={spots.title} text={spots.text} tools={<button className="btn main" onClick={() => openMap({ title, ids: list.map(m => m.id), ...(list.length === 1 && { focus: list[0].id }) })} disabled={!list.length}><Icon id="pin" />{list.length > 1 ? `Marcar os ${list.length} no mapa` : 'Marcar no mapa'}</button>}>
      {many && (
        <div className="toolbar">
          <input className="field" type="search" placeholder="Filtrar por nome ou descrição" aria-label="Filtrar lugares" value={query} onChange={e => { setQuery(e.target.value); setShown(STEP); }} />
          {regions.length > 1 && <select className="field" aria-label="Região" value={region} onChange={e => { setRegion(e.target.value); setShown(STEP); }}><option value="">Todas as regiões</option>{regions.map(r => <option key={r}>{r}</option>)}</select>}
          {types.length > 1 && <select className="field" aria-label="Tipo" value={type} onChange={e => { setType(e.target.value); setShown(STEP); }}><option value="">Todos os tipos</option>{types.map(r => <option key={r}>{r}</option>)}</select>}
          <span className="soft num">{all.filter(m => progress.done[m.id]).length} de {all.length} marcados</span>
        </div>
      )}
      <ul className="spots">{list.slice(0, shown).map(m => <SpotCard key={m.id} m={m} title={title} />)}</ul>
      {!list.length && <p className="soft">{gone === all.length ? 'Tudo feito por aqui.' : 'Nenhum lugar com esse filtro.'}</p>}
      {(gone > 0 || !left) && <button className="link more" onClick={() => setLeft(!left)}>{left ? `Mostrar também ${gone === 1 ? 'o feito' : `os ${gone} feitos`}` : 'Esconder os feitos'}</button>}
      {list.length > shown && <button className="btn more" onClick={() => setShown(shown + STEP * 3)}>Mostrar mais ({list.length - shown})</button>}
    </Section>
  );
}
