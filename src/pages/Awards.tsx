import { Tell } from '../Tell';
import { useState } from 'react';
import { AWARD_GUIDES } from '../content/awards';
import { amount } from '../guide';
import { GuidePage } from './GuidePage';
import { latest, type Award } from '../awards';
import { ACHIEVEMENTS_TOTAL_G } from '../shared/achievements';
import { LOCALE } from '../strings';
import { Bar, Chips, fullDate, Icon, PageHead, Photo, plain, useCodex } from '../ui';

/** A imagem oficial, como a gta.wiki a publica. */
export const awardImage = (a: Award) => `https://gta.wiki/images/Trophies-GTAVI-${encodeURIComponent(a.image)}.png`;
export function AwardRow({ a, hide, show }: { a: Award; hide?: boolean; show?(): void }) {
  const { state, check, go } = useCodex();
  return (
    <li className={`award${a.have ? '' : ' locked'}`}>
      <button className="award-open" disabled={hide} onClick={() => go('conquistas', a.id)}>
        <span className={hide ? 'veil' : undefined}><Photo url={awardImage(a)} />{hide && <Icon id="lock" />}</span>
        <span><strong>{hide ? 'Conquista secreta' : a.title}</strong><small>{hide ? 'Pode contar parte da história.' : a.text}{a.at && ` ${fullDate(Date.parse(a.at))}.`}</small>{!hide && <b className="how-to">{a.have ? 'Ver detalhes' : 'Como pegar'}</b>}</span>
      </button>
      <div>{a.gamerscore > 0 && <em className="num">{a.gamerscore} G</em>}{hide && <button className="link" onClick={show}>Mostrar</button>}
        {!state?.current && !hide && <label className="row"><input type="checkbox" checked={a.have} onChange={e => check(`award:${a.id}`, e.target.checked)} />Tenho</label>}</div>
    </li>
  );
}

export function Awards() {
  const { awards } = useCodex();
  const [filter, setFilter] = useState<'all' | 'have' | 'left'>('all');
  const [query, setQuery] = useState('');
  const [shown, setShown] = useState<Set<string>>(new Set());
  const have = latest(awards);
  const g = have.reduce((n, a) => n + a.gamerscore, 0);
  const secret = (a: Award) => a.hidden && !a.have && !shown.has(a.id);
  const q = plain(query.trim());
  const list = [...have, ...awards.filter(a => !a.have)].filter(a => (filter === 'all' || a.have === (filter === 'have')) && (!q || (!secret(a) && plain(`${a.title} ${a.text}`).includes(q))));
  return (
    <div className="page"><div className="wrap">
      <PageHead title="Conquistas">{have.length} de {awards.length} conquistas, {g} de {ACHIEVEMENTS_TOTAL_G.toLocaleString(LOCALE)} G. No PlayStation são os mesmos troféus.</PageHead>
      <Bar value={g / ACHIEVEMENTS_TOTAL_G} label="Gamerscore" />
      <div className="toolbar" style={{ marginTop: 26 }}>
        <input className="field" type="search" placeholder="Buscar conquista" aria-label="Buscar conquista" value={query} onChange={e => setQuery(e.target.value)} />
        <Chips<'all' | 'have' | 'left'> label="Mostrar" value={filter} onChange={setFilter} options={[['all', 'Todas'], ['have', 'Conquistadas'], ['left', 'Faltando']]} />
        {awards.some(secret) && <button className="link" onClick={() => setShown(new Set(awards.map(a => a.id)))}>Mostrar as secretas</button>}
      </div>
      <ul className="awards">{list.map(a => <AwardRow key={a.id} a={a} hide={secret(a)} show={() => setShown(new Set(shown).add(a.id))} />)}</ul>
      {!list.length && <p className="soft">Nada encontrado. As secretas só entram na busca depois de reveladas.</p>}
      <Tell title="Tem um jeito mais fácil de pegar uma conquista?" text="Conte como você fez e o que atrapalhou. Se der certo na conferência, vira o passo a passo da página." kind="conquista" wrong="Página Conquistas" />
    </div></div>
  );
}

/** Uma conquista: como pegar, o que precisa, onde fica e quanto falta. */
export function AwardPage({ id }: { id: string }) {
  const { awards, goals, go, check, state, bySave } = useCodex();
  const i = awards.findIndex(a => a.id === id);
  const a = awards[i];
  if (!a) return <Awards />;
  const { goal, mission, ...g } = AWARD_GUIDES[id];
  const g100 = goal && goals.find(x => x.id === goal[0]);
  const done = goal && g100?.done != null ? Math.min(g100.done, goal[1]) : null;
  const next = awards.slice(i + 1).concat(awards.slice(0, i)).find(x => !x.have && !x.hidden);
  return (
    <GuidePage page={{ ...g, id: `conquista-${id}`, title: a.title, intro: a.text, sources: ['gamer', 'saver', 'leonida', 'rant'] }} tell={<Tell title="Pegou esta de outro jeito?" text="Conte como foi. O melhor caminho entra nesta página." kind="conquista" about={{ nome: a.name }} wrong={`Conquista: ${a.name}`} />} image={awardImage(a)}
      back={<button className="crumb" onClick={() => go('conquistas')}><Icon id="back" />Conquistas</button>}
      extra={next && <p><button className="btn" onClick={() => go('conquistas', next.id)}>Próxima que falta: {next.title}</button></p>}>
      <p className={`award-state${a.have ? ' have' : ''}`}>{a.have ? <><Icon id="check" />Conquistada{a.at && ` em ${fullDate(Date.parse(a.at))}`}</> : 'Ainda falta'}{a.gamerscore > 0 && ` · ${a.gamerscore} G`}{mission && !a.have && bySave.missions.has(mission) && ' · Missão já feita no seu save'}</p>
      {done !== null && !a.have && <div className="tally"><div><b className="num">{amount(g100!, done)} de {amount(g100!, goal![1])}</b><span className="soft">no seu save</span></div><Bar value={done / goal![1]} label={a.title} /></div>}
      {g100 && <button className="link" onClick={() => go('guia', g100.id)}>Ver a meta dos 100%: {g100.name}</button>}
      {!state?.current && <label className="row"><input type="checkbox" checked={a.have} onChange={e => check(`award:${a.id}`, e.target.checked)} />Já tenho</label>}
    </GuidePage>
  );
}
