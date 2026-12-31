import { Tell } from '../Tell';
import { useState } from 'react';
import { CHEAT_KINDS, CHEATS, CLASSICS, type CheatKind } from '../content/cheats';
import { CODES, type Code } from '../content/codes';
import { Bar, Chips, Icon, PageHead, plain, Section, useCodex } from '../ui';

type Tab = 'cofres' | 'cheats' | 'classicos';
const TABS: [Tab, string][] = [['cofres', 'Cofres e portas'], ['cheats', 'Cheats do GTA VI'], ['classicos', 'Clássicos da série']];
export const isCodeTab = (id?: string): id is Tab => TABS.some(t => t[0] === id);
export function Codes({ tab = 'cofres' }: { tab?: Tab }) {
  const { go } = useCodex();
  return (
    <div className="page"><div className="wrap">
      <PageHead title="Códigos">O número de cada cofre e porta que já descobriram, os 61 cheats do GTA VI e os famosos dos jogos anteriores.</PageHead>
      <div className="areas-nav"><Chips<Tab> label="Parte" value={tab} onChange={t => go('codigos', t)} options={TABS} /></div>
      {tab === 'cofres' ? <Safes /> : tab === 'cheats' ? <Cheats /> : <Classics />}
      <Tell title="Descobriu um código novo?" text="Cofre, porta, garagem ou cheat: diga o número e o que ele abre." kind="codigo" wrong="Página Códigos" />
    </div></div>
  );
}

const KINDS = { cofre: 'Cofres', porta: 'Portas e garagens', missao: 'Em missões' } as const;
export function CodeRow({ c }: { c: Code }) {
  const { openMap, pack } = useCodex();
  const ids = c.ids?.filter(i => pack?.markers.some(m => m.id === i)).slice(0, 1) ?? [];
  return (
    <li className="code-row">
      <div className="code-nums num">{c.codes.map(n => <b key={n}>{n}</b>)}</div>
      <div><strong>{c.name}</strong><small>{[c.area, c.mission && `missão ${c.mission}`].filter(Boolean).join(', ')}</small>
        {(c.hint || c.codes.length > 1 || c.weak) && <p>{[c.hint, c.codes.length > 1 && 'O jogo sorteia: tente estes ou leia o número no lugar.', c.weak && 'Relato de uma fonte só.'].filter(Boolean).join(' ')}</p>}</div>
      {ids.length > 0 && <button className="btn small" onClick={() => openMap({ title: c.name, ids, focus: ids[0] })}><Icon id="pin" />Ver no mapa</button>}
    </li>
  );
}
function Safes() {
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<'todos' | Code['kind']>('todos');
  const q = plain(query.trim());
  const list = CODES.filter(c => (kind === 'todos' || c.kind === kind) && (!q || plain(`${c.name} ${c.area} ${c.mission ?? ''} ${c.codes.join(' ')}`).includes(q)));
  return (
    <section className="sect">
      <p className="note">Digite o zero da frente quando houver. Nas lojas e bancos, mire no gerente: a opção “Safe Code?” faz ele entregar o número.</p>
      <div className="toolbar" style={{ marginTop: 20 }}><input className="field" type="search" placeholder="Buscar lugar, bairro ou número" aria-label="Buscar código" value={query} onChange={e => setQuery(e.target.value)} />
        <Chips<'todos' | Code['kind']> label="Tipo" value={kind} onChange={setKind} options={[['todos', `Todos (${CODES.length})`], ...(Object.entries(KINDS) as [Code['kind'], string][])]} /></div>
      <ul className="code-list">{list.map(c => <CodeRow key={c.name + c.area + c.codes[0]} c={c} />)}</ul>
      {!list.length && <p className="soft">Nenhum código com essa busca.</p>}
    </section>
  );
}

const ARROW: Record<string, [string, number]> = { U: ['cima', 0], R: ['direita', 90], D: ['baixo', 180], L: ['esquerda', 270] };
const Keys = ({ keys }: { keys: string }) => (
  <span className="keys" role="img" aria-label={[...keys].map(k => ARROW[k][0]).join(', ')}>{[...keys].map((k, i) => <svg key={i} className={i % 4 === 0 && i ? 'gap' : ''} viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 11l6-6 6 6" transform={`rotate(${ARROW[k][1]} 12 12)`} /></svg>)}</span>
);
function Cheats() {
  const { state, checks, check } = useCodex();
  const [kind, setKind] = useState<'todos' | CheatKind>('todos');
  const [query, setQuery] = useState('');
  const q = plain(query.trim());
  const story = state?.current?.completion.story;
  const list = CHEATS.filter(c => (kind === 'todos' || c.kind === kind) && (!q || plain(`${c.name} ${c.original}`).includes(q)));
  const got = CHEATS.filter(c => checks[`cheat:${c.original}`]).length;
  return (
    <section className="sect">
      <div className="cheat-how">
        <div><h2>Como usar</h2><ol className="steps plain"><li>Termine a história{story != null && (story >= 100 ? ' (seu save já terminou)' : ` (seu save está em ${Math.floor(story)}%)`)} e cumpra a condição do cheat.</li><li>Andando pelo mapa, aperte <b>cima</b> para abrir o celular.</li><li>Segure <b>L1 + R1</b> (no Xbox, LB + RB) e digite as setas no direcional.</li></ol></div>
        <div className="note"><h3>Salve antes</h3><p>Usar qualquer cheat desliga as conquistas e o salvamento até você reiniciar a sessão. O dinheiro do cheat também não fica.</p></div>
      </div>
      <div className="toolbar"><input className="field" type="search" placeholder="Buscar cheat" aria-label="Buscar cheat" value={query} onChange={e => setQuery(e.target.value)} />
        <Chips<'todos' | CheatKind> label="Tipo" value={kind} onChange={setKind} options={[['todos', 'Todos'], ...CHEAT_KINDS]} /></div>
      <div className="tally"><div><b className="num">{got} de {CHEATS.length}</b><span className="soft">liberados por você</span></div><Bar value={got / CHEATS.length} label="Cheats liberados" /></div>
      <ul className="cheats">{list.map(c => {
        const id = `cheat:${c.original}`;
        return <li key={id} className={checks[id] ? 'done' : ''}><div><strong>{c.name}</strong><small>{c.unlock}{!c.sure && '. Sequência ainda com poucas confirmações'}</small></div><Keys keys={c.keys} /><label title="Já liberei"><input type="checkbox" aria-label={`Já liberei: ${c.name}`} checked={!!checks[id]} onChange={e => check(id, e.target.checked)} /></label></li>;
      })}</ul>
      {!list.length && <p className="soft">Nenhum cheat com esse nome.</p>}
      <p className="soft more">O jogo mostra os seus em Progress, Cheats. Fontes: GamesRadar, Lexip, VICE e Rare Thief.</p>
    </section>
  );
}
const Classics = () => (
  <><p className="note" style={{ marginTop: 30 }}>Estes são dos jogos anteriores, para matar a saudade. Não funcionam no GTA VI.</p>
    {CLASSICS.map(g => <Section key={g.game} title={g.game} text={g.how}><ul className="classic">{g.codes.map(([k, t]) => <li key={k}><b>{k}</b><span>{t}</span></li>)}</ul></Section>)}</>
);
