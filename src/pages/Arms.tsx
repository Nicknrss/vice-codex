import { RealLife } from '../RealLife';
import { Tell } from '../Tell';
import { report } from '../report';
import { useMemo, useState } from 'react';
import { wiki } from '../api';
import { PARTS, ROLES } from '../content/arsenal';
import { useData, type Arsenal, type Variant, type Weapon } from '../data';
import { delta, effect, fmt, GROUP, LABELS, usd, weaponId } from '../arms';
import { GunBench } from './GunBench';
import type { MapMarker } from '../shared/map';
import { MapCrop, textOf } from '../spots';
import { Bar, Chips, Icon, PageHead, Photo, photoOf, plain, Section, Sheet, useCodex } from '../ui';

const pic = (w: { image: string | null }) => (w.image ? wiki(w.image) : null);
export const Stats = ({ stats }: { stats: number[] }) => <div className="stats num">{stats.map((v, i) => <Cell key={LABELS[i]} label={LABELS[i]} v={v} />)}</div>;
const Cell = ({ label, v }: { label: string; v: number }) => <><span>{label}</span><Bar value={v / 10} label={label} /><b>{fmt(v)}</b></>;
const from = (v: Variant) => (v.store ? `${v.store}, ${v.area}, ${usd(v.price)}` : v.where ?? (v.at ? 'Achada no mapa' : ''));

type Tab = 'lendarias' | 'montar' | 'comprar' | 'diferencas';
const TABS: [Tab, string][] = [['lendarias', 'Lendárias'], ['montar', 'Montar a sua'], ['comprar', 'Todas as armas'], ['diferencas', 'O que muda']];
export const isArmTab = (id?: string): id is Tab => TABS.some(t => t[0] === id);
const Pip = ({ kind }: { kind: 'azul' | 'dourado' | 'branco' }) => <i className={`pip ${kind}`} aria-hidden="true" />;

export function Arms({ tab = 'lendarias' }: { tab?: Tab }) {
  const data = useData<Arsenal>('weapons');
  const { go } = useCodex();
  if (!data) return null;
  return (
    <div className="page"><div className="wrap">
      <PageHead page="armas" title="Armas">As lendárias e onde cada uma está, o que muda entre elas e as compradas, e um montador que diz em qual loja ir.</PageHead>
      <div className="areas-nav"><Chips<Tab> label="Parte" value={tab} onChange={t => go('armas', t)} options={TABS} /></div>
      {tab === 'lendarias' ? <Legends data={data} /> : tab === 'montar' ? <GunBench data={data} /> : tab === 'comprar' ? <Shelf data={data} /> : <Differences />}
    </div></div>
  );
}

interface Legend { v: Variant; w: Weapon; cls: string; spot?: MapMarker }
const SILENT = new Set(['Assassin Nipper .38', 'Kingfishers W-22', 'Black Eagle Import M306 TMR', 'La Polilla Negra VF-G1', 'Scrapper VF5C']);
function Legends({ data }: { data: Arsenal }) {
  const { pack, checks, check, progress, openMap, zoom, go, bySave } = useCodex();
  const [cls, setCls] = useState('todas');
  const [show, setShow] = useState<'todas' | 'faltam' | 'tenho' | 'silenciador'>('todas');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const all = useMemo<Legend[]>(() => data.classes.flatMap(c => c.weapons.flatMap(w => w.variants.map(v => ({ v, w, cls: c.id, spot: v.at && pack?.markers.find(m => m.id === v.at![0]) })))), [data, pack]);
  const have = (l: Legend) => bySave.weapons.has(l.v.name) || !!checks[`lendaria:${l.v.name}`] || !!l.v.at?.some(i => progress.done[i]);
  const q = plain(query.trim());
  const list = all.filter(l => (cls === 'todas' || l.cls === cls) && (!q || plain(`${l.v.name} ${l.w.name}`).includes(q)) && (show === 'todas' || (show === 'silenciador' ? SILENT.has(l.v.name) : have(l) === (show === 'tenho'))));
  const got = all.filter(have).length;
  const at = open ? list.findIndex(l => l.v.name === open) : -1;
  const l = list[at];
  return (
    <section className="sect">
      <div className="legend-head"><div><h2>{all.length} armas lendárias</h2><p className="soft">Toque numa para ver onde está, a foto do lugar e o que ela ganha da comum.</p></div>
        <div className="tally"><div><b className="num">{got} de {all.length}</b><span className="soft">no seu arsenal</span></div><Bar value={got / all.length} label="Lendárias" /></div></div>
      <div className="toolbar"><input className="field" type="search" placeholder="Buscar lendária" aria-label="Buscar lendária" value={query} onChange={e => setQuery(e.target.value)} />
        <Chips<'todas' | 'faltam' | 'tenho' | 'silenciador'> label="Mostrar" value={show} onChange={setShow} options={[['todas', 'Todas'], ['faltam', 'Faltam'], ['tenho', 'Tenho'], ['silenciador', 'Com silenciador']]} /></div>
      <div className="toolbar"><Chips label="Classe" value={cls} onChange={setCls} options={[['todas', 'Todas as classes'], ...data.classes.filter(c => c.weapons.some(w => w.variants.length)).map(c => [c.id, c.name] as const)]} /></div>
      <div className="legends">{list.map(x => (
        <button key={x.v.name} className={`legend${have(x) ? ' done' : ''}`} onClick={() => setOpen(x.v.name)}>
          <Photo url={photoOf(pack, x.spot) ?? pic(x.w)} contain={!x.spot?.photo} /><span><strong>{x.v.name}</strong><small>{have(x) ? 'No seu arsenal' : x.v.store ? `${x.v.store}, ${usd(x.v.price)}` : x.w.name}</small></span>{have(x) && <Icon id="check" />}
        </button>
      ))}</div>
      {!list.length && <p className="soft">Nenhuma lendária com esse filtro.</p>}
      {l && (
        <Sheet onClose={() => setOpen(null)} label={l.v.name}>
          <Photo url={photoOf(pack, l.spot) ?? wiki(l.w.image ?? '', 900)} contain={!l.spot?.photo} alt={l.v.name} onClick={() => zoom(photoOf(pack, l.spot) ?? wiki(l.w.image ?? '', 1200))} />
          <div className="sheet-body">
            <h2>{l.v.name}</h2>
            <p>{l.v.where ?? (l.spot && textOf(l.spot)) ?? (l.v.store ? `À venda na ${l.v.store}, em ${l.v.area}, por ${usd(l.v.price)}.` : 'Lugar ainda não confirmado.')}</p>
            {l.v.stats && <><h3>Contra a {l.w.name} comum</h3>
              <div className="versus num">{LABELS.map((n, i) => { const d = l.v.stats![i] - l.w.stats[i]; return <div key={n}><span>{n}</span><b>{fmt(l.v.stats![i])}</b><em className={d > 0.04 ? 'up' : d < -0.04 ? 'down' : ''}>{Math.abs(d) < 0.05 ? 'igual' : `${d > 0 ? '+' : '−'}${fmt(Math.abs(d))}`}</em></div>; })}</div></>}
            {SILENT.has(l.v.name) && <p className="note">Já vem com silenciador. É uma das cinco assim no jogo.</p>}
            {l.spot && !l.spot.photo && <MapCrop m={l.spot} />}
            <div className="row">
              {bySave.weapons.has(l.v.name) ? <span className="proof"><Icon id="check" />No arsenal do seu save</span> : <button className={`btn${have(l) ? ' on' : ' main'}`} aria-pressed={have(l)} onClick={() => check(`lendaria:${l.v.name}`, !have(l))}>{have(l) ? <><Icon id="check" />Tenho</> : 'Marcar que tenho'}</button>}
              {l.v.at && <button className="btn" onClick={() => openMap({ title: l.v.name, ids: l.v.at, focus: l.v.at![0] })}><Icon id="pin" />Marcar no mapa</button>}
              <button className="btn" onClick={() => go('armas', weaponId(l.w.name))}>Ver a {l.w.name}</button>
            </div>
            <button className="link" onClick={() => report('arma', { nome: l.v.name })}><Icon id="flag" /> Achou em outro lugar? Relate</button>
            <div className="row sheet-nav"><button className="link" disabled={at < 1} onClick={() => setOpen(list[at - 1].v.name)}>Anterior</button><span className="soft num">{at + 1} de {list.length}</span><button className="link" disabled={at === list.length - 1} onClick={() => setOpen(list[at + 1].v.name)}>Próxima</button></div>
          </div>
        </Sheet>
      )}
      <Tell title="Achou uma lendária que não está aqui?" text="Diga o nome, onde estava e mande uma foto. A gente confere e ela entra na lista e no mapa." kind="arma" wrong="Armas lendárias" />
    </section>
  );
}

const DIFF: [string, string, string, string][] = [
  ['Como reconhecer', 'Ícone azul', 'Ícone dourado e nome próprio', 'Ícone branco'],
  ['Como consegue', 'Na Ammu-Nation, com dinheiro', 'Num lugar certo do mapa, numa missão ou numa loja', 'No chão, depois de derrubar alguém'],
  ['Trocar peças', 'Sim, no balcão da Ammu-Nation', 'Não: vem pronta, com peças fixas', 'Não'],
  ['Trocar a pintura', 'Sim: cores, paletas, envelopamento e dourado', 'Não: a pintura é a dela', 'Não'],
  ['Se morrer ou for preso', 'Continua sua', 'Continua sua, e vale para o Jason e a Lucia', 'Perde'],
  ['Vale para', 'Montar do seu jeito e chegar às maiores notas', 'Ter notas melhores que a comum sem gastar com peças', 'Uma emergência: use e largue'],
];
function Differences() {
  const { go } = useCodex();
  return (
    <section className="sect">
      <h2>Comprada, lendária ou pega em combate</h2>
      <div className="scroll"><table className="tbl diff"><thead><tr><td /><th scope="col"><Pip kind="azul" />Comprada</th><th scope="col"><Pip kind="dourado" />Lendária</th><th scope="col"><Pip kind="branco" />Pega em combate</th></tr></thead>
        <tbody>{DIFF.map(([k, ...v]) => <tr key={k}><th scope="row">{k}</th>{v.map((x, i) => <td key={i}>{x}</td>)}</tr>)}</tbody></table></div>
      <div className="row" style={{ marginTop: 26 }}><button className="btn main" onClick={() => go('armas', 'montar')}>Montar uma comprada</button><button className="btn" onClick={() => go('armas', 'lendarias')}>Ver as lendárias</button></div>
      <Section title="O que cada peça faz" text="No balcão, abra MODIFY. Quase toda peça troca uma nota por outra: escolha uma função e siga nela.">
        <div className="facts">{PARTS.map(([n, t]) => <div className="fact" style={{ gridTemplateColumns: '1fr' }} key={n}><div><strong>{n}</strong><span>{t}</span></div></div>)}</div>
      </Section>
    </section>
  );
}

function Shelf({ data }: { data: Arsenal }) {
  const { go, openMap } = useCodex();
  const [cls, setCls] = useState('todas');
  const best = useMemo(() => ROLES.map(r => ({
    ...r, list: data.classes.filter(c => r.classes.includes(c.id)).flatMap(c => c.weapons).flatMap(w => [{ w, name: w.name, stats: w.stats, v: undefined as Variant | undefined }, ...w.variants.filter(v => v.stats).map(v => ({ w, name: v.name, stats: v.stats!, v }))])
      .sort((a, b) => r.pick(b.stats) - r.pick(a.stats)).filter((x, i, all) => all.findIndex(y => y.w === x.w) === i).slice(0, 5),
  })), [data]);
  const value = { precision: 1, damage: 0, fast: 2 } as Record<string, number>;
  return (
    <>
      <Section title="As melhores do jogo" text="Escolhidas pelas notas, contando as variantes únicas. Uma por modelo.">
        <div className="picks">{best.map(r => (
          <div key={r.id}><h3>{r.name}</h3><p>{r.text}</p><ol className="rank">{r.list.map(x => (
            <li key={x.name}><Photo url={pic(x.w)} contain /><button onClick={() => go('armas', weaponId(x.w.name))}><strong>{x.name}</strong><br /><small className="soft">{x.v ? from(x.v) : x.w.stores[0] ? `${x.w.stores[0].join(', ')}, ${usd(x.w.price)}` : 'Não vende em loja'}</small></button>
              <em className="num">{fmt(r.id in value ? x.stats[value[r.id]] : x.stats.reduce((a, b) => a + b, 0))}</em></li>
          ))}</ol></div>
        ))}</div>
      </Section>
      <Section title="Todas as armas">
        <div className="toolbar"><Chips label="Classe" value={cls} onChange={setCls} options={[['todas', 'Todas'], ...data.classes.map(c => [c.id, c.name] as const), ['melee', 'Brancas e arremesso']]} /></div>
        {cls === 'melee' ? (
          <><ul className="things">{data.melee.map(m => <li className="thing" key={m.image}><Photo url={wiki(m.image)} contain alt={m.name} />{m.name}</li>)}</ul>
            <h3 style={{ marginTop: 32 }}>Variantes únicas</h3>
            <ul className="lines">{data.meleeVariants.map(v => <li key={v.name}><button className="line" disabled={!v.at} onClick={() => openMap({ title: v.name, ids: v.at, focus: v.at?.[0] })}><strong>{v.name}</strong><em>{v.at ? 'Ver no mapa' : v.where}</em></button></li>)}</ul></>
        ) : (
          <div className="arms">{data.classes.filter(c => cls === 'todas' || c.id === cls).flatMap(c => c.weapons).map(w => (
            <button className="arm" key={w.name} onClick={() => go('armas', weaponId(w.name))}><Photo url={pic(w)} contain /><strong>{w.name}</strong><span className="soft num">{usd(w.price)}{w.variants.length > 0 && `, ${w.variants.length} ${w.variants.length > 1 ? 'variantes' : 'variante'}`}</span><Stats stats={w.stats} /></button>
          ))}</div>
        )}
      </Section>
      <Tell title="Falta uma arma ou loja?" text="Conte onde vende e por quanto." kind="arma" wrong="Página Armas" />
    </>
  );
}

/** A melhor peça de cada encaixe para uma nota. Só entra peça que melhora a conta. */
function build(w: Weapon, weights: number[]) {
  const score = (p: Weapon['parts'][number]) => delta(p[3]).reduce((n, d, i) => n + d * weights[i], 0);
  const picks = [...new Set(w.parts.map(p => p[0]))].filter(g => g !== 'Lights').map(g => w.parts.filter(p => p[0] === g).sort((a, b) => score(b) - score(a) || (a[2] ?? 0) - (b[2] ?? 0))[0]).filter(p => score(p) > 0.001);
  return { picks, stats: w.stats.map((v, i) => Math.min(10, picks.reduce((n, p) => n + delta(p[3])[i], v))), cost: picks.reduce((n, p) => n + (p[2] ?? 0), 0) };
}
const BUILDS: [string, number[]][] = [['Precisão máxima', [0, 1, 0.01, 0.1]], ['Manejo máximo', [0, 0.1, 1, 0.01]], ['Alcance máximo', [0, 0.3, 0.01, 1]]];

export function ArmPage({ id }: { id: string }) {
  const data = useData<Arsenal>('weapons');
  const { go, openMap } = useCodex();
  const cls = data?.classes.find(c => c.weapons.some(w => weaponId(w.name) === id));
  const w = cls?.weapons.find(x => weaponId(x.name) === id);
  if (!data) return null;
  if (!w) return <div className="page"><div className="wrap"><PageHead title="Arma não encontrada" /><button className="btn" onClick={() => go('armas')}>Ver todas as armas</button></div></div>;
  return (
    <div className="page"><div className="wrap">
      <button className="crumb" onClick={() => go('armas')}><Icon id="back" />Armas</button>
      <div className="guide-top">
        <div><h1>{w.name}</h1><p className="intro">{cls!.name}. Tiro {w.fire}, calibre {w.caliber}{w.mag ? `, ${w.mag} ${w.mag > 1 ? 'tiros' : 'tiro'}` : ''}. {w.price ? `Custa ${usd(w.price)}.` : 'Não vende em loja.'}</p><Stats stats={w.stats} /></div>
        <Photo url={w.image && wiki(w.image, 960)} contain alt={w.name} />
      </div>
      <div className="origin"><RealLife kind="guns" name={w.name} /></div>
      <Section title="Como conseguir">
        {w.stores.length ? <ul className="lines">{w.stores.map(([s, a]) => <li key={s + a} className="line" style={{ display: 'grid', gridTemplateColumns: '1fr auto', padding: '13px 6px' }}><strong>{s}</strong><em>{a}</em></li>)}</ul> : <p className="soft">Pegue de inimigos, em operações de gangue ou no porta-malas da polícia. As variantes abaixo têm lugar certo.</p>}
      </Section>
      {w.parts.length > 0 && <Section title="Melhores montagens" text="Calculadas com as peças da tabela abaixo.">
        <div className="arms">{BUILDS.map(([name, weights]) => { const b = build(w, weights); return b.picks.length > 0 && <div className="arm" key={name}><h3>{name}</h3><Stats stats={b.stats} /><ul>{b.picks.map(p => <li key={p[0]}><span className="soft">{GROUP[p[0]]}: </span>{p[1]}</li>)}</ul><b className="num">Total: $ {b.cost.toLocaleString('pt-BR')}</b></div>; })}</div>
        <table className="tbl num" style={{ marginTop: 34 }}><thead><tr><th>Encaixe</th><th>Peça</th><th>Efeito</th><th className="r">Preço</th></tr></thead><tbody>{w.parts.map((p, i) => <tr key={i}><td>{GROUP[p[0]] ?? p[0]}</td><td>{p[1]}</td><td>{effect(p[3]) || 'Só muda a mira ou o visual'}</td><td className="r">{p[2] ? `$ ${p[2].toLocaleString('pt-BR')}` : 'grátis'}</td></tr>)}</tbody></table>
      </Section>}
      {w.variants.length > 0 && <Section title="Variantes únicas" text="Mesma arma, com notas e visual próprios.">
        <table className="tbl num"><thead><tr><th>Nome</th>{LABELS.map(l => <th key={l} className="r">{l}</th>)}<th>Onde</th></tr></thead><tbody>{w.variants.map(v => <tr key={v.name}><td><strong>{v.name}</strong></td>{LABELS.map((l, i) => <td key={l} className="r">{v.stats ? fmt(v.stats[i]) : '—'}</td>)}<td>{v.at ? <button className="link" onClick={() => openMap({ title: v.name, ids: v.at, focus: v.at![0] })}>{v.store ? from(v) : 'Marcar no mapa'}</button> : from(v)}</td></tr>)}</tbody></table>
      </Section>}
      <Tell title="Sabe algo a mais sobre esta arma?" text="Uma loja nova, um preço, uma peça ou o lugar de uma variante." kind="arma" about={{ nome: w.name }} wrong={`Arma: ${w.name}`} />
    </div></div>
  );
}
