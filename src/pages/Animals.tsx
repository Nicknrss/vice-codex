/** Todos os animais: lendários, painéis do Bret e o compêndio inteiro. Aparece em Dicas e na meta dos 100%. */
import { useMemo, useState } from 'react';
import { wiki } from '../api';
import { DECKS, HUNT_STEPS, LEGENDS, type Legend } from '../content/hunting';
import { useData, type Animal, type AnimalClass } from '../data';
import { report } from '../report';
import { Bar, Chips, Icon, Photo, plain, Section, Sheet, useCodex } from '../ui';

/** O que o save ou a pessoa diz sobre uma espécie. */
export function useSpecies() {
  const { bySave, checks } = useCodex();
  return (id: string) => { const f = bySave.animals[id] ?? 0; return { auto: !!(f & 1), hunted: !!(f & 6), sold: !!(f & 4), done: !!(f & 1) || !!checks[`animal:${id}`] }; };
}

export function AnimalSheet({ a, close }: { a: Animal; close(): void }) {
  const { check, openMap, zoom } = useCodex();
  const st = useSpecies()(a.id);
  const legend = LEGENDS.find(l => l.id === a.id);
  const deck = DECKS.findIndex(d => d.animals.includes(a.id));
  const facts: [string, string | undefined][] = [['Onde', legend?.where ?? a.note ?? (a.habitat && `Costuma ficar em ${a.habitat}. Ninguém confirmou um lugar certo.`)], ['Arma certa', legend ? legend.how : a.weapon], ['Painel', deck >= 0 ? `Painel ${deck + 1} do Bret` : undefined], ['Vale', legend?.pay], ['Tipo', a.kind], ['No jogo', a.name]];
  return (
    <Sheet label={a.pt} onClose={close}>
      {a.image && <Photo url={wiki(a.image, 620)} alt={a.pt} onClick={() => zoom(wiki(a.image!, 1280))} />}
      <div className="sheet-body">
        <div><h2>{a.pt}</h2>{a.rank && <p className="soft">{a.rank === 'raro' ? 'Raro' : 'Lendário'}</p>}</div>
        <dl className="card-facts">{facts.filter(f => f[1]).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        <div className="row">
          {a.at && <button className="btn main" onClick={() => openMap({ title: a.pt, ids: a.at, ...(a.at!.length === 1 && { focus: a.at![0] }) })}><Icon id="pin" />{a.at.length > 1 ? `Ver os ${a.at.length} pontos no mapa` : 'Ver no mapa'}</button>}
          {(st.auto || st.hunted) && <span className="proof"><Icon id="check" />{st.sold ? 'Vendido ao Bret' : st.hunted ? 'Já pego no seu save' : 'No compêndio do seu save'}</span>}
          {st.auto || (st.hunted && a.rank === 'lendário') ? null : <button className={`btn${st.done ? ' on' : ''}`} aria-pressed={st.done} onClick={() => check(`animal:${a.id}`, !st.done)}>{st.done ? 'Registrado' : 'Já registrei'}</button>}
        </div>
        {st.hunted && !st.done && a.rank !== 'lendário' && <p className="note">Você já pegou este, mas ele não entrou no compêndio: olhe um com o binóculo.</p>}
        <button className="link" onClick={() => report('local', { onde: `${a.pt} (${a.name})` })}><Icon id="flag" /> {a.at ? 'Viu em outro lugar? Relate' : 'Sabe onde fica? Relate'}</button>
      </div>
    </Sheet>
  );
}

function LegendCard({ l, open }: { l: Legend; open(): void }) {
  const { openMap, checks, check } = useCodex();
  const st = useSpecies()(l.id);
  const key = `lendario:${l.id}`;
  const done = st.hunted || !!checks[key];
  return (
    <article className={`card${done ? ' done' : ''}`}>
      <button className="card-main" onClick={open}><Photo url={l.image ? wiki(l.image, 420) : null} /><span><strong>{l.name}</strong><em className="num">{done ? 'Caçado' : l.pay}</em></span></button>
      <div className="card-text"><p><b>{l.where}.</b> {l.how}</p></div>
      <div className="card-foot">{l.spots ? <button className="link" onClick={() => openMap({ title: l.name, ids: l.spots, focus: l.spots![0] })}>Ver no mapa</button> : <span />}{!st.hunted && <button className="link" aria-pressed={done} onClick={() => check(key, !done)}>{done ? 'Desmarcar' : 'Já cacei'}</button>}</div>
    </article>
  );
}

export function AnimalGuide({ full = true }: { full?: boolean }) {
  const data = useData<AnimalClass[]>('animals');
  const { bySave, openMap } = useCodex();
  const [cls, setCls] = useState('Tudo');
  const [left, setLeft] = useState(false);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<Animal | null>(null);
  const [n, setN] = useState(36);
  const status = useSpecies();
  const all = useMemo(() => (data ?? []).flatMap(c => c.animals), [data]);
  const by = useMemo(() => new Map(all.map(a => [a.id, a])), [all]);
  if (!data) return null;
  const q = plain(query.trim());
  const list = (cls === 'Tudo' ? all : cls === 'Raros' ? all.filter(a => a.rank === 'raro') : data.find(c => c.name === cls)?.animals ?? []).filter(a => (!q || plain(`${a.pt} ${a.name}`).includes(q)) && (!left || !status(a.id).done));
  const got = all.filter(a => status(a.id).done).length;
  const now = bySave.decks;
  return (
    <>
      {full && <>
        <Section title="Os lendários" text="Cada um existe uma vez só. O Bret compra, e só o Jason vende. Não são exigidos nos 100%, mas o primeiro rende a conquista Fair Game." tools={<button className="btn" onClick={() => openMap({ title: 'Animais lendários', ids: LEGENDS.flatMap(l => l.spots ?? []) })}><Icon id="pin" />Todos no mapa</button>}>
          <div className="cards">{LEGENDS.map(l => <LegendCard key={l.id} l={l} open={() => setOpen(by.get(l.id) ?? { id: l.id, name: l.name, pt: l.name, rank: 'lendário', image: l.image, at: l.spots })} />)}</div>
        </Section>
        <Section title="Como caçar sem estragar a pele"><ol className="steps plain">{HUNT_STEPS.map(s => <li key={s}>{s}</li>)}</ol></Section>
        <Section title="Os 15 painéis do Bret" text={now == null ? 'Estes, sim, contam para os 100%. Entregue tudo em bom estado, na ordem.' : `Estes, sim, contam para os 100%. Seu save entregou ${now} de 15.`}>
          <ol className="decks">{DECKS.map((d, i) => (
            <li key={d.at} className={now != null && i < now ? 'done' : now === i ? 'now' : ''}><b className="num">{i + 1}</b>
              <div>{d.animals.map(id => { const a = by.get(id); return a && <button key={id} className="beast" onClick={() => setOpen(a)}><Photo url={a.image ? wiki(a.image, 90) : null} /><span>{a.pt}{id === 'group_deer_whitetailed' && ' (macho e fêmea)'}</span></button>; })}{d.prize && <small>{d.prize}.</small>}</div>
              {now != null && i < now ? <em><Icon id="check" />Entregue</em> : <button className="link" onClick={() => openMap({ title: `Painel ${i + 1}`, ids: [d.at, ...d.animals.flatMap(id => by.get(id)?.at ?? [])] })}>Mapa</button>}
            </li>
          ))}</ol>
        </Section>
      </>}
      <Section title="Todos os animais" text="O compêndio inteiro. Para os 100%, bastam 100: caçar não basta, é preciso observar o bicho com o binóculo.">
        <div className="tally wide"><div><b className="num">{got} de {all.length}</b><span className="soft">{Object.keys(bySave.animals).length ? 'no seu save e nas suas marcações' : 'registrados por você'}</span></div><Bar value={got / all.length} label="Animais" /></div>
        <div className="toolbar">
          <input className="field" type="search" placeholder="Buscar em português ou inglês" aria-label="Buscar animal" value={query} onChange={e => { setQuery(e.target.value); setN(36); }} />
          <Chips label="Grupo" value={cls} onChange={c => { setCls(c); setN(36); }} options={['Tudo', 'Raros', ...data.map(c => c.name)].map(c => [c, c] as const)} />
          <label className="row"><input type="checkbox" checked={left} onChange={e => setLeft(e.target.checked)} />Só os que faltam</label>
        </div>
        <ul className="beasts">{list.slice(0, n).map(a => { const st = status(a.id); return <li key={a.id}><button className={`beast${st.done ? ' done' : ''}`} onClick={() => setOpen(a)}><Photo url={a.image ? wiki(a.image, 160) : null} /><span><strong>{a.pt}</strong><small>{[a.rank && (a.rank === 'raro' ? 'Raro' : 'Lendário'), a.at ? `${a.at.length} ${a.at.length > 1 ? 'pontos' : 'ponto'} no mapa` : a.habitat].filter(Boolean).join(', ')}</small></span>{st.done && <Icon id="check" />}</button></li>; })}</ul>
        {!list.length && <p className="soft">Nenhum animal com esse filtro.</p>}
        {list.length > n && <button className="btn more" onClick={() => setN(n + 72)}>Mostrar mais ({list.length - n})</button>}
      </Section>
      {open && <AnimalSheet a={open} close={() => setOpen(null)} />}
    </>
  );
}
