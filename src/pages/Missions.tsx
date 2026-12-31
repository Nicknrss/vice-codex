import { useMemo, useState } from 'react';
import { wiki } from '../api';
import { codesOf } from '../content/codes';
import { BEST, CHAPTERS, NOTES } from '../content/missions';
import { SECRETS, secretText, type Secret } from '../content/secrets';
import { useData, type Chapter, type MapLinks } from '../data';
import { report } from '../report';
import { coverOf, proven } from '../spots';
import { Tell } from '../Tell';
import { Bar, Icon, PageHead, Photo, plain, Section, Sheet, useCodex } from '../ui';
import { missionImage } from './Home';
import { Spoiler } from './Tips';

type Mission = Chapter['missions'][number];
/** Feita no save, ou marcada pela pessoa. */
export function useMissionDone() {
  const { checks, bySave } = useCodex();
  return (name: string) => bySave.missions.has(name) || !!checks[`missao:${name}`];
}
export function Missions({ id }: { id?: string }) {
  const data = useData<Chapter[]>('missions');
  const { checks, check, bySave, state, go, pack } = useCodex();
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [query, setQuery] = useState('');
  const done = useMissionDone();
  const all = useMemo(() => (data ?? []).flatMap(c => c.missions), [data]);
  if (!data) return null;
  const place = new Map(data.flatMap(c => c.missions.length > 1 ? c.missions.map((m, i) => [m.name, `${i + 1}ª do capítulo`] as const) : []));
  const n = all.filter(m => done(m.name)).length;
  const now = data.find(c => c.missions.some(m => !done(m.name)));
  const over = (state?.current?.completion.story ?? 0) >= 100;
  const next = over ? undefined : now?.missions.find(m => !done(m.name));
  const q = plain(query.trim());
  const text = (m: Mission) => [m.giver, NOTES[m.name]].filter(Boolean).join('. ') || m.where;
  const show = (name: string) => go('missoes', name);
  const row = (m: Mission) => {
    const auto = bySave.missions.has(m.name);
    return (
      <div key={m.name} className={`mission${done(m.name) ? ' done' : ''}`}>
        <button onClick={() => show(m.name)}><Photo url={m.image ? wiki(m.image, 200) : null} /><span><strong>{m.name}</strong><small>{[[place.get(m.name), m.side && 'opcional'].filter(Boolean).join(', '), text(m)].filter(Boolean).join('. ')}</small></span></button>
        <input type="checkbox" title={auto ? 'Feita no seu save' : 'Já fiz'} aria-label={auto ? `${m.name}: feita no seu save` : `Marcar ${m.name}`} checked={done(m.name)} disabled={auto} onChange={e => check(`missao:${m.name}`, e.target.checked)} />
      </div>
    );
  };
  const secrets = SECRETS.filter(s => s.kind === 'line');
  const secret = (s: Secret) => {
    const auto = proven(s, bySave), id = `segredo:${s.id}`, ok = auto || !!checks[id];
    return (
      <div key={s.id} className={`mission${ok ? ' done' : ''}`}>
        <button onClick={() => go('segredos', s.id)}><Photo url={coverOf(pack, s, 200)} /><span><strong>{s.title}</strong><small>{s.needs?.find(n => n[0] === 'Onde')?.[1] ?? s.intro.split(/(?<=[.?!”])\s/)[0]}</small></span></button>
        <input type="checkbox" title={auto ? 'Feita no seu save' : 'Já fiz'} aria-label={auto ? `${s.title}: feita no seu save` : `Marcar ${s.title}`} checked={ok} disabled={auto} onChange={e => check(id, e.target.checked)} />
      </div>
    );
  };
  const hidden = q ? secrets.filter(s => plain(secretText(s)).includes(q)) : [];
  const fresh = BEST.filter(([name]) => !done(name));
  const found = q ? all.filter(m => plain(`${m.name} ${m.giver} ${m.where}`).includes(q)) : [];
  const chosen = id ? all.find(m => m.name === id) : undefined;
  return (
    <div className="page"><div className="wrap">
      <PageHead title="Missões">Toque em uma missão para ver onde começa, o passo a passo e o que ela libera. Estão na ordem da história; algumas abrem juntas, e aí você escolhe por qual começar. O que acontece em cada uma fica atrás de um aviso.{state?.current && ' As que o seu save já tem aparecem concluídas sozinhas.'}</PageHead>
      <div className="tally wide"><div><b className="num">{n} de {all.length}</b><span className="soft">missões concluídas</span></div><Bar value={n / all.length} label="Missões" /></div>
      {next && (
        <div className="upnext"><Photo url={next.image ? wiki(next.image, 760) : null} />
          <div><h2>{n ? `A seguir: ${next.name}` : `Comece por ${next.name}`}</h2><p>{CHAPTERS[now!.name] ?? now!.name}. {next.where}.</p><div className="row"><button className="btn main" onClick={() => show(next.name)}>Ver o passo a passo</button><button className="btn" onClick={() => check(`missao:${next.name}`, !checks[`missao:${next.name}`])}><Icon id="check" />Já fiz esta</button></div></div></div>
      )}
      <p className="note" hidden={over}>O jogo não deixa repetir missões. Guarde um save manual no começo de cada capítulo.</p>
      <div className="toolbar" style={{ margin: '24px 0 0' }}><input className="field" type="search" placeholder="Buscar missão, quem dá, lugar ou segredo" aria-label="Buscar missão" value={query} onChange={e => setQuery(e.target.value)} /></div>
      {q ? <Section title={found.length + hidden.length ? `Encontradas: ${found.length + hidden.length}` : 'Nenhuma missão com essa busca'}><div className="missions">{found.map(row)}{hidden.map(secret)}</div></Section> : data.map(c => {
        const left = c.missions.filter(m => !done(m.name));
        const past = c.missions.filter(m => done(m.name));
        const full = open[c.name] ?? over;
        return (
          <Section key={c.name} title={CHAPTERS[c.name] ?? c.name} text={left.length ? `Feitas: ${past.length} de ${c.missions.length}.` : `Capítulo concluído: ${c.missions.length} ${c.missions.length > 1 ? 'missões' : 'missão'}.`} tools={past.length > 0 && <button className="link" aria-expanded={full} onClick={() => setOpen({ ...open, [c.name]: !full })}>{full ? 'Esconder as feitas' : `Mostrar as feitas (${past.length})`}</button>}>
            {(left.length > 0 || full) && <div className="missions">{left.map(row)}{full && past.map(row)}</div>}
          </Section>
        );
      })}
      {!q && <Section title="Missões secretas" text="Fora da lista do jogo. O save prova algumas; as outras você marca."><div className="missions">{secrets.map(secret)}</div></Section>}
      {!q && fresh.length > 0 && <Section title="As melhores que você ainda não fez" text="As que mais se repetem nas listas de Beebom, Ofzen e FandomWire.">
        <div className="mosaic">{fresh.slice(0, 5).map(([name, t]) => <button key={name} className="lead" onClick={() => show(name)}><Photo url={missionImage(data, name, 760)} /><div><h3>{name}</h3><p>{t}</p></div></button>)}</div>
      </Section>}
      <Tell title="Fez uma missão que não está aqui?" text="Conte como ela apareceu, em que capítulo e com quem você jogava. A gente pesquisa e coloca na próxima versão." kind="missao" wrong="Página Missões" />
      {chosen && <MissionSheet key={chosen.name} m={chosen} chapter={data.find(c => c.missions.includes(chosen))!} list={all} />}
    </div></div>
  );
}

function MissionSheet({ m, chapter, list }: { m: Mission; chapter: Chapter; list: Mission[] }) {
  const { go, zoom, check, bySave, openMap } = useCodex();
  const start = useData<MapLinks>('links')?.start[m.name];
  const done = useMissionDone();
  const auto = bySave.missions.has(m.name);
  const at = list.indexOf(m);
  const [prev, next] = [list[at - 1], list[at + 1]];
  const codes = codesOf(m.name);
  // com os nomes das próximas missões também se estraga a surpresa: só quem já fez vê a lista inteira
  const links = (names?: string[]) => names?.map(n => <button key={n} className={`chip${done(n) ? ' ok' : ''}`} onClick={() => go('missoes', n)}>{done(n) && <Icon id="check" />}{n}</button>);
  return (
    <Sheet label={m.name} onClose={() => go('missoes')}>
      {m.image && <Photo url={wiki(m.image, 620)} alt={m.name} onClick={() => zoom(wiki(m.image!, 1280))} />}
      <div className="sheet-body mission-sheet">
        <div><h2>{m.name}</h2><p className="soft">{CHAPTERS[chapter.name] ?? chapter.name}</p></div>
        <dl className="card-facts"><div><dt>Começa em</dt><dd>{m.where}</dd></div>{m.giver && <div><dt>Quem dá</dt><dd>{m.giver}</dd></div>}{NOTES[m.name] && <div><dt>Vale saber</dt><dd>{NOTES[m.name]}</dd></div>}{codes.map(c => <div key={c.name}><dt>Código</dt><dd><b className="num code-in">{c.codes[0]}</b> {c.name}</dd></div>)}</dl>
        {m.after && <div><h3>Vem depois de</h3><div className="chips">{links(m.after)}</div></div>}
        <Steps m={m} />
        {m.tip && <p className="note">{m.tip}</p>}
        <Spoiler over={done(m.name)}>{m.story}</Spoiler>
        {m.opens && <div><h3>Libera</h3><div className="chips">{links(m.opens)}</div></div>}
        <div className="row">{auto ? <span className="proof"><Icon id="check" />Feita no seu save</span> : <button className={`btn${done(m.name) ? ' on' : ' main'}`} aria-pressed={done(m.name)} onClick={() => check(`missao:${m.name}`, !done(m.name))}><Icon id="check" />{done(m.name) ? 'Feita' : 'Já fiz esta'}</button>}
          {start && <button className="btn" onClick={() => openMap({ title: m.name, ids: [start], focus: start })}><Icon id="pin" />Ver onde começa</button>}
          <button className="btn" onClick={() => report('erro', { onde: `Missão ${m.name}` })}>Relatar algo desta missão</button></div>
        <div className="row sheet-nav">{prev ? <button className="link" onClick={() => go('missoes', prev.name)}>Anterior: {prev.name}</button> : <span />}{next && <button className="link" onClick={() => go('missoes', next.name)}>Próxima: {next.name}</button>}</div>
      </div>
    </Sheet>
  );
}
/** Os passos contam um pouco do que acontece: quem não fez abre se quiser. */
function Steps({ m }: { m: Mission }) {
  const done = useMissionDone()(m.name);
  const [open, setOpen] = useState(done);
  return <div><h3>Passo a passo</h3>{open ? <ol className="steps plain">{m.steps.map(s => <li key={s}>{s}</li>)}</ol> : <p className="soft">São {m.steps.length} {m.steps.length > 1 ? 'passos' : 'passo'}, sem contar o final. <button className="link" onClick={() => setOpen(true)}>Ver os passos</button></p>}</div>;
}
