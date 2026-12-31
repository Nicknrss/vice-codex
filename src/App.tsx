import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { checkUpdate, gameArt, getState, image, inApp, onSavesChanged, onPhone, overlay, openLink, type State, type Update } from './api';
import { awardsOf } from './awards';
import { loadCommunity, withCommunity, type Community as Content } from './community';
import { SECRETS } from './content/secrets';
import { average, goalsOf } from './guide';
import { MapView } from './MapView';
import { ArmPage, Arms, isArmTab } from './pages/Arms';
import { AwardPage, Awards } from './pages/Awards';
import { AWARD_GUIDES } from './content/awards';
import { Codes, isCodeTab } from './pages/Codes';
import { Community } from './pages/Community';
import { Garage } from './pages/Garage';
import { GoalPage, Guide } from './pages/Guide';
import { Home } from './pages/Home';
import { Missions } from './pages/Missions';
import { Mods } from './pages/Mods';
import { isTipTab, Tips } from './pages/Tips';
import { Search } from './pages/Search';
import { SecretPage, Secrets } from './pages/Secrets';
import { PALETTES, type Look } from './Look';
import { Settings, UpdateButton } from './pages/Settings';
import { bus, Save } from './pages/Save';
import { PROJECTS } from './Projects';
import { Coming, markNews, News, newsSeen, openNews } from './News';
import { NAV, Top } from './Top';
import { Tour } from './Tour';
import { REPO, report } from './report';
import { ReportHost } from './ReportForm';
import { applyAction, cleanProgress, emptyProgress, indexRegions, localText, regionAt, type MapAction, type MapPack, type MapProgress } from './shared/map';
import { useShared, watchPhone } from './store';
import { LOCALE, t } from './strings';
import { Arrival } from './Arrival';
import { lang, say, translated } from './i18n';
import { Offline } from './Offline';
import { AREAS, versionName, CodexContext, Icon, type Build, pct, type Codex, type MapAsk, type PageId } from './ui';

const PAGES = new Set<string>([...NAV.flat().map(n => n[0]), ...AREAS.flat().map(a => a[0])]);

/** Coordenadas do jogo para pixels do map.webp (ajuste exato sobre 8.758 pontos do Open GTA 6 Map). */
const toMap = ([x, y]: [number, number]) => ({ x: x / 2 + 6144, y: 6144 - y / 2 });

/** Os nomes e descrições do mapa no idioma da tela, dos textos do próprio Open GTA 6 Map. */
async function inLang(pack: MapPack): Promise<MapPack> {
  if (lang === 'pt-BR') return pack;
  const text: Record<string, [string, string?, string?]> = await fetch(`${import.meta.env.BASE_URL}map/text-${lang}.json`).then(r => r.json());
  return { ...pack, credit: translated(pack.credit), categories: translated(pack.categories), regions: translated(pack.regions), markers: pack.markers.map(m => { const x = text[m.id]; return x ? { ...m, name: x[0], ...(x[1] ? { description: x[1] } : {}), ...(x[2] ? { type: x[2] } : {}) } : m; }) };
}

function useStored<T>(key: string, fallback: T, read: (raw: unknown) => T = r => r as T) {
  const [value, set] = useState<T>(() => { try { const raw = localStorage.getItem(key); return raw ? read(JSON.parse(raw)) : fallback; } catch { return fallback; } });
  useEffect(() => localStorage.setItem(key, JSON.stringify(value)), [key, value]);
  return [value, set] as const;
}
const readRoute = () => { const [page, id] = location.hash.replace(/^#\/?/, '').split('/'); return { page: (PAGES.has(page) ? page : 'inicio') as PageId, id: id ? decodeURIComponent(id) : undefined }; };

export function App() {
  const [state, setState] = useState<State | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [art, setArt] = useState<string | null>(null);
  const [base, setBase] = useState<MapPack | null>(null);
  const [content, setContent] = useState<Content | null>(null);
  const [update, setUpdate] = useState<Update | null>(null);
  const [progress, setProgress] = useShared<MapProgress>('vice-codex-map', emptyProgress, cleanProgress);
  const [look, setLook] = useStored<Look>('vice-codex-look-3', { palette: 'sunset', theme: 'dark' }, raw => { const l = raw as Look; return { palette: PALETTES.some(p => p[0] === l.palette) ? l.palette : 'sunset', theme: l.theme === 'light' ? 'light' : 'dark' }; });
  const [checks, setChecks] = useShared<Record<string, true>>('vice-codex-checks', () => ({}));
  const [manual, setManualAll] = useShared<Record<string, number>>('vice-codex-manual', () => ({}));
  const [builds, setBuilds] = useShared<Record<string, Build>>('vice-codex-builds', () => ({}));
  const [route, setRoute] = useState(readRoute);
  const [ask, setAsk] = useState<MapAsk | null>(null);
  const [big, setBig] = useState<string | null>(null);
  const [tour, setTour] = useState(() => !localStorage.getItem('vice-codex-tour') && readRoute().page === 'inicio');
  useEffect(() => { const start = () => setTour(true); window.addEventListener('tour', start); return () => window.removeEventListener('tour', start); }, []);

  const [fresh, setFresh] = useState(() => !newsSeen());
  // Quem chega agora vê o passeio; quem já usava vê as novidades da versão.
  const [news, setNews] = useState(() => fresh && !!localStorage.getItem('vice-codex-tour'));
  const [coming, setComing] = useState(false);
  useEffect(() => { const show = () => setNews(true); window.addEventListener('news', show); return () => window.removeEventListener('news', show); }, []);
  const closeNews = () => { markNews(); setFresh(false); setNews(false); };

  /** No app, a janela pequena por cima do jogo; no site e no celular, só o mapa com o que está perto. */
  const [mini, setMini] = useState(false);
  useEffect(() => void overlay().then(setMini, () => {}), []);
  useEffect(() => { document.documentElement.toggleAttribute('data-mini', mini && inApp); }, [mini]);

  const skipped = useRef('');
  const load = useCallback(() => void getState().then(setState, e => setError(say(e))), []);
  bus.set = s => { setState(s); setError(null); };
  bus.fail = e => setError(say(e));
  useEffect(() => {
    void fetch(`${import.meta.env.BASE_URL}map/map.json`).then(r => r.json()).then(inLang).then(setBase, e => setError(`Mapa: ${e}`));
    void loadCommunity().then(setContent);
    const onHash = () => { setRoute(readRoute()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', onHash);
    load();
    void gameArt().then(setArt, () => setArt(null));
    if (!inApp) {
      const stop = onPhone ? watchPhone(load) : () => {};
      return () => { window.removeEventListener('hashchange', onHash); stop(); };
    }
    // Ao abrir e a cada hora: o app costuma ficar horas aberto na segunda tela. "Agora não" vale até sair outra versão.
    const lookUp = () => void checkUpdate().then(u => u && u.version !== skipped.current && setUpdate(u), () => {});
    lookUp();
    const hourly = setInterval(lookUp, 3600e3);
    const off = onSavesChanged(load);
    return () => { window.removeEventListener('hashchange', onHash); clearInterval(hourly); void off.then(f => f()); };
  }, [load]);
  useEffect(() => { document.documentElement.dataset.palette = look.palette; document.documentElement.dataset.theme = look.theme; }, [look]);
  // com o jogo na frente, o fundo fica parado: a placa de vídeo é dele
  useEffect(() => { const rest = () => document.documentElement.toggleAttribute('data-rest', !document.hasFocus()); addEventListener('focus', rest); addEventListener('blur', rest); return () => { removeEventListener('focus', rest); removeEventListener('blur', rest); }; }, []);
  useEffect(() => {
    if (!big) return;
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setBig(null);
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [big]);

  const pack = useMemo(() => base && withCommunity(base, content), [base, content]);
  const regions = useMemo(() => indexRegions(pack?.regions), [pack]);
  const regionOf = useCallback((m: { x: number; y: number }) => localText(regionAt(regions, m.x, m.y)?.name, LOCALE), [regions]);
  const current = state?.current ?? null;
  const goals = useMemo(() => goalsOf(current?.completion.items ?? state?.goals ?? [], manual), [current, state, manual]);
  const awards = useMemo(() => (state ? awardsOf(state, checks) : []), [state, checks]);
  const bySave = useMemo(() => { const f = current?.finished; return { missions: new Set(f?.missions), spots: new Set(f?.spots), weapons: new Set(f?.weapons), events: new Set(f?.events), tasks: new Set(f?.tasks), vehicles: new Set(f?.vehicles), tools: new Set(f?.tools), animals: f?.animals ?? {}, counts: f?.counts ?? {}, decks: f?.decks ?? null }; }, [current]);
  // o que o save já dá por feito entra no mapa e nas listas sem virar marcação sua
  const seen = useMemo<MapProgress>(() => ({ ...progress, done: { ...Object.fromEntries([...bySave.spots].map(i => [i, new Date(current!.savedAt * 1000).toISOString()])), ...progress.done } }), [progress, bySave, current]);
  bus.docs = () => ({ 'vice-codex-map': progress as unknown as Record<string, unknown>, 'vice-codex-checks': checks, 'vice-codex-manual': manual, 'vice-codex-builds': builds });
  const player = current?.position ? { ...toMap(current.position), label: 'Onde você salvou' } : null;
  const go = (page: PageId, id?: string) => { if (page === 'mapa') setAsk(null); location.hash = `/${page}${id ? `/${encodeURIComponent(id)}` : ''}`; };

  async function onAction(action: MapAction) {
    try { applyAction(pack!, progress, action); setProgress(p => applyAction(pack!, p, action)); return null; } catch (e) { return String(e); }
  }
  const codex: Codex = {
    state, goals, awards, pack, progress: seen, bySave, player, builds, regionOf, checks, manual, go, zoom: setBig,
    overall: current ? current.completion.overall : average(goals),
    mark: (id, done) => void onAction({ type: 'done', id, done }),
    check: (id, on) => setChecks(c => { const n = { ...c }; if (on) n[id] = true; else delete n[id]; return n; }),
    setManual: (id, n) => setManualAll(m => { const x = { ...m }; if (n) x[id] = n; else delete x[id]; return x; }),
    setBuild: (id, b) => setBuilds(m => { const x = { ...m }; if (b) x[id] = b; else delete x[id]; return x; }),
    openMap: a => { setAsk(a); location.hash = '/mapa'; },
  };
  const { page, id } = route;
  const toggleMini = () => void overlay(!mini).then(on => { setMini(on); if (on && page !== 'mapa') go('mapa'); }, e => setError(String(e)));
  const goal = page === 'guia' && id ? goals.find(g => g.id === id) : undefined;
  const secret = page === 'segredos' && id ? SECRETS.find(s => s.id === id) : undefined;
  return (
    <CodexContext.Provider value={codex}>
      <div className="backdrop" style={{ backgroundImage: `url("${art ?? `${import.meta.env.BASE_URL}map/cover.webp`}")` }} aria-hidden="true" />
      <Top mini={mini && inApp} onMini={toggleMini} page={page} go={go} percent={current ? pct(codex.overall) : null} look={look} setLook={setLook} fresh={fresh} />
      {error && <p className="err wrap" role="alert" style={{ paddingTop: 14 }}>{error}</p>}
      <main key={`${page}/${id ?? ''}`}>
        {page === 'mapa' ? (pack && <div className="map-page"><MapView state={{ pack, progress: seen, imageVersion: null, source: 'bundled' }} tilesUrl={`${import.meta.env.BASE_URL}map/tiles`} t={t} locale={LOCALE} onAction={onAction} allowCustom ask={ask} clearAsk={() => setAsk(null)} player={player} fog={current?.fog} near={mini} onNear={toggleMini} /></div>)
          : goal ? <GoalPage goal={goal} /> : secret ? <SecretPage secret={secret} /> : page === 'armas' && id && !isArmTab(id) ? <ArmPage id={id} />
          : page === 'guia' ? <Guide /> : page === 'segredos' ? <Secrets /> : page === 'missoes' ? <Missions id={id} /> : page === 'armas' ? <Arms tab={isArmTab(id) ? id : undefined} /> : page === 'carros' ? <Garage id={id} /> : page === 'codigos' ? <Codes tab={isCodeTab(id) ? id : undefined} /> : page === 'conquistas' ? (id && AWARD_GUIDES[id] ? <AwardPage key={id} id={id} /> : <Awards />)
          : page === 'comunidade' ? <Community content={content} /> : page === 'mods' ? <Mods /> : page === 'save' ? <Save /> : page === 'busca' ? <Search /> : page === 'dicas' ? <Tips tab={isTipTab(id) ? id : undefined} /> : page === 'config' ? <Settings look={look} setLook={setLook} />
          : <Home art={art} place={player ? regionOf(player) || null : null} />}
      </main>
      {page !== 'mapa' && !(mini && inApp) && <footer className="foot"><div className="wrap">
        <div><h3>VIce Codex</h3><p>Projeto de fã, grátis e de código aberto. Sem ligação com a Rockstar Games ou a Take-Two.</p><button className="made" onClick={() => openLink('https://github.com/Nicknrss')}>Made by <b>Nicknrss</b></button></div>
        <div><h3>Ajude</h3><button onClick={openNews}>O que há de novo</button><button onClick={() => openLink(REPO)}>Dar uma estrela no GitHub</button><button onClick={() => report('erro', { onde: page + (id ? `/${id}` : '') })}>Relatar um erro</button><button onClick={() => go('comunidade')}>Enviar um local</button></div>
        <div><h3>Do mesmo autor</h3>{PROJECTS.map(([k, name, , url]) => <button key={k} onClick={() => openLink(url)}>{name}</button>)}</div>
      </div></footer>}
      {news && !tour && <News go={go} close={closeNews} />}
      {coming && update && <Coming update={update} close={() => setComing(false)} />}
      {tour && pack && <Tour go={go} close={() => { localStorage.setItem('vice-codex-tour', '1'); setTour(false); closeNews(); }} />}
      {update && <div className="toast" role="status"><span>Saiu a versão {versionName(update.version)}. <button className="link" onClick={() => setComing(true)}>Ver o que vem</button></span><UpdateButton auto={update.auto} /><button className="icon-btn" aria-label="Agora não" onClick={() => { skipped.current = update.version; setUpdate(null); }}><Icon id="close" /></button></div>}
      <ReportHost />
      <Arrival done={() => location.reload()} />
      <Offline />
      {big && <button className="lightbox" aria-label="Fechar foto" onClick={() => setBig(null)}><img src={image(big)} alt="" /></button>}
    </CodexContext.Provider>
  );
}
