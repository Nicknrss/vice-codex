import type { ReactNode } from 'react';
import { openLink, wiki, wikiAt } from '../api';
import { CODES, codesAt } from '../content/codes';
import { SOURCES, type Page } from '../content/types';
import { CodeRow } from './Codes';
import { Cover, coverOf, MiniMap, resolve, SpotList } from '../spots';
import { Tell } from '../Tell';
import { Icon, Photo, Section, useCodex } from '../ui';

/** A página de uma meta ou de um segredo: o que é, o que precisa, como fazer e onde. */
export function GuidePage({ page: p, back, children, extra, image, tell }: { page: Page; image?: string; tell?: ReactNode; back: ReactNode; children?: ReactNode; extra?: ReactNode }) {
  const { pack, checks, check, zoom } = useCodex();
  const cover = image ?? coverOf(pack, p, 900);
  const places = [...new Map((p.spots ?? []).flatMap(s => resolve(pack, s)).map(m => [m.id, m])).values()];
  const found = new Set(places.flatMap(m => codesAt(m.id)));
  const codes = CODES.filter(c => found.has(c));
  const step = (i: number) => `passo:${p.id}:${i}`;
  const now = p.steps?.findIndex((_, i) => !checks[step(i)]) ?? -1;
  return (
    <div className="page"><div className="wrap">
      {back}
      <div className="guide-top">
        <div><h1>{p.title}</h1><p className="intro">{p.intro}</p>{children}</div>
        {cover ? <Photo url={cover} alt={p.title} onClick={() => zoom(p.image && !image ? wikiAt(p.image, 1920) : cover)} /> : <Cover page={p} />}
      </div>
      <div className="how">
        <div><h2>Como fazer</h2><p className="soft">Toque num passo quando terminar.</p><ol className="steps">{p.steps?.map((s, i) => { const ok = !!checks[step(i)]; return <li key={s}><button className={`step${ok ? ' done' : i === now ? ' now' : ''}`} aria-pressed={ok} onClick={() => check(step(i), !ok)}><i>{ok ? <Icon id="check" /> : i + 1}</i><span>{s}</span></button></li>; })}</ol></div>
        <div className="side">
          <MiniMap list={places} title={p.title} />
          {p.needs && <div><h3>O que precisa</h3><dl>{p.needs.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></div>}
          {p.reward && <div><h3>Recompensa</h3><p>{p.reward}</p></div>}
          {p.tips && <div><h3>Dicas</h3><ul>{p.tips.map(t => <li key={t}>{t}</li>)}</ul></div>}
          {p.warn && <p className="note">{p.warn}</p>}
        </div>
      </div>
      {p.lists && (
        <div className="sect groups">
          {p.lists.map(l => (
            <div key={l.title}>
              <h3>{l.title}</h3>{l.text && <p className="soft">{l.text}</p>}
              <div className="facts">
                {l.items.map(([name, text]) => {
                  const id = `${p.id}:${l.title}:${name}`;
                  return <label key={name} className={`fact${checks[id] ? ' checked' : ''}`}><input type="checkbox" checked={!!checks[id]} onChange={e => check(id, e.target.checked)} /><div><strong>{name}</strong><span>{text}</span></div></label>;
                })}
              </div>
            </div>
          ))}
        </div>
      )}
      {p.shots && <Section title="Para reconhecer"><ul className="shots">{p.shots.map(([f, t]) => <li key={f}><Photo url={wiki(f, 420)} alt={t} onClick={() => zoom(wikiAt(f, 1600))} /><p>{t}</p></li>)}</ul></Section>}
      {codes.length > 0 && <Section title={codes.length > 1 ? 'Códigos dos cofres e portas' : 'O código'} text="Digite o zero da frente quando houver."><ul className="code-list">{codes.map(c => <CodeRow key={c.name} c={c} />)}</ul></Section>}
      {extra}
      {p.spots?.map(s => <SpotList key={p.id + s.title} spots={s} page={p.title} />)}
      {tell ?? <Tell title="Faltou alguma coisa aqui?" text="Um lugar que não está na lista, um jeito mais rápido, um passo errado: relate e a gente confere." kind="guia" about={{ onde: p.title }} wrong={`Guia: ${p.title} (${p.id})`} />}
      <p className="sources">
        Fontes:{p.sources?.map(s => <button key={s} className="link" onClick={() => openLink(SOURCES[s][1])}>{SOURCES[s][0]}</button>)}
      </p>
    </div></div>
  );
}
