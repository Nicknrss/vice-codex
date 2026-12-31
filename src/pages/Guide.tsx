import { useMemo, useState } from 'react';
import { wiki } from '../api';
import { GOALS } from '../content/goals';
import { useData, type VehicleClass } from '../data';
import { amount, average, GROUPS, isDone, nearest, ratio, tally, type Goal, type GroupId } from '../guide';
import { coverOf, SpotCard } from '../spots';
import { Bar, Chips, Icon, PageHead, pct, Photo, plain, Section, useCodex } from '../ui';
import { AnimalGuide } from './Animals';
import { GuidePage } from './GuidePage';

type Tab = 'tudo' | GroupId;
export function Guide() {
  const { goals, overall, state } = useCodex();
  const [tab, setTab] = useState<Tab>('tudo');
  const [done, setDone] = useState(false);
  const known = overall != null && goals.some(g => g.done !== null);
  const closed = goals.filter(isDone);
  const list = nearest(goals).filter(g => tab === 'tudo' || g.group === tab);
  const shut = closed.filter(g => tab === 'tudo' || g.group === tab);
  return (
    <div className="page"><div className="wrap">
      <PageHead page="guia" title="Guia dos 100%">
        {known ? `Faltam ${goals.length - closed.length} das ${goals.length} metas` : `São ${goals.length} metas, além da história`}. Toque numa para ver o passo a passo, ou marque os lugares aqui mesmo.
      </PageHead>
      <div className="areas" role="group" aria-label="Áreas">
        <AreaButton on={tab === 'tudo'} name="Tudo" value={known ? overall / 100 : average(goals) / 100} text={state?.current?.completion.story != null ? `História: ${pct(state.current.completion.story)}` : `${goals.length} metas`} onClick={() => setTab('tudo')} />
        {GROUPS.map(g => { const all = goals.filter(x => x.group === g.id); return <AreaButton key={g.id} on={tab === g.id} name={g.name} value={average(all) / 100} text={`${all.filter(isDone).length} de ${all.length} metas`} onClick={() => setTab(tab === g.id ? 'tudo' : g.id)} />; })}
      </div>
      <Nearby goals={list} />
      <Collections />
      <Section title="Metas em aberto" text="Da mais perto de fechar para a mais longe.">
        {list.length ? <div className="cards">{list.map(g => <GoalCard key={g.id} g={g} />)}</div> : <p className="soft">Tudo concluído nesta área.</p>}
      </Section>
      {shut.length > 0 && <Section title={`Concluídas: ${shut.length}`} tools={<button className="link" aria-expanded={done} onClick={() => setDone(!done)}>{done ? 'Esconder' : 'Mostrar'}</button>}>{done && <div className="cards">{shut.map(g => <GoalCard key={g.id} g={g} />)}</div>}</Section>}
    </div></div>
  );
}

const Ring = ({ value }: { value: number }) => (
  <svg className="ring" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="18" /><circle cx="22" cy="22" r="18" pathLength={100} strokeDasharray={`${Math.min(1, value) * 100} 100`} /><text x="22" y="26.5" textAnchor="middle">{Math.floor(Math.min(1, value) * 100)}</text></svg>
);
const AreaButton = ({ on, name, value, text, onClick }: { on: boolean; name: string; value: number; text: string; onClick(): void }) => (
  <button className="area" aria-pressed={on} onClick={onClick}><Ring value={value} /><span><strong>{name}</strong><small>{text}</small></span></button>
);
function GoalCard({ g }: { g: Goal }) {
  const { pack, go, openMap } = useCodex();
  return (
    <article className={`card${isDone(g) ? ' done' : ''}`}>
      <button className="card-main" onClick={() => go('guia', g.id)}><Photo url={coverOf(pack, GOALS[g.id])} /><span><strong>{g.name}</strong><em className="num">{tally(g)}</em></span><Bar value={ratio(g)} label={g.name} /></button>
      <div className="card-foot"><button className="link" onClick={() => go('guia', g.id)}>Como fazer</button>{g.map && !isDone(g) && <button className="link" onClick={() => openMap({ cats: g.map })}>Ver no mapa</button>}</div>
    </article>
  );
}

/** Categorias que são lugar de passagem, não um item para marcar. */
const PLACES = new Set(['fence', 'shop', 'weapon', 'vehicle', 'hunting', 'arcade', 'race', 'clothing']);
/** O que falta perto de onde o jogo foi salvo. Marcar tira da fila e traz o próximo. */
function Nearby({ goals }: { goals: Goal[] }) {
  const { pack, player, progress, openMap } = useCodex();
  const [n, setN] = useState(4);
  const cats = useMemo(() => new Set(goals.flatMap(g => g.map ?? []).filter(c => !PLACES.has(c))), [goals]);
  const list = useMemo(() => {
    if (!pack || !player) return [];
    const far = (m: { x: number; y: number }) => Math.hypot(m.x - player.x, m.y - player.y);
    return pack.markers.filter(m => cats.has(m.category) && !progress.done[m.id]).sort((a, b) => far(a) - far(b)).slice(0, n);
  }, [pack, player, cats, progress.done, n]);
  if (!list.length) return null;
  return (
    <Section title="Perto de onde você parou" text="Fez? Marque aqui e o próximo aparece." tools={<button className="btn" onClick={() => openMap({ title: 'Perto de você', ids: list.map(m => m.id) })}><Icon id="pin" />Ver os {list.length} no mapa</button>}>
      <ul className="spots near">{list.map(m => <SpotCard key={m.id} m={m} title="Perto de você" away={Math.round((Math.hypot(m.x - player!.x, m.y - player!.y) * 2) / 10) * 10} />)}</ul>
      {n < 16 && <button className="btn more" onClick={() => setN(n + 4)}>Mostrar mais perto</button>}
    </Section>
  );
}

/** Quanto de cada coleção o save já tem. */
const SETS: [string, string, string][] = [['flamingos', 'Flamingos de cocaína', 'flamingo'], ['cartas', 'Cartas colecionáveis', 'card'], ['cestas', 'Cestas de basquete', 'hoop'], ['dobroes', 'Dobrões', 'doubloon'], ['relogios', 'Relógios de luxo', 'watch'], ['tesouros', 'Tesouros', 'treasure'], ['meteoritos', 'Meteoritos', 'meteorite'], ['grafites', 'Grafites Ahol', 'streetart'], ['varreduras', 'Fotos do WAiNK', 'waink'], ['murais', 'Murais 1010', 'mural'], ['tatuagens', 'Revistas de tatuagem', 'magazine'], ['maquiagem', 'Revistas de maquiagem', 'magazine'], ['cabelo-lucia', 'Revistas de cabelo da Lucia', 'magazine'], ['cabelo-jason', 'Revistas de cabelo do Jason', 'magazine']];
function Collections() {
  const { bySave, openMap, go } = useCodex();
  const list = SETS.filter(s => bySave.counts[s[0]]);
  if (!list.length) return null;
  return (
    <Section title="Suas coleções" text="Contadas no save. Nem todo ponto do mapa diz qual item é, então alguns você ainda marca à mão.">
      <ul className="sets">{list.map(([id, name, cat]) => { const [n, all] = bySave.counts[id]; const tip = id === 'tatuagens' ? 'tatuagens' : id === 'maquiagem' ? 'maquiagem' : id.startsWith('cabelo') ? 'cabelo' : null; return (
        <li key={id}><button className={n >= all ? 'done' : ''} onClick={() => (tip ? go('dicas', tip) : openMap({ cats: [cat] }))}><strong>{name}</strong><em className="num">{n >= all ? 'Completa' : `${n} de ${all}`}</em><Bar value={n / all} label={name} /></button></li>
      ); })}</ul>
    </Section>
  );
}

export function GoalPage({ goal: g }: { goal: Goal }) {
  const { go, openMap, state, manual, setManual } = useCodex();
  const byHand = !state?.current || !!manual[g.id] || g.done === null;
  return (
    <GuidePage page={{ id: g.id, title: g.name, ...GOALS[g.id] }} back={<button className="crumb" onClick={() => go('guia')}><Icon id="back" />Guia dos 100%</button>}
      extra={g.id === 'vehicles' ? <Vehicles /> : g.id === 'animals' ? <AnimalGuide /> : g.id === 'weapons' ? <p className="sect"><button className="btn main" onClick={() => go('armas')}>Ver todas as armas e onde comprar</button></p> : null}>
      <div className="tally">
        <div><b className="num">{tally(g)}</b>{g.done !== null && !isDone(g) && <span className="soft num">Faltam {amount(g, g.goal - g.done)}</span>}</div>
        <Bar value={ratio(g)} label={g.name} />
        {byHand && <label className="row"><span className="soft">Já fiz:</span><input className="field num" type="number" min={0} value={manual[g.id] ?? ''} placeholder="0" onChange={e => setManual(g.id, Math.max(0, Math.floor(+e.target.value || 0)))} /></label>}
      </div>
      {g.map && <button className="btn main" onClick={() => openMap({ cats: g.map })}><Icon id="pin" />Marcar no mapa</button>}
    </GuidePage>
  );
}

function Vehicles() {
  const data = useData<VehicleClass[]>('vehicles');
  const { checks, check, openMap, bySave } = useCodex();
  const [cls, setCls] = useState('Cupês');
  const [left, setLeft] = useState(false);
  const auto = (name: string) => bySave.vehicles.has(name);
  const done = (name: string) => auto(name) || !!checks[`veiculo:${name}`];
  const [query, setQuery] = useState('');
  const q = plain(query.trim());
  const list = useMemo(() => (data ?? []).filter(c => q || c.name === cls).flatMap(c => c.vehicles).filter(v => !q || plain(v.name).includes(q)), [data, cls, q]);
  if (!data) return null;
  const shown = list.filter(v => !left || !done(v.name));
  const every = data.flatMap(c => c.vehicles);
  return (
    <Section title="Quais são os veículos" text={`${every.length} já catalogados. ${bySave.vehicles.size ? `O seu save já registrou ${every.filter(v => auto(v.name)).length}, e eles vêm marcados` : `Marque os que você já dirigiu: ${every.filter(v => done(v.name)).length}`}.`}>
      <div className="toolbar"><input className="field" type="search" placeholder="Buscar veículo" aria-label="Buscar veículo" value={query} onChange={e => setQuery(e.target.value)} />
        {!q && <Chips label="Classe" value={cls} onChange={setCls} options={data.map(c => [c.name, c.name] as const)} />}<label className="row"><input type="checkbox" checked={left} onChange={e => setLeft(e.target.checked)} />Só os que faltam</label></div>
      <ul className="things">{shown.map(v => (
        <li className={`thing${done(v.name) ? ' done' : ''}`} key={v.name}><Photo url={wiki(v.image)} alt={v.name} />
          <label><input type="checkbox" checked={done(v.name)} disabled={auto(v.name)} title={auto(v.name) ? 'No seu save' : undefined} onChange={e => check(`veiculo:${v.name}`, e.target.checked)} />{v.name}</label>
          {v.at && <button className="link" onClick={() => openMap({ title: v.name, ids: v.at, ...(v.at!.length === 1 && { focus: v.at![0] }) })}>Ver no mapa ({v.at.length})</button>}</li>
      ))}</ul>
      {!shown.length && <p className="soft">{left ? 'Nada faltando aqui.' : 'Nenhum veículo com esse nome.'}</p>}
    </Section>
  );
}
