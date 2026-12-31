import { Projects } from '../Projects';
import { Tell } from '../Tell';
import { useEffect, useState } from 'react';
import { fetchJson, onSite, openLink } from '../api';
import { LOCALE } from '../strings';
import { Chips, PageHead, Photo, plain } from '../ui';

interface Mod { id: string; name: string; repo: string; category: string; likes?: number; repoDown?: boolean; archived?: boolean; gh?: { description?: string; lead?: string; image?: string; avatar?: string; stars?: number; licence?: string; release?: { tag?: string } | null } }
const CATS = [['todos', 'Todos'], ['fun', 'Diversão'], ['menus', 'Menus'], ['fixes', 'Correções'], ['graphics', 'Gráficos'], ['hooks', 'Ferramentas'], ['other', 'Outros']] as const;
type Cat = (typeof CATS)[number][0];

export function Mods() {
  const [mods, setMods] = useState<Mod[] | null>(null);
  const [error, setError] = useState(false);
  const [cat, setCat] = useState<Cat>('todos');
  const [query, setQuery] = useState('');
  const load = () => { setError(false); fetchJson<Mod[] | { mods: Mod[] }>('https://portwatch-vi.xyz/data/mods.json').then(d => setMods((Array.isArray(d) ? d : d.mods).filter(m => m.repo && !m.repoDown && !m.archived && CATS.some(c => c[0] === m.category))), () => setError(true)); };
  useEffect(load, []);
  const q = plain(query.trim());
  const list = (mods ?? []).filter(m => (cat === 'todos' || m.category === cat) && (!q || plain(`${m.name} ${m.gh?.description ?? ''}`).includes(q))).sort((a, b) => (b.gh?.stars ?? 0) - (a.gh?.stars ?? 0));
  return (
    <div className="page"><div className="wrap">
      <PageHead page="mods" title="Mods">Para o modo história no PC. Cada botão abre a página do autor no GitHub, onde estão o download e as instruções.</PageHead>
      <Projects />
      <h2 className="mods-title">Mods da comunidade</h2>
      <div className="toolbar"><input className="field" type="search" placeholder="Buscar mod" aria-label="Buscar mod" value={query} onChange={e => setQuery(e.target.value)} /><Chips<Cat> label="Categoria" value={cat} onChange={setCat} options={CATS} /></div>
      {error ? <p className="note">{onSite ? <>No navegador, a lista fica no PortWatch VI; no app, ela abre aqui. <button className="link" onClick={() => openLink('https://portwatch-vi.xyz/')}>Abrir o PortWatch VI</button></> : <>Não deu para abrir a lista de mods. Confira a internet. <button className="link" onClick={load}>Tentar de novo</button></>}</p> : !mods ? <p className="soft">Buscando os mods…</p> : (
        <><ul className="mods">{list.map(m => (
          <li className="mod" key={m.id}><Photo url={m.gh?.avatar} /><div><h3>{m.name}</h3><small className="soft">{m.repo.replace('https://github.com/', '').split('/')[0]}{m.gh?.stars ? `, ${m.gh.stars.toLocaleString(LOCALE)} estrelas` : ''}{m.gh?.release?.tag ? `, versão ${m.gh.release.tag}` : ''}</small><p>{m.gh?.description ?? m.gh?.lead}</p>
            <div className="row"><button className="btn small" onClick={() => openLink(m.repo.startsWith('http') ? m.repo : `https://github.com/${m.repo}`)}>Abrir no GitHub</button></div></div></li>
        ))}</ul>{!list.length && <p className="soft">Nenhum mod com esse filtro.</p>}</>
      )}
      <p className="sources">Lista: <button className="link" onClick={() => openLink('https://portwatch-vi.xyz/')}>PortWatch VI</button> As descrições são dos autores. O VIce Codex não testou esses mods. Nada aqui é para o online.</p>
      <Tell title="Conhece um mod que vale estar aqui?" text="Mande o nome, o link e o que ele faz. Só entram mods de modo história." kind="mod" />
    </div></div>
  );
}
