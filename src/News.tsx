/** O que cada atualização trouxe. Abre sozinho na primeira vez em uma versão nova e pode ser reaberto quando quiser. */
import { Fragment, useState } from 'react';
import type { Update } from './api';
import list from './content/news.json';
import { translated } from './i18n';
import { notesIn } from './api';
import { UpdateButton } from './pages/Settings';
import { Icon, Sheet, versionName, type PageId } from './ui';

export const NEWS = translated(list);
const SEEN = 'vice-codex-news';
export const newsSeen = () => localStorage.getItem(SEEN) === NEWS[0].version;
export const markNews = () => localStorage.setItem(SEEN, NEWS[0].version);
export const openNews = () => window.dispatchEvent(new Event('news'));

export function News({ go, close }: { go(p: PageId, id?: string): void; close(): void }) {
  const [v, setV] = useState(NEWS[0].version);
  const n = NEWS.find(x => x.version === v)!;
  const visit = (to: string) => { const [p, id] = to.split('/'); close(); go(p as PageId, id); };
  return (
    <Sheet label="Novidades" onClose={close}>
      <div className="sheet-body news">
        <div className="news-head"><p className="num">Versão {versionName(n.version)}</p><h2>{n.title}</h2><p className="soft">{n.intro}</p></div>
        <ul>{n.items.map(i => <li key={i.title}><Icon id={i.icon} /><div><h3>{i.title}</h3><p>{i.text}</p><button className="link" onClick={() => visit(i.to)}>{i.cta}</button></div></li>)}</ul>
        {NEWS.length > 1 && <nav aria-label="Outras versões"><h3>Versões anteriores</h3><div className="row">{NEWS.map(x => <button key={x.version} className="chip" aria-pressed={x.version === v} onClick={() => setV(x.version)}>{versionName(x.version)}</button>)}</div></nav>}
        <button className="btn main" onClick={close}>Entendi</button>
        <p className="soft fine">Para rever, use o sino no topo ou abra Ajustes, em Preferências.</p>
      </div>
    </Sheet>
  );
}

const bold = (s: string) => s.split(/\*\*(.+?)\*\*/g).map((x, i) => (i % 2 ? <strong key={i}>{x}</strong> : <Fragment key={i}>{x}</Fragment>));
/** O texto da versão no GitHub: só títulos, listas e negrito. O resto vira texto puro. */
export function Notes({ text }: { text: string }) {
  const lines = text.replace(/\r/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').split('\n').map(l => l.trim()).filter(l => l && !/^<.*>$/.test(l));
  return <div className="notes">{lines.map((l, i) => (/^#+ /.test(l) ? <h3 key={i}>{bold(l.replace(/^#+ /, ''))}</h3> : /^[-*] /.test(l) ? <p key={i} className="li">{bold(l.slice(2))}</p> : <p key={i}>{bold(l)}</p>))}</div>;
}
/** O que vem na versão que ainda não foi instalada. */
export const Coming = ({ update, close }: { update: Update; close(): void }) => (
  <Sheet label={`Versão ${update.version}`} onClose={close}>
    <div className="sheet-body news"><div className="news-head"><p className="num">Versão {versionName(update.version)}</p><h2>O que vem na atualização</h2></div>
      {update.notes.trim() ? <Notes text={notesIn(update.notes)} /> : <p className="soft">Esta versão saiu sem descrição.</p>}
      <div className="row"><UpdateButton auto={update.auto} /><button className="btn" onClick={close}>Agora não</button></div></div>
  </Sheet>
);
