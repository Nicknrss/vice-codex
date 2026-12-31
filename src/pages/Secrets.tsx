import { useMemo, useState } from 'react';
import { KINDS, SECRETS, secretText, type Secret, type SecretKind } from '../content/secrets';
import { Cover, coverOf, proven, SpotList } from '../spots';
import { Tell } from '../Tell';
import { Bar, Chips, Icon, PageHead, Photo, plain, Section, useCodex } from '../ui';
import { GuidePage } from './GuidePage';
import { TOP } from './Home';

type Show = 'todos' | 'faltam' | 'feitos';
export function Secrets() {
  const { pack, go, checks, bySave, state } = useCodex();
  const [kind, setKind] = useState<'todos' | SecretKind>('todos');
  const [show, setShow] = useState<Show>('todos');
  const [query, setQuery] = useState('');
  const q = plain(query.trim());
  const auto = useMemo(() => new Set(SECRETS.filter(s => proven(s, bySave)).map(s => s.id)), [bySave]);
  const done = (s: Secret) => auto.has(s.id) || !!checks[`segredo:${s.id}`];
  const list = SECRETS.filter(s => (kind === 'todos' || s.kind === kind) && (show === 'todos' || done(s) === (show === 'feitos')) && (!q || plain(secretText(s)).includes(q)));
  const got = SECRETS.filter(done).length;
  return (
    <div className="page"><div className="wrap">
      <PageHead title="Segredos e eventos">{SECRETS.length} roteiros com requisitos e passo a passo, e todos os outros eventos e easter eggs já achados em Leonida, com o lugar de cada um.</PageHead>
      <h2 className="best-title">Os melhores easter eggs</h2>
      <div className="mosaic">{TOP.slice(0, 5).map(s => <button key={s.id} className="lead" onClick={() => go('segredos', s.id)}><Photo url={coverOf(pack, s, 640)} /><div><h3>{s.title}</h3><p>{s.intro}</p></div></button>)}</div>
      <ol className="best" start={6}>{TOP.slice(5).map((s, i) => <li key={s.id}><button className={done(s) ? 'done' : ''} onClick={() => go('segredos', s.id)}><b className="num">{i + 6}</b><Photo url={coverOf(pack, s, 200)} /><span><strong>{s.title}</strong><small>{KINDS[s.kind]}</small></span>{done(s) && <Icon id="check" />}</button></li>)}</ol>
      <div data-tour="secrets"><Section title="Todos os roteiros" text={state?.current ? 'O que o seu save prova já vem marcado. O resto você marca ao abrir.' : 'Ligue o save e o que já foi feito vem marcado.'} tools={<div className="tally"><div><b className="num">{got} de {SECRETS.length}</b><span className="soft">feitos</span></div><Bar value={got / SECRETS.length} label="Segredos feitos" /></div>}>
        <div className="toolbar"><input className="field" type="search" placeholder="Buscar segredo" aria-label="Buscar segredo" value={query} onChange={e => setQuery(e.target.value)} />
          <Chips<'todos' | SecretKind> label="Tipo" value={kind} onChange={setKind} options={[['todos', 'Todos'], ...(Object.entries(KINDS) as [SecretKind, string][])]} />
          <Chips<Show> label="Mostrar" value={show} onChange={setShow} options={[['todos', 'Tudo'], ['faltam', 'Faltam'], ['feitos', 'Feitos']]} /></div>
        <ul className="spots">{list.map(s => (
          <li key={s.id}><button className={`enter${done(s) ? ' done' : ''}`} onClick={() => go('segredos', s.id)}>
            <Cover page={s} /><span><strong>{s.title}</strong><small>{KINDS[s.kind]}{s.reward ? ', com recompensa' : ''}</small></span>
            {done(s) && <em><Icon id="check" />{auto.has(s.id) ? 'Feito no save' : 'Feito'}</em>}
          </button></li>
        ))}</ul>
        {!list.length && <p className="soft">Nenhum roteiro com esse filtro. Veja também a lista de eventos abaixo.</p>}
      </Section></div>
      <Tell title="Descobriu um segredo ou evento novo?" text="Conte onde foi e como apareceu. A gente confere no jogo e coloca aqui, com o seu nome de usuário no crédito." kind="segredo" />
      <SpotList page="Easter eggs" spots={{ title: 'Todos os easter eggs', text: 'Referências, quartos escondidos e pichações.', cats: ['easteregg'] }} />
      <SpotList page="Eventos" spots={{ title: 'Todos os eventos aleatórios', text: 'O evento é sorteado: se não acontecer, volte em outro horário.', cats: ['event'] }} />
    </div></div>
  );
}

export function SecretPage({ secret: s }: { secret: Secret }) {
  const { go, checks, check, bySave } = useCodex();
  const id = `segredo:${s.id}`;
  return (
    <GuidePage page={s} tell={<Tell title="Sabe algo a mais sobre este segredo?" text="Um passo que falta, outro jeito de fazer, um lugar melhor: relate e a gente confere." kind="segredo" about={{ nome: s.title }} wrong={`Segredo: ${s.title} (${s.id})`} />}
      back={<button className="crumb" onClick={() => go('segredos')}><Icon id="back" />Segredos e eventos</button>}>
      {proven(s, bySave) ? <p className="proof"><Icon id="check" />Feito no seu save</p>
        : <button className={`btn${checks[id] ? ' on' : ' main'}`} aria-pressed={!!checks[id]} onClick={() => check(id, !checks[id])}>{checks[id] ? <><Icon id="check" />Já fiz</> : 'Marcar como feito'}</button>}
    </GuidePage>
  );
}
