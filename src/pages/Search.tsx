import { useMemo, useState } from 'react';
import { wiki } from '../api';
import { weaponId } from '../arms';
import { CHEATS } from '../content/cheats';
import { CODES } from '../content/codes';
import { GOALS } from '../content/goals';
import { FENCES, STORES, TOOLS, WAYS } from '../content/money';
import { PEOPLE } from '../content/people';
import { SECRETS, secretText } from '../content/secrets';
import { MAGS, SALONS, TATTOOS } from '../content/style';
import { useData, type Animal, type AnimalClass, type Arsenal, type Chapter, type VehicleClass } from '../data';
import { tally } from '../guide';
import { coverOf, nameOf, SpotCard } from '../spots';
import { Chips, PageHead, Photo, photoOf, plain, Section, useCodex, type PageId } from '../ui';
import { AnimalSheet } from './Animals';
import { awardImage } from './Awards';

interface Hit { kind: string; name: string; note: string; text: string; image?: string | null; open(): void }
const START: [string, PageId, string?][] = [['Como ganhar dinheiro', 'dicas', 'dinheiro'], ['Abridor de fechaduras', 'dicas', 'itens'], ['Animais lendários', 'dicas', 'animais'], ['Tatuagens exclusivas', 'dicas', 'tatuagens'], ['Caranguejo gigante', 'segredos', 'caranguejo'], ['Bloco do Super Mario', 'segredos', 'mario'], ['Murais do 1010', 'segredos', 'murais-1010'], ['Códigos de cofre', 'codigos', 'cofres'], ['Cheats', 'codigos', 'cheats']];

/** Tudo que o Codex tem e dá para achar pelo nome. */
export function useIndex(openAnimal: (a: Animal) => void) {
  const { goals, awards, pack, go } = useCodex();
  const arsenal = useData<Arsenal>('weapons');
  const chapters = useData<Chapter[]>('missions');
  const animals = useData<AnimalClass[]>('animals');
  const vehicles = useData<VehicleClass[]>('vehicles');
  return useMemo<Hit[]>(() => {
    const at = (id?: string) => photoOf(pack, pack?.markers.find(m => m.id === id));
    const pic = (f?: string) => (f ? wiki(f, 200) : null);
    const tip = (t: string) => () => go('dicas', t);
    return [
      ...(chapters ?? []).flatMap(c => c.missions).map(m => ({ kind: 'Missões', name: m.name, note: m.giver, text: m.where, image: pic(m.image), open: () => go('missoes', m.name) })),
      ...goals.map(g => ({ kind: 'Metas', name: g.name, note: tally(g), text: GOALS[g.id].intro, image: coverOf(pack, GOALS[g.id], 200), open: () => go('guia', g.id) })),
      ...SECRETS.map(s => ({ kind: s.kind === 'line' ? 'Missões secretas' : 'Segredos', name: s.title, note: s.reward ?? '', text: secretText(s), image: coverOf(pack, s, 200), open: () => go('segredos', s.id) })),
      ...PEOPLE.map(p => ({ kind: 'Personagens', name: p.name, note: p.where ?? '', text: p.give ?? '', image: pic(p.image), open: tip('personagens') })),
      ...(animals ?? []).flatMap(c => c.animals).map(a => ({ kind: 'Animais', name: a.pt, note: a.rank ? (a.rank === 'raro' ? 'Raro' : 'Lendário') : a.name, text: `${a.name} ${a.rank ?? ''} animal`, image: pic(a.image), open: () => openAnimal(a) })),
      ...WAYS.map(w => ({ kind: 'Dicas', name: w.title, note: w.pay, text: `${w.text} dinheiro`, image: w.image ? pic(w.image) : at(w.photo), open: tip('dinheiro') })),
      ...FENCES.map(f => ({ kind: 'Dicas', name: f.name, note: `Compra ${f.buys.join(', ')}`, text: `${f.where} vender receptador`, image: f.image ? pic(f.image) : at(f.at), open: tip('dinheiro') })),
      ...TOOLS.map(t => ({ kind: 'Dicas', name: t.name, note: t.where, text: `${t.original} ${t.use} item equipamento ferramenta`, image: pic(t.image), open: tip('itens') })),
      ...STORES.map(s => ({ kind: 'Dicas', name: s.name, note: 'Tipo de loja', text: `${s.text} loja`, image: at(pack?.markers.find(m => m.photo && s.types.includes(m.type ?? ''))?.id), open: tip('lojas') })),
      ...TATTOOS.map(s => ({ kind: 'Estilo', name: s.name, note: `Tatuagem, ${s.area}`, text: `${s.look} ${s.picks.map(p => p[0]).join(' ')} estúdio`, image: s.image ? pic(s.image) : at(s.at), open: tip('tatuagens') })),
      ...SALONS.map(s => ({ kind: 'Estilo', name: s.name, note: `${s.kind}, ${s.area}`, text: `cabelo corte ${s.makeup ? 'maquiagem' : ''} ${s.nails ? `unhas ${s.nails.join(' ')}` : ''}`, image: s.image ? pic(s.image) : at(s.at), open: tip('cabelo') })),
      ...MAGS.map(m => ({ kind: 'Estilo', name: m.name, note: 'Revista', text: `${m.where} ${m.kind.replace('-', ' ')}`, image: pic(m.image), open: tip(m.kind === 'tatuagem' ? 'tatuagens' : m.kind === 'maquiagem' ? 'maquiagem' : 'cabelo') })),
      ...(arsenal?.classes ?? []).flatMap(c => c.weapons).map(w => ({ kind: 'Armas', name: w.name, note: 'Arma', text: w.variants.map(v => v.name).join(' '), image: null, open: () => go('armas', weaponId(w.name)) })),
      ...(vehicles ?? []).flatMap(c => c.vehicles.map(v => ({ kind: 'Veículos', name: v.name, note: c.name, text: 'carro veículo', image: pic(v.image), open: () => go('carros', v.name) }))),
      ...CODES.map(c => ({ kind: 'Códigos', name: c.name, note: c.codes.join(', '), text: `${c.area} cofre código`, image: null, open: () => go('codigos', 'cofres') })),
      ...CHEATS.map(c => ({ kind: 'Códigos', name: c.name, note: 'Cheat', text: `${c.original} cheat`, image: null, open: () => go('codigos', 'cheats') })),
      ...awards.filter(a => a.have || !a.hidden).map(a => ({ kind: 'Conquistas', name: a.title, note: a.text, text: '', image: awardImage(a), open: () => go('conquistas', a.id) })),
    ];
  }, [goals, awards, pack, arsenal, chapters, animals, vehicles, go, openAnimal]);
}

export function Search() {
  const { pack, go } = useCodex();
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState('Tudo');
  const [beast, setBeast] = useState<Animal | null>(null);
  const words = plain(query.trim()).split(/\s+/).filter(Boolean);
  const ready = words.join('').length > 1;
  const all = useIndex(setBeast);
  const keyed = useMemo(() => all.map(h => ({ h, name: plain(h.name), full: plain(`${h.name} ${h.note} ${h.text}`) })), [all]);
  const cats = useMemo(() => new Map(pack?.categories.map(c => [c.id, c.name as string])), [pack]);
  const spots = useMemo(() => (pack?.markers ?? []).map(m => ({ m, full: plain(`${nameOf(m)} ${cats.get(m.category)} ${m.type ?? ''}`) })), [pack, cats]);
  const every = (s: string) => ready && words.every(w => s.includes(w));
  // quem tem a palavra no nome vem antes de quem só fala dela; entre eles, a missão vem primeiro
  const job = (h: Hit) => Number(h.kind.startsWith('Missões'));
  const hits = keyed.filter(k => every(k.full)).sort((a, b) => Number(every(b.name)) - Number(every(a.name)) || job(b.h) - job(a.h) || Number(b.name.startsWith(words[0])) - Number(a.name.startsWith(words[0]))).map(k => k.h);
  const places = spots.filter(s => every(s.full)).map(s => s.m);
  const kinds = [...new Set(hits.map(h => h.kind))];
  const pick = kinds.includes(kind) ? kind : 'Tudo';
  const list = pick === 'Tudo' ? hits : hits.filter(h => h.kind === pick);
  return (
    <div className="page"><div className="wrap">
      <PageHead title="Busca">Missão, personagem, animal, loja, arma, carro, código ou lugar. Vale o nome em português ou no original.</PageHead>
      <input className="field search-box" type="search" autoFocus placeholder="O que você procura?" aria-label="Buscar em tudo" value={query} onChange={e => setQuery(e.target.value)} />
      {!ready ? (
        <Section title="Os mais procurados"><div className="chips">{START.map(([t, p, i]) => <button key={t} className="chip" onClick={() => go(p, i)}>{t}</button>)}</div></Section>
      ) : !hits.length && !places.length && <p className="soft" role="status" style={{ marginTop: 16 }}>Nada encontrado para “{query}”. Tente uma palavra só.</p>}
      {ready && hits.length > 0 && <Section title={hits.length > 1 ? `${hits.length} resultados` : 'Um resultado'} tools={kinds.length > 1 ? <Chips label="Tipo" value={pick} onChange={setKind} options={['Tudo', ...kinds].map(k => [k, k] as const)} /> : undefined}>
        <ul className="hits">{list.slice(0, 48).map((h, i) => <li key={h.kind + h.name + i}><button onClick={h.open}><Photo url={h.image} /><span><strong>{h.name}</strong><small>{h.note}</small></span><em>{h.kind}</em></button></li>)}</ul>
        {list.length > 48 && <p className="soft">Mostrando 48. Escreva mais para filtrar.</p>}
      </Section>}
      {places.length > 0 && <Section title="No mapa" text={places.length > 24 ? `Os 24 primeiros de ${places.length}. Escreva mais para filtrar.` : undefined}><ul className="spots">{places.slice(0, 24).map(m => <SpotCard key={m.id} m={m} />)}</ul></Section>}
      {beast && <AnimalSheet a={beast} close={() => setBeast(null)} />}
    </div></div>
  );
}
