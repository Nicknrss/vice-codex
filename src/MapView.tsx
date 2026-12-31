/**
 * Mapa interativo: imagem com zoom e arraste, marcadores por categoria, filtros, busca, progresso por
 * categoria, marcar como feito, notas, fotos e marcadores próprios. Nasceu do mapa do VIceStation.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  allMarkers,
  CUSTOM_CATEGORY,
  CUSTOM_COLOR,
  CUSTOM_ICON,
  iconInk,
  indexRegions,
  localText,
  MAX_NOTE,
  progressCounts,
  regionAt,
  regionCentroid,
  type MapAction,
  type MapMarker,
  type MapRegion,
  type MapState,
  markerDescription,
  type MapTexts,
} from './shared/map';
import { LOCALE, type StringKey } from './strings';
import { report } from './report';
import { inApp } from './api';
import { isDone } from './guide';
import { useLinks } from './links';
import { CodeTag } from './spots';
import { Icon, Photo, photoOf, useCodex, type MapAsk } from './ui';

type T = (key: StringKey, vars?: Record<string, string | number>) => string;
type StatusFilter = 'all' | 'remaining' | 'done';

export interface MapViewProps {
  state: MapState;
  /** Pasta dos ladrilhos (tools/make_tiles.py). */
  tilesUrl: string;
  t: T;
  locale: string;
  /** Aplica uma ação; devolve a mensagem de erro, ou null. */
  onAction(action: MapAction): Promise<string | null>;
  /** Criar e apagar marcadores próprios (só no PC). */
  allowCustom?: boolean;
  /** Layout de celular: lista em gaveta sobre o mapa. */
  compact?: boolean;
  /** O que uma página do guia pediu para mostrar; enquanto valer, só isso aparece. */
  ask?: MapAsk | null;
  clearAsk?(): void;
  /** Onde o personagem estava no último save, em pixels da imagem. */
  player?: { x: number; y: number; label: string } | null;
  /** A névoa do save. */
  fog?: { areas: number; covered: string[] } | null;
  /** Só o mais importante em volta: o mapa do modo overlay. */
  near?: boolean;
  onNear?(): void;
  /** Descrições dos marcadores no idioma (assets/map/i18n). */
  texts?: MapTexts | null;
}

interface View {
  s: number;
  x: number;
  y: number;
}

/**
 * Zoom em níveis, como no Leaflet (o motor do mapa do Pywel Codex): cada nível dobra o tamanho. NATIVE é o nível em
 * que um pixel da imagem ocupa um pixel da tela; dá para aproximar mais 1,5 nível e afastar até o mapa inteiro caber.
 */
const NATIVE = 7;
const MAX_LEVEL = NATIVE + 1.5;
const SNAP = 0.25;
const STEP = 0.5;
const WHEEL_PX = 90;
const ZOOM_MS = 250;
const levelOf = (s: number) => Math.log2(s) + NATIVE;
const scaleOf = (z: number) => 2 ** (z - NATIVE);
/** Lado de um ladrilho e os níveis de public/map/tiles (tools/make_tiles.py): o 0 tem 4 vezes a resolução do mapa. */
const TILE = 1024;
const TILE_LEVELS = 7;
const FINEST = 2;
/** Categorias ligadas, por pacote. Começa tudo desligado: o usuário liga o que quer ver. */
const FILTER_KEY = 'vice-codex-map-filters-2';
/** O que aparece na primeira vez: o que mais conta para os 100%. */
const START = ['gang', 'bank', 'smash', 'flamingo'];
/** Onde há terra na imagem: é o que o mapa enquadra ao abrir. */
const LAND = { x0: 1202, y0: 1258, x1: 7406, y1: 10246 };
/** Daqui para perto, cada ponto tem o seu pino; de longe, os vizinhos se juntam num só. */
const APART = 5.75;
/** A partir daqui, os nomes ficam escritos no mapa; antes, só o do ponto sob o mouse. */
const NAMED = 5.75;
const STYLE_KEY = 'vice-codex-map-style';
const FOG_KEY = 'vice-codex-map-fog';
/** Áreas que o jogo divide no mapa. */
const AREAS = 889;
const CHECK_ICON = ['M20 6 9 17l-5-5'];
/** Quem dá o ícone quando os marcadores se juntam. */
const PRIORITY: Record<string, number> = { secret: 0, collect: 1, activity: 1, crime: 1, shop: 2, place: 3 };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Tela estreita: a lista vira gaveta. */
function useNarrow() {
  const query = '(max-width: 900px)';
  const [narrow, set] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const m = matchMedia(query);
    const on = () => set(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return narrow;
}

interface Filters {
  packs: Record<string, string[]>;
  status: StatusFilter;
}
function loadFilters(): Filters {
  try {
    const raw = JSON.parse(localStorage.getItem(FILTER_KEY) ?? '{}') as { packs?: unknown; status?: unknown };
    const packs: Record<string, string[]> = {};
    if (raw.packs && typeof raw.packs === 'object')
      for (const [k, v] of Object.entries(raw.packs as Record<string, unknown>)) if (Array.isArray(v)) packs[k] = v.filter((x): x is string => typeof x === 'string');
    return { packs, status: raw.status === 'all' || raw.status === 'done' ? raw.status : 'remaining' };
  } catch {
    return { packs: {}, status: 'remaining' };
  }
}

/** Formas dos pinos numa grade 32×32: uma por grupo, para reconhecer sem depender da cor. */
const SHAPES: Record<string, string> = {
  secret: 'M16 1.8 30.2 16 16 30.2 1.8 16Z',
  crime: 'M16 2 28.5 6.2V16C28.5 23 23 28 16 30.4 9 28 3.5 23 3.5 16V6.2Z',
  collect: 'M16 2.5a13.5 13.5 0 1 0 0 27 13.5 13.5 0 1 0 0-27Z',
  activity: 'M16 1.8 28.8 9V23L16 30.2 3.2 23V9Z',
  shop: 'M8 3.5H24A4.5 4.5 0 0 1 28.5 8V24A4.5 4.5 0 0 1 24 28.5H8A4.5 4.5 0 0 1 3.5 24V8A4.5 4.5 0 0 1 8 3.5Z',
  place: 'M16 5a11 11 0 1 0 0 22 11 11 0 1 0 0-22Z',
};
const shapeOf = (shape?: string) => SHAPES[shape ?? ''] ?? SHAPES.collect;
/** Onde o desenho 24×24 fica dentro do pino: menor nas formas de ponta. */
const glyphOf = (shape?: string) => (shape === 'secret' ? { at: 9.6, k: 12.8 / 24 } : shape === 'place' ? { at: 9.4, k: 13.2 / 24 } : { at: 7.6, k: 16.8 / 24 });

/** No modo overlay, entra o que falta para os 100% e estes, que valem a parada. */
const WORTH = ['easteregg', 'portal', 'treasure', 'bank', 'gang', 'safe'];
/** São metas, mas estão por toda parte: tomariam a lista. */
const COMMON = new Set(['vehicle', 'hunting', 'clothing', 'store', 'card', 'magazine']);
/** Um pixel da imagem são 2 metros do jogo. */
const METERS = 2;
const NEAR_LEVEL = 5.5;
const far = (px: number) => { const m = px * METERS; return m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toLocaleString(LOCALE, { maximumFractionDigits: 1 })} km`; };

/** Contorno da região como caminho SVG (regra par-ímpar). */
const regionPath = (r: MapRegion) => r.rings.map(ring => `M${ring.map(([x, y]) => `${x},${y}`).join('L')}Z`).join('');

/** O pino da categoria, igual no mapa, na lista e no cartão. */
function Pin({ color, icon, shape, label, size = 24 }: { color: string; icon?: string[]; shape?: string; label: string; size?: number | string }) {
  const g = glyphOf(shape);
  return (
    <svg className="pin-svg" viewBox="0 0 32 32" width={size} height={size} style={{ '--c': color, '--ink': iconInk(color) } as CSSProperties} aria-hidden="true">
      <path className="shape" d={shapeOf(shape)} />
      <g transform={`translate(${g.at} ${g.at}) scale(${g.k})`}>
        {icon ? icon.map((d, i) => <path key={i} d={d} />) : <text x="12" y="19" textAnchor="middle" fontSize="20" fontWeight="700" fill="var(--ink)" stroke="none">{label.slice(0, 1).toLocaleUpperCase()}</text>}
      </g>
    </svg>
  );
}

export function MapView({ state, tilesUrl, t, locale, onAction, allowCustom = false, texts = null, ask = null, clearAsk, player = null, fog = null, near = false, onNear }: MapViewProps) {
  const compact = useNarrow();
  const { goals } = useCodex();
  /** O que os painéis soltos cobrem à esquerda e em cima. */
  const pad = useMemo(() => (compact || near ? { l: 0, t: compact || inApp ? 0 : 72 } : { l: 340, t: 72 }), [compact, near]);
  const [relief, setRelief] = useState(() => { try { return localStorage.getItem(STYLE_KEY) === 'relevo'; } catch { return false; } });
  const [misty, setMisty] = useState(() => { try { return localStorage.getItem(FOG_KEY) !== 'nao'; } catch { return true; } });
  useEffect(() => { try { localStorage.setItem(STYLE_KEY, relief ? 'relevo' : 'jogo'); localStorage.setItem(FOG_KEY, misty ? 'sim' : 'nao'); } catch { /* sem armazenamento */ } }, [relief, misty]);
  const base = `${tilesUrl}/${relief ? 'relevo' : 'jogo'}`;
  const pack = state.pack!;
  const progress = state.progress;
  const W = pack.image.width;
  const H = pack.image.height;
  const markers = useMemo(() => allMarkers(pack, progress), [pack, progress]);
  const counts = useMemo(() => progressCounts(pack, progress), [pack, progress]);
  const colors = useMemo(() => new Map([...pack.categories.map(c => [c.id, c.color] as const), [CUSTOM_CATEGORY, CUSTOM_COLOR]]), [pack]);
  const icons = useMemo(() => new Map<string, string[] | undefined>([...pack.categories.map(c => [c.id, c.icon] as const), [CUSTOM_CATEGORY, CUSTOM_ICON]]), [pack]);
  const shapes = useMemo(() => new Map(pack.categories.map(c => [c.id, c.shape] as const)), [pack]);
  const regionIndex = useMemo(() => indexRegions(pack.regions), [pack]);
  const regionAnchors = useMemo(
    () => regionIndex.map(r => ({ region: r.region, at: regionCentroid(r.region) })).filter(a => a.region.rings.length > 0),
    [regionIndex],
  );
  const catName = useCallback(
    (id: string) => (id === CUSTOM_CATEGORY ? t('mapCustomCategory') : localText(pack.categories.find(c => c.id === id)?.name, locale)),
    [pack, locale, t],
  );

  const [filters, setFilters] = useState(loadFilters);
  const status = filters.status;
  const shown = useMemo(() => filters.packs[pack.id] ?? START, [filters, pack.id]);
  const shownSet = useMemo(() => new Set(shown), [shown]);
  const setShown = useCallback((f: (prev: string[]) => string[]) => setFilters(x => ({ ...x, packs: { ...x.packs, [pack.id]: f(x.packs[pack.id] ?? START) } })), [pack.id]);
  useEffect(() => {
    try {
      localStorage.setItem(FILTER_KEY, JSON.stringify(filters));
    } catch {
      /* sem armazenamento */
    }
  }, [filters]);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [pending, setPending] = useState<{ x: number; y: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [drawer, setDrawer] = useState(false);
  /** Nomes fixos no mapa (regiões sempre; marcadores no zoom): ligado por padrão, botão na barra do mapa. */
  const [showNames, setShowNames] = useState(true);

  const q = query.trim().toLocaleLowerCase(locale);
  const statusOk = useCallback(
    (m: MapMarker) => {
      const done = !!progress.done[m.id];
      return status === 'all' || (status === 'remaining' ? !done : done);
    },
    [progress.done, status],
  );
  const matches = useCallback(
    (m: MapMarker) => !q || localText(m.name, locale).toLocaleLowerCase(locale).includes(q) || localText(m.region, locale).toLocaleLowerCase(locale).includes(q),
    [q, locale],
  );
  const only = useMemo(() => (ask?.ids ? new Set(ask.ids) : null), [ask]);
  /** O ponto em volta do qual o modo overlay procura: onde você salvou ou, depois de arrastar, o meio do mapa. */
  const [anchor, setAnchor] = useState<{ x: number; y: number; moved: boolean } | null>(null);
  const nearby = useMemo(() => {
    if (!near || !anchor) return null;
    const wanted = new Set([...WORTH, ...goals.filter(g => !isDone(g)).flatMap(g => g.map ?? [])].filter(c => !COMMON.has(c)));
    const seen: Record<string, number> = {};
    return markers
      .filter(m => (only ? only.has(m.id) : wanted.has(m.category)) && !progress.done[m.id])
      .map(m => ({ m, d: Math.hypot(m.x - anchor.x, m.y - anchor.y), turn: (Math.atan2(m.x - anchor.x, anchor.y - m.y) * 180) / Math.PI }))
      .sort((a, b) => a.d - b.d)
      .map(x => ({ ...x, n: (seen[x.m.category] = (seen[x.m.category] ?? 0) + 1) }))
      .filter(x => only || x.n <= 6)
      .slice(0, 40);
  }, [near, anchor, goals, markers, only, progress.done]);
  /** A lista é curta e variada: no máximo dois do mesmo tipo. */
  const closest = nearby?.filter(x => only || x.n <= 2).slice(0, 6);
  const visible = useMemo(() => (nearby ? nearby.map(x => x.m) : markers.filter(m => (only ? only.has(m.id) && statusOk(m) : shownSet.has(m.category) && statusOk(m) && matches(m)))), [nearby, markers, only, shownSet, statusOk, matches]);
  // A busca procura em tudo, mesmo nas categorias desligadas; escolher um resultado liga a categoria dele.
  const results = useMemo(() => (q ? markers.filter(m => statusOk(m) && matches(m)).slice(0, 60) : []), [q, markers, statusOk, matches]);
  const sel = selected ? markers.find(m => m.id === selected) ?? null : null;

  // ---------- zoom e arraste ----------
  const box = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>({ s: 1, x: 0, y: 0 });
  const [size, setSize] = useState({ w: 0, h: 0 });
  const viewRef = useRef(view);
  viewRef.current = view;
  /** O nível em que a terra inteira cabe na parte livre da tela. */
  const landLevel = useCallback(() => {
    const el = box.current;
    if (!el?.clientWidth) return 0;
    return levelOf(Math.min((el.clientWidth - pad.l) / (LAND.x1 - LAND.x0), (el.clientHeight - pad.t) / (LAND.y1 - LAND.y0)));
  }, [pad]);
  const minLevel = useCallback(() => landLevel() - 0.5, [landLevel]);
  const clamp = useCallback(
    (v: View): View => {
      const el = box.current;
      if (!el) return v;
      const s = scaleOf(Math.min(Math.max(levelOf(v.s), minLevel()), MAX_LEVEL));
      // No eixo em que o mapa é maior que a parte livre, ele a cobre sempre; no outro, fica no meio dela.
      const axis = (from: number, room: number, all: number, at: number) => (all <= room - from ? (from + room - all) / 2 : Math.min(from, Math.max(room - all, at)));
      return { s, x: axis(pad.l, el.clientWidth, W * s, v.x), y: axis(pad.t, el.clientHeight, H * s, v.y) };
    },
    [W, H, minLevel, pad],
  );
  /** A vista com o ponto (x, y) do mapa no meio da parte livre. */
  const centered = useCallback((s: number, x: number, y: number): View => ({ s, x: (pad.l + box.current!.clientWidth) / 2 - x * s, y: (pad.t + box.current!.clientHeight) / 2 - y * s }), [pad]);
  const around = (v: View, s: number, cx: number, cy: number): View => ({ s, x: cx - (cx - v.x) * (s / v.s), y: cy - (cy - v.y) * (s / v.s) });

  /** Animação em curso; `level` é aonde o zoom vai chegar, para dois giros seguidos da roda se somarem. */
  const anim = useRef<{ raf: number; level: number } | null>(null);
  const [moving, setMoving] = useState(false);
  const stop = useCallback(() => {
    if (anim.current) cancelAnimationFrame(anim.current.raf);
    anim.current = null;
    setMoving(false);
  }, []);
  useEffect(() => stop, [stop]);
  const animate = useCallback(
    (ms: number, level: number, frame: (t: number) => View) => {
      stop();
      if (calm()) return setView(clamp(frame(1)));
      const from = performance.now();
      const a = { raf: 0, level };
      anim.current = a;
      setMoving(true);
      const tick = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - from) / ms));
        setView(clamp(frame(t)));
        if (t < 1) a.raf = requestAnimationFrame(tick);
        else stop();
      };
      a.raf = requestAnimationFrame(tick);
    },
    [clamp, stop],
  );
  /** Aproxima ou afasta `delta` níveis em volta de um ponto da tela, parando sempre num quarto de nível. */
  const zoomBy = useCallback(
    (delta: number, cx?: number, cy?: number) => {
      const el = box.current!;
      const v = viewRef.current;
      const to = Math.min(Math.max(Math.round(((anim.current?.level ?? levelOf(v.s)) + delta) / SNAP) * SNAP, minLevel()), MAX_LEVEL);
      const [px, py] = [cx ?? el.clientWidth / 2, cy ?? el.clientHeight / 2];
      const z0 = levelOf(v.s);
      if (Math.abs(to - z0) > 0.001) animate(ZOOM_MS, to, t => around(v, scaleOf(z0 + (to - z0) * (1 - (1 - t) ** 3)), px, py));
    },
    [animate, minLevel],
  );
  const fit = useCallback(() => {
    stop();
    if (box.current) setView(clamp(centered(scaleOf(landLevel()), (LAND.x0 + LAND.x1) / 2, (LAND.y0 + LAND.y1) / 2)));
  }, [clamp, centered, landLevel, stop]);
  useLayoutEffect(() => {
    fit();
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setSize({ w: el.clientWidth, h: el.clientHeight });
      setView(v => clamp(v));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [fit, clamp, pack.id]);

  // Roda do mouse: junta os giros por 40 ms e anda em quartos de nível (a mesma conta do Leaflet).
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let sum = 0;
    let timer = 0;
    let at = { x: 0, y: 0 };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      at = { x: e.clientX - r.left, y: e.clientY - r.top };
      sum -= e.deltaMode === 0 ? e.deltaY / (2 * devicePixelRatio) : e.deltaY * (e.deltaMode === 1 ? 20 : 60);
      if (timer) return;
      timer = window.setTimeout(() => {
        const d = (4 * Math.log(2 / (1 + Math.exp(-Math.abs(sum / (WHEEL_PX * 4)))))) / Math.LN2;
        const step = Math.ceil(d / SNAP) * SNAP;
        if (sum) zoomBy(sum > 0 ? step : -step, at.x, at.y);
        sum = 0;
        timer = 0;
      }, 40);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      clearTimeout(timer);
      el.removeEventListener('wheel', onWheel);
    };
  }, [zoomBy]);

  const [placing, setPlacing] = useState(false);
  const [hover, setHover] = useState<string | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ moved: number; pinch: { d: number; view: View } | null; track: { x: number; y: number; t: number }[] } | null>(null);
  const lastTap = useRef({ t: 0, x: 0, y: 0 });
  const local = (clientX: number, clientY: number) => {
    const r = box.current!.getBoundingClientRect();
    return { x: clientX - r.left, y: clientY - r.top };
  };
  function onPointerDown(e: React.PointerEvent) {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    stop();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    gesture.current ??= { moved: 0, pinch: null, track: [] };
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      gesture.current.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), view: viewRef.current };
    }
  }
  function onPointerMove(e: React.PointerEvent) {
    const prev = pointers.current.get(e.pointerId);
    const g = gesture.current;
    if (!prev || !g) {
      if (e.pointerType === 'mouse') {
        hoverRegion(e.clientX, e.clientY);
        const p = local(e.clientX, e.clientY);
        setHover(hitTest(p.x, p.y)?.m.id ?? null);
      }
      return;
    }
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const [dx, dy] = [e.clientX - prev.x, e.clientY - prev.y];
    g.moved += Math.abs(dx) + Math.abs(dy);
    if (pointers.current.size === 2 && g.pinch) {
      const [a, b] = [...pointers.current.values()];
      const c = local((a.x + b.x) / 2, (a.y + b.y) / 2);
      const k = Math.hypot(a.x - b.x, a.y - b.y) / Math.max(1, g.pinch.d);
      g.pinch.d *= k;
      setView(v => clamp(around({ ...v, x: v.x + dx / 2, y: v.y + dy / 2 }, scaleOf(Math.min(Math.max(levelOf(v.s * k), minLevel()), MAX_LEVEL)), c.x, c.y)));
      return;
    }
    g.track = [...g.track.filter(p => e.timeStamp - p.t < 50), { x: e.clientX, y: e.clientY, t: e.timeStamp }];
    panBy(dx, dy);
  }
  // Muitos eventos de movimento por quadro: soma e aplica uma vez por quadro.
  const panAcc = useRef({ dx: 0, dy: 0, raf: 0 });
  function panBy(dx: number, dy: number) {
    const acc = panAcc.current;
    acc.dx += dx;
    acc.dy += dy;
    if (acc.raf) return;
    acc.raf = requestAnimationFrame(() => {
      const { dx: x, dy: y } = acc;
      Object.assign(acc, { dx: 0, dy: 0, raf: 0 });
      setView(v => clamp({ ...v, x: v.x + x, y: v.y + y }));
    });
  }
  useEffect(() => () => cancelAnimationFrame(panAcc.current.raf), []);
  function onPointerUp(e: React.PointerEvent) {
    pointers.current.delete(e.pointerId);
    const g = gesture.current;
    if (pointers.current.size || !g) return;
    gesture.current = null;
    const p = local(e.clientX, e.clientY);
    if (e.type === 'pointercancel') return;
    if (g.pinch) return zoomBy(0); // solta a pinça num quarto de nível
    if (g.moved >= 6) {
      dragged.current = true;
      // Inércia: o mapa continua um pouco na direção em que foi solto.
      const a = g.track[0];
      const secs = a ? (e.timeStamp - a.t) / 1000 : 0;
      if (!a || secs <= 0 || e.timeStamp - g.track[g.track.length - 1].t > 50) return;
      const [vx, vy] = [((e.clientX - a.x) * 0.2) / secs, ((e.clientY - a.y) * 0.2) / secs];
      const dur = Math.hypot(vx, vy) / (3400 * 0.2);
      const v = viewRef.current;
      if (dur > 0.05) animate(dur * 1000, levelOf(v.s), t => ({ ...v, x: v.x + ((vx * dur) / 2) * (1 - (1 - t) ** 5), y: v.y + ((vy * dur) / 2) * (1 - (1 - t) ** 5) }));
      return;
    }
    if (placing) return newMarkerAt(e.clientX, e.clientY);
    const hit = hitTest(p.x, p.y);
    // vários no mesmo lugar: aproxima até se separarem
    if (hit && hit.more && hit.m.id !== selected) return zoomBy(1.5, p.x, p.y);
    const id = hit?.m.id ?? null;
    const twice = e.timeStamp - lastTap.current.t < 300 && Math.hypot(p.x - lastTap.current.x, p.y - lastTap.current.y) < 24;
    lastTap.current = { t: twice ? 0 : e.timeStamp, ...p };
    if (twice && !id) return zoomBy(e.shiftKey ? -STEP : STEP, p.x, p.y);
    if (!id) hoverRegion(e.clientX, e.clientY);
    setSelected(id);
    if (id) setPending(null);
  }
  function onKeyDown(e: React.KeyboardEvent) {
    if (e.target !== e.currentTarget) return;
    const pan: Record<string, [number, number]> = { ArrowLeft: [80, 0], ArrowRight: [-80, 0], ArrowUp: [0, 80], ArrowDown: [0, -80] };
    if (pan[e.key]) panBy(...pan[e.key]);
    else if (e.key === '+' || e.key === '=') zoomBy(STEP);
    else if (e.key === '-') zoomBy(-STEP);
    else return;
    e.preventDefault();
  }
  function newMarkerAt(clientX: number, clientY: number) {
    setPlacing(false);
    if (!allowCustom) return;
    const p = local(clientX, clientY);
    const v = viewRef.current;
    const [x, y] = [Math.round((p.x - v.x) / v.s), Math.round((p.y - v.y) / v.s)];
    if (x < 0 || y < 0 || x > W || y > H) return;
    setSelected(null);
    setPending({ x, y });
  }
  function centerOn(m: MapMarker) {
    const el = box.current;
    if (!el) return;
    clearAsk?.();
    if (!shownSet.has(m.category)) setShown(prev => [...prev, m.category]);
    goTo(m.x, m.y);
    setSelected(m.id);
    if (compact) setDrawer(false);
  }

  const goTo = useCallback(
    (x: number, y: number) => {
      const el = box.current;
      if (!el) return;
      stop();
      setView(v => {
        const s = scaleOf(Math.max(levelOf(v.s), 5));
        return clamp(centered(s, x, y));
      });
    },
    [clamp, centered, stop],
  );
  const goNear = useCallback(() => {
    if (!box.current) return;
    const at = player ?? markers.find(m => m.category === 'bank') ?? { x: W / 2, y: H / 2 };
    stop();
    setAnchor({ x: at.x, y: at.y, moved: false });
    setView(clamp(centered(scaleOf(NEAR_LEVEL), at.x, at.y)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [player?.x, player?.y, clamp, centered, stop, W, H]);
  // Entra no modo overlay, ou o jogo salvou em outro lugar: volta para onde você está.
  useEffect(() => { if (near) goNear(); }, [near, goNear]);
  // Depois de arrastar, a lista passa a valer para o meio do mapa.
  const dragged = useRef(false);
  useEffect(() => {
    if (!near || moving || !dragged.current) return;
    const timer = setTimeout(() => {
      dragged.current = false;
      const v = viewRef.current;
      setAnchor({ x: ((pad.l + size.w) / 2 - v.x) / v.s, y: ((pad.t + size.h) / 2 - v.y) / v.s, moved: true });
    }, 200);
    return () => clearTimeout(timer);
  }, [near, moving, view, pad, size]);
  // Só ao abrir: depois disso quem manda na posição é o usuário.
  useEffect(() => {
    if (!ask) return;
    setFilters(f => ({ packs: ask.cats ? { [pack.id]: ask.cats } : f.packs, status: 'all' }));
    const m = ask.focus ? markers.find(x => x.id === ask.focus) : undefined;
    if (m) {
      setSelected(m.id);
      goTo(m.x, m.y);
      return;
    }
    const pts = markers.filter(x => only?.has(x.id));
    const el = box.current;
    if (!pts.length || !el) return;
    // enquadra todos os pontos pedidos, com folga
    const [x0, x1] = [Math.min(...pts.map(p => p.x)), Math.max(...pts.map(p => p.x))];
    const [y0, y1] = [Math.min(...pts.map(p => p.y)), Math.max(...pts.map(p => p.y))];
    const room = Math.min((el.clientWidth - pad.l - 120) / Math.max(1, x1 - x0), (el.clientHeight - pad.t - 120) / Math.max(1, y1 - y0));
    const s = scaleOf(Math.min(5.5, Math.floor(levelOf(room) / SNAP) * SNAP));
    setView(clamp(centered(s, (x0 + x1) / 2, (y0 + y1) / 2)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ask]);

  async function act(a: MapAction): Promise<boolean> {
    const err = await onAction(a);
    setError(err);
    return !err;
  }
  function toggleCategory(id: string) {
    setShown(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));
  }
  function toggleGroup(ids: string[], on: boolean) {
    setShown(prev => (on ? [...new Set([...prev, ...ids])] : prev.filter(x => !ids.includes(x))));
  }
  const hasCustom = counts[CUSTOM_CATEGORY].total > 0 || allowCustom;
  const categories = useMemo(() => {
    const list = pack.categories.map(c => ({ id: c.id, name: localText(c.name, locale), group: localText(c.group, locale), color: c.color, icon: c.icon, shape: c.shape }));
    if (hasCustom) list.push({ id: CUSTOM_CATEGORY, name: t('mapCustomCategory'), group: '', color: CUSTOM_COLOR, icon: CUSTOM_ICON, shape: undefined });
    return list;
  }, [pack, locale, hasCustom, t]);
  const groups = useMemo(() => [...new Set(categories.map(c => c.group))], [categories]);
  const all = counts.all;
  const pct = all.total ? Math.round((all.done / all.total) * 100) : 0;

  const catName2 = useMemo(() => new Map(categories.map(c => [c.id, c.name] as const)), [categories]);

  // ---------- ladrilhos do mapa ----------
  const tiles = useMemo(() => {
    // a densidade da tela conta: num celular de 3x, um nível a mais de detalhe
    const level = Math.min(TILE_LEVELS - 1, Math.max(relief ? 2 : 0, Math.round(FINEST - Math.log2(view.s * Math.min(devicePixelRatio || 1, 2)) - 0.2)));
    const side = TILE * 2 ** (level - FINEST);
    const [x0, y0] = [Math.max(0, Math.floor(-view.x / view.s / side)), Math.max(0, Math.floor(-view.y / view.s / side))];
    const [x1, y1] = [Math.min(Math.ceil(W / side), Math.ceil((size.w - view.x) / view.s / side)), Math.min(Math.ceil(H / side), Math.ceil((size.h - view.y) / view.s / side))];
    const out: { key: string; x: number; y: number; w: number; h: number }[] = [];
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) out.push({ key: `${level}/${x}_${y}`, x: x * side, y: y * side, w: Math.min(side, W - x * side), h: Math.min(side, H - y * side) });
    return out;
  }, [view, size, W, H, relief]);

  /** Nomes das regiões que cabem neste zoom, sem um passar por cima do outro. */
  const names = useMemo(() => {
    const out: { id: string; name: string; x: number; y: number }[] = [];
    for (const a of regionAnchors) {
      const name = localText(a.region.name, locale);
      const [x, y] = a.at;
      if (!out.some(o => Math.abs(o.x - x) * view.s < (o.name.length + name.length) * 5 + 10 && Math.abs(o.y - y) * view.s < 26)) out.push({ id: a.region.id, name, x, y });
    }
    return out;
  }, [regionAnchors, view.s, locale]);

  // ---------- marcadores ----------
  const canvas = useRef<HTMLCanvasElement>(null);
  const paths = useMemo(() => new Map([...[...icons].flatMap(([id, d]) => (d ? [[id, d] as const] : [])), ['__check', CHECK_ICON] as const].map(([id, d]) => [id, d.map(x => new Path2D(x))])), [icons]);
  const sprites = useRef(new Map<string, HTMLCanvasElement>());
  useEffect(() => sprites.current.clear(), [colors, paths]);
  /** Quem aparece e quantos vizinhos leva junto. Decidido por nível de zoom, sobre todos os marcadores: arrastar não muda nada. */
  const layout = useRef<{ deps: unknown[]; r: number; items: { m: MapMarker; done: boolean; more: number }[] } | null>(null);
  const screen = useRef<{ m: MapMarker; x: number; y: number; more: number }[]>([]);
  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx || !size.w) return;
    const dpr = devicePixelRatio || 1;
    const z = levelOf(view.s);
    const deps = [visible, shapes, progress.done, selected];
    let lay = layout.current;
    // no meio da animação, vale a decisão do nível de onde ela saiu
    if (!lay || deps.some((d, i) => d !== lay!.deps[i]) || (!moving && lay.deps[deps.length] !== z)) {
      const r = z < 4.25 ? 12 : z < 5.5 ? 14 : 16;
      const rank = (m: MapMarker) => (m.id === selected ? -1 : PRIORITY[shapes.get(m.category) ?? 'collect'] ?? 1);
      const items = visible.map(m => ({ m, done: !!progress.done[m.id], more: 0, rank: rank(m) })).sort((a, b) => a.rank - b.rank || +a.done - +b.done);
      const gap = r * 2 + (z < 4.5 ? 14 : 8);
      const grid = new Map<number, { x: number; y: number; it: (typeof items)[number] }[]>();
      const kept = z >= APART ? items : items.filter(it => {
        const [x, y] = [it.m.x * view.s, it.m.y * view.s];
        const [cx, cy] = [Math.floor(x / gap), Math.floor(y / gap)];
        let host: (typeof items)[number] | null = null;
        let near = gap;
        for (let i = cx - 1; i <= cx + 1; i++) for (let j = cy - 1; j <= cy + 1; j++) for (const o of grid.get(i * 65536 + j) ?? []) {
          const d = Math.hypot(o.x - x, o.y - y);
          if (d < near) [near, host] = [d, o.it];
        }
        if (host) host.more++;
        else {
          const k = cx * 65536 + cy;
          (grid.get(k) ?? grid.set(k, []).get(k)!).push({ x, y, it });
        }
        return !host;
      });
      lay = layout.current = { deps: [...deps, z], r, items: kept };
    }
    const { r } = lay;
    const [w, h] = [Math.round(size.w * dpr), Math.round(size.h * dpr)];
    if (c.width !== w || c.height !== h) Object.assign(c, { width: w, height: h });
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size.w, size.h);
    const on = lay.items.map(it => ({ ...it, x: view.x + it.m.x * view.s, y: view.y + it.m.y * view.s })).filter(p => p.x > -r && p.y > -r && p.x < size.w + r && p.y < size.h + r);
    /** Cada tipo de marcador é desenhado uma vez num carimbo e copiado em cada posição. */
    const stamp = (cat: string, done: boolean) => {
      const rad = r;
      const key = `${cat}|${+done}|${rad}|${dpr}`;
      const known = sprites.current.get(key);
      if (known) return known;
      const sc = document.createElement('canvas');
      sc.width = sc.height = Math.ceil((rad + 3) * 2 * dpr);
      const g = sc.getContext('2d')!;
      const color = colors.get(cat) ?? CUSTOM_COLOR;
      g.scale(dpr, dpr);
      g.fillStyle = color;
      const shape = shapes.get(cat);
      const body = new Path2D(shapeOf(shape));
      g.translate(3, 3);
      g.scale(rad / 16, rad / 16);
      g.lineJoin = g.lineCap = 'round';
      g.lineWidth = 5;
      g.strokeStyle = 'rgba(4,18,20,.55)';
      g.stroke(body);
      g.lineWidth = 2.6;
      g.strokeStyle = '#ffffff';
      g.stroke(body);
      g.fill(body);
      const at = glyphOf(shape);
      g.translate(at.at, at.at);
      g.scale(at.k, at.k);
      g.lineWidth = 2.4;
      g.strokeStyle = g.fillStyle = iconInk(color);
      const glyph = paths.get(done ? '__check' : cat);
      if (glyph) glyph.forEach(p => g.stroke(p));
      else {
        g.font = 'bold 20px Barlow, sans-serif';
        g.textAlign = 'center';
        g.fillText((catName2.get(cat) ?? '?').slice(0, 1).toLocaleUpperCase(), 12, 19);
      }
      sprites.current.set(key, sc);
      return sc;
    };
    const put = (p: (typeof on)[number]) => {
      const sc = stamp(p.m.category, p.done);
      const side = sc.width / dpr;
      ctx.globalAlpha = p.done ? 0.55 : 1;
      ctx.drawImage(sc, p.x - side / 2, p.y - side / 2, side, side);
    };
    const pins = on;
    for (let i = pins.length - 1; i >= 0; i--) put(pins[i]);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 11px Barlow, sans-serif';
    for (const p of pins) {
      if (!p.more) continue;
      const n = p.more > 98 ? '99+' : String(p.more + 1);
      const bw = Math.max(17, ctx.measureText(n).width + 9);
      ctx.beginPath();
      ctx.roundRect(p.x + r * 0.35, p.y - r - 6, bw, 17, 8.5);
      ctx.fillStyle = '#190f22';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = colors.get(p.m.category) ?? CUSTOM_COLOR;
      ctx.stroke();
      ctx.fillStyle = '#fff2ea';
      ctx.fillText(n, p.x + r * 0.35 + bw / 2, p.y - r + 3);
    }
    ctx.textAlign = 'left';
    const ring = pins.find(p => p.m.id === selected);
    if (ring) {
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, r + 6, 0, Math.PI * 2);
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
    }
    // Nomes a partir de perto, sem encostar uns nos outros nem em cima de pinos.
    if (showNames && !moving && (z >= NAMED || ring)) {
      const boxes: [number, number, number, number][] = [];
      ctx.font = '600 13px Barlow, sans-serif';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      for (const p of pins) {
        if (boxes.length > 160) break;
        if (z < NAMED && p !== ring) continue;
        const text = localText(p.m.name, locale);
        const tw = ctx.measureText(text).width;
        for (const [x, y] of [[p.x + r + 5, p.y], [p.x - r - 5 - tw, p.y], [p.x - tw / 2, p.y + r + 10], [p.x - tw / 2, p.y - r - 10]]) {
          const b: [number, number, number, number] = [x - 2, y - 8, tw + 4, 16];
          if (b[0] < 0 || b[0] + b[2] > size.w || boxes.some(o => o[0] < b[0] + b[2] && b[0] < o[0] + o[2] && o[1] < b[1] + 16 && b[1] < o[1] + 16)) continue;
          if (pins.some(o => o !== p && Math.abs(o.x - (x + tw / 2)) < tw / 2 + r && Math.abs(o.y - y) < 8 + r)) continue;
          boxes.push(b);
          ctx.lineWidth = 3.5;
          ctx.strokeStyle = 'rgba(255,255,255,.94)';
          ctx.strokeText(text, x, y);
          ctx.fillStyle = p.done ? 'rgba(36,26,51,.7)' : '#241a33';
          ctx.fillText(text, x, y);
          break;
        }
      }
    }
    const over = !moving && pins.find(p => p.m.id === hover && p !== ring);
    if (over) {
      const text = over.more ? `${over.more + 1} pontos aqui: clique para separar` : localText(over.m.name, locale);
      ctx.font = '600 14px Barlow, sans-serif';
      ctx.textBaseline = 'middle';
      const tw = ctx.measureText(text).width + 22;
      const x = Math.min(Math.max(over.x - tw / 2, 6), size.w - tw - 6);
      const y = over.y - r - 46 > 0 ? over.y - r - 42 : over.y + r + 10;
      ctx.beginPath();
      ctx.roundRect(x, y, tw, 30, 8);
      ctx.fillStyle = '#190f22';
      ctx.fill();
      ctx.fillStyle = '#fff2ea';
      ctx.fillText(text, x + 11, y + 15.5);
    }
    screen.current = on;
  }, [visible, hover, view, size, moving, colors, shapes, paths, progress.done, selected, catName2, showNames, locale]);
  /** O marcador sob um ponto da tela, com folga para o dedo. */
  function hitTest(x: number, y: number) {
    let best: (typeof screen.current)[number] | null = null;
    let near = (layout.current?.r ?? 14) + 5;
    for (const p of screen.current) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < near) [best, near] = [p, d];
    }
    return best;
  }

  // ---------- regiões ----------
  const [region, setRegion] = useState<MapRegion | null>(null);
  const regionLabel = useRef<HTMLDivElement>(null);
  const regionD = useMemo(() => (region ? regionPath(region) : ''), [region]);
  function hoverRegion(clientX: number, clientY: number) {
    if (!regionIndex.length) return;
    const el = box.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const v = viewRef.current;
    const found = regionAt(regionIndex, (clientX - rect.left - v.x) / v.s, (clientY - rect.top - v.y) / v.s);
    setRegion(prev => (prev?.id === found?.id ? prev : found));
    const label = regionLabel.current;
    if (label) {
      label.style.left = `${clientX - rect.left}px`;
      label.style.top = `${clientY - rect.top}px`;
    }
  }
  const regionOf = (m: MapMarker) => localText(m.region, locale) || localText(regionAt(regionIndex, m.x, m.y)?.name, locale);

  // A lista lateral não depende do zoom nem da posição: não é refeita a cada quadro do arraste.
  const tabs = (
    <div className="mapv-tabs" role="tablist" aria-label={t('mapStatusFilter')}>
      {([['remaining', 'Faltam', all.total - all.done], ['done', 'Feitos', all.done], ['all', 'Tudo', all.total]] as const).map(([id, name, n]) => (
        <button key={id} role="tab" aria-selected={status === id} onClick={() => setFilters(f => ({ ...f, status: id }))}>{name}<small className="num">{n.toLocaleString(locale)}</small></button>
      ))}
    </div>
  );
  const sidebar = useMemo(() => (
    <aside className="mapv-side" data-testid="map-sidebar">
      <div className="mapv-layers">
        <div className="mapv-tabs two" role="radiogroup" aria-label="Aparência do mapa">
          <button role="radio" aria-checked={!relief} onClick={() => setRelief(false)}>Mapa do jogo</button>
          <button role="radio" aria-checked={relief} onClick={() => setRelief(true)}>Relevo</button>
        </div>
        {fog && (fog.covered.length > 0
          ? <label className="mapv-fog"><input type="checkbox" checked={misty} onChange={e => setMisty(e.target.checked)} /><span>Névoa onde você não passou<small>{fog.areas} de {AREAS} áreas reveladas no jogo. A névoa cobre só as cidades e ilhas que faltam.</small></span></label>
          : <p className="mapv-fog"><span>{fog.areas >= AREAS ? 'Mapa todo revelado' : 'Sem névoa para mostrar'}{fog.areas < AREAS && <small>{fog.areas} de {AREAS} áreas reveladas. O save não diz onde ficam as {AREAS - fog.areas} que faltam.</small>}</span></p>)}
      </div>
      <div className="mapv-progress"><div><strong>Marcados no mapa</strong><span className="num">{all.done.toLocaleString(locale)} de {all.total.toLocaleString(locale)}</span></div><span className="bar"><i style={{ width: `${pct}%` }} /></span></div>
      {tabs}
      <input className="field" type="search" placeholder={t('mapSearch')} aria-label={t('mapSearch')} value={query} onChange={e => { setQuery(e.target.value); clearAsk?.(); }} data-testid="map-search" />
      {results.length > 0 && (
        <ul className="mapv-results">
          {results.map(m => (
            <li key={m.id}><button onClick={() => centerOn(m)}><Pin color={colors.get(m.category) ?? CUSTOM_COLOR} icon={progress.done[m.id] ? CHECK_ICON : icons.get(m.category)} shape={shapes.get(m.category)} label={catName2.get(m.category) ?? ''} size={22} /><span>{localText(m.name, locale)}</span></button></li>
          ))}
        </ul>
      )}
      {q && results.length === 0 && <p className="soft">{t('mapNoResults')}</p>}
      <div className="mapv-quick" role="group" aria-label="Mostrar só um grupo">
        {groups.filter(Boolean).slice(0, 4).map(g => {
          const list = categories.filter(c => c.group === g);
          const ids = list.map(c => c.id);
          const on = ids.length === shown.length && ids.every(id => shownSet.has(id));
          return <button key={g} className="chip" aria-pressed={on} onClick={() => { clearAsk?.(); setShown(() => (on ? [] : ids)); }}><Pin color={list[0].color} icon={list[0].icon} shape={list[0].shape} label={g} size={20} />{QUICK[list[0].shape ?? ''] ?? g}</button>;
        })}
      </div>
      <div className="row"><button className="link" onClick={() => setShown(() => categories.map(c => c.id))} data-testid="map-show-all">{t('mapShowAll')}</button><button className="link" onClick={() => setShown(() => [])}>{t('mapHideAll')}</button></div>
      <div>
        {groups.map((g, gi) => {
          const ids = categories.filter(c => c.group === g).map(c => c.id);
          const on = ids.filter(id => shownSet.has(id)).length;
          return (
            <div key={g || '-'}>
              {g && <label className="mapv-group" data-testid={`map-group-${gi}`}><input type="checkbox" checked={on === ids.length} ref={el => { if (el) el.indeterminate = on > 0 && on < ids.length; }} onChange={() => toggleGroup(ids, on < ids.length)} aria-label={t('mapToggleGroup', { group: g })} />{g}<small>{on} de {ids.length}</small></label>}
              {categories.filter(c => c.group === g).map(c => {
                const n = counts[c.id] ?? { done: 0, total: 0 };
                return <label key={c.id} className={`mapv-cat${shownSet.has(c.id) ? '' : ' off'}`} data-testid={`map-cat-${c.id}`}><input type="checkbox" checked={shownSet.has(c.id)} onChange={() => { clearAsk?.(); toggleCategory(c.id); }} /><Pin color={c.color} icon={c.icon} shape={c.shape} label={c.name} /><span>{c.name}</span><small>{n.done ? `${n.done}/` : ''}{n.total}</small></label>;
              })}
            </div>
          );
        })}
      </div>
      {pack.credit && <p className="mapv-credit">{localText(pack.credit.text, locale)}</p>}
    </aside>
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ), [pack, locale, all, pct, query, results, status, categories, groups, shown, shownSet, counts, colors, icons, shapes, catName2, progress.done, t, clearAsk, relief, misty, fog]);

  const card = sel ? (
    <MarkerCard
      key={sel.id}
      marker={sel}
      color={colors.get(sel.category) ?? CUSTOM_COLOR}
      icon={icons.get(sel.category)}
      shape={shapes.get(sel.category)}
      category={catName(sel.category)}
      region={regionOf(sel)}
      done={!!progress.done[sel.id]}
      note={progress.notes[sel.id] ?? ''}
      t={t}
      locale={locale}
      texts={texts}
      canRemove={allowCustom && sel.category === CUSTOM_CATEGORY}
      onClose={() => setSelected(null)}
      onToggle={() => void act({ type: 'done', id: sel.id, done: !progress.done[sel.id] })}
      onNote={text => void act({ type: 'note', id: sel.id, text })}
      onRemove={() => void act({ type: 'remove-custom', id: sel.id }).then(ok => ok && setSelected(null))}
    />
  ) : pending ? (
    <NewMarkerCard
      t={t}
      at={{ ...pending, region: localText(regionAt(regionIndex, pending.x, pending.y)?.name, locale) }}
      onCancel={() => setPending(null)}
      onSave={(name, description) =>
        void act({ type: 'add-custom', name, ...(description ? { description } : {}), x: pending.x, y: pending.y }).then(ok => {
          if (!ok) return;
          setPending(null);
          if (!shownSet.has(CUSTOM_CATEGORY)) setShown(prev => [...prev, CUSTOM_CATEGORY]);
        })
      }
    />
  ) : null;

  const style = { '--s': view.s, '--inv': 1 / view.s, transform: `translate(${view.x}px, ${view.y}px) scale(${view.s})`, width: W, height: H } as CSSProperties;
  return (
    <div className={`mapv${near ? ' near' : ''}${compact ? ' compact' : ''}${drawer ? ' drawer-open' : ''}`} data-testid="map-view">
      {!near && sidebar}
      {!near && compact && drawer && <button className="mapv-shade" aria-label={t('mapClose')} onClick={() => setDrawer(false)} />}
      <div className="mapv-stage">
        <div
          ref={box}
          className={`mapv-viewport${placing ? ' placing' : hover ? ' over' : ''}`}
          tabIndex={0}
          role="application"
          aria-label="Mapa de Leonida. Setas movem, mais e menos mudam o zoom."
          onKeyDown={onKeyDown}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onContextMenu={e => {
            e.preventDefault();
            newMarkerAt(e.clientX, e.clientY);
          }}
          onPointerLeave={e => { if (e.pointerType === 'mouse') { setRegion(null); setHover(null); } }}
          data-testid="map-viewport"
        >
          <div className="mapv-layer" style={style}>
            <img src={`${base}/base.webp`} width={W} height={H} alt="" draggable={false} onLoad={e => edgeColor(e.currentTarget, box.current)} />
            {tiles.map(k => <img key={base + k.key} className="mapv-tile" src={`${base}/${k.key}.webp`} style={{ left: k.x, top: k.y, width: k.w + 1 / view.s, height: k.h + 1 / view.s }} alt="" draggable={false} onError={e => (e.currentTarget.hidden = true)} />)}
            {misty && fog && fog.covered.length > 0 && <Mist regions={pack.regions!.filter(r => fog.covered.includes(r.id))} w={W} h={H} />}
            {region && (
              <svg className="mapv-region" width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
                <path d={regionD} fillRule="evenodd" vectorEffect="non-scaling-stroke" />
              </svg>
            )}
            {pending && <span className="mapv-pin pending" style={{ left: pending.x, top: pending.y }}><Pin color={CUSTOM_COLOR} icon={CUSTOM_ICON} label="" size="100%" /></span>}
          </div>
          {showNames && size.w > 0 && (
            <div className="mapv-names" aria-hidden="true">
              {names.map(a => (
                <span key={a.id} className="mapv-name mapv-name-region" data-testid="map-region-name" style={{ left: view.x + a.x * view.s, top: view.y + a.y * view.s }}>{a.name}</span>
              ))}
            </div>
          )}
          <canvas ref={canvas} className="mapv-canvas" aria-hidden="true" />
          {player && <span className="mapv-player" style={{ left: view.x + player.x * view.s, top: view.y + player.y * view.s }} title={player.label}><i /></span>}
          <div ref={regionLabel} className={`mapv-region-label${region ? ' on' : ''}`} data-testid="map-region" aria-live="polite">
            {region ? localText(region.name, locale) : ''}
          </div>
        </div>
        {only && !near && !card && <div className="mapv-only"><strong>{ask?.title}: {visible.length} {visible.length === 1 ? 'ponto' : 'pontos'}</strong><button className="link" onClick={clearAsk}>Voltar aos meus filtros</button></div>}
        {!near && !only && !q && !categories.some(c => shownSet.has(c.id) && (counts[c.id]?.total ?? 0) > 0) && (
          <div className="mapv-pick" data-testid="map-pick">
            {t('mapPickCategories')}
          </div>
        )}
        {compact && !near && !card && <div className="mapv-tabs-top">{tabs}</div>}
        <div className="mapv-tools">
          {onNear && !(near && inApp) && (
            <button className="mapv-tool" data-tour="overlay" onClick={onNear} aria-pressed={near} aria-label={near ? 'Voltar ao mapa completo' : inApp ? 'Modo overlay' : 'O que tem por perto'} title={near ? 'Voltar ao mapa completo' : inApp ? 'Modo overlay: janela pequena por cima do jogo, com o que está perto' : 'Só o mais importante por perto'}>
              <Icon id="overlay" />
            </button>
          )}
          {compact && !near && (
            <button className="mapv-tool" onClick={() => setDrawer(d => !d)} aria-label={t('mapFilters')} title={t('mapFilters')} data-testid="map-drawer">
              <Icon id="filter" />
            </button>
          )}
          {!near && <button className="mapv-tool" onClick={() => setShowNames(v => !v)} aria-label={t('mapNamesToggle')} title={t('mapNamesToggle')} aria-pressed={showNames} data-testid="map-names-toggle">
            Aa
          </button>}
          <button className="mapv-tool" onClick={() => zoomBy(STEP)} aria-label={t('mapZoomIn')} title={t('mapZoomIn')}>
            <Icon id="plus" />
          </button>
          <button className="mapv-tool" onClick={() => zoomBy(-STEP)} aria-label={t('mapZoomOut')} title={t('mapZoomOut')}>
            <Icon id="minus" />
          </button>
          {player && (
            <button className="mapv-tool" onClick={() => (near ? goNear() : goTo(player.x, player.y))} aria-label={player.label} title={player.label}>
              <Icon id="me" />
            </button>
          )}
          {allowCustom && !near && (
            <button className="mapv-tool" onClick={() => setPlacing(v => !v)} aria-pressed={placing} aria-label="Marcar um ponto" title="Marcar um ponto ou enviar um local novo (ou clique com o botão direito)">
              <Icon id="pin" />
            </button>
          )}
          {!near && <button className="mapv-tool" onClick={fit} aria-label={t('mapFit')} title={t('mapFit')}>
            <Icon id="fit" />
          </button>}
        </div>
        {placing && <div className="mapv-hint">Clique no lugar que quer marcar.</div>}
        {card && !near && <div className="mapv-card-wrap">{card}</div>}
        {error && (
          <div className="mapv-error" role="alert">
            {error}
          </div>
        )}
      </div>
      {near && (
        <aside className="mapv-near">
          {card ?? <>
            <h2>{only ? ask?.title : anchor?.moved ? 'Perto do meio do mapa' : player ? 'Perto de onde você salvou' : 'Arraste o mapa até você'}</h2>
            {only ? <button className="link" onClick={clearAsk}>Ver tudo que está por perto</button> : player && !anchor?.moved && <p>Muda a cada vez que o jogo salva.</p>}
            <ul>
              {closest?.map(({ m, d, turn }) => (
                <li key={m.id}>
                  <button onClick={() => { goTo(m.x, m.y); setSelected(m.id); }}>
                    <Pin color={colors.get(m.category) ?? CUSTOM_COLOR} icon={icons.get(m.category)} shape={shapes.get(m.category)} label={catName2.get(m.category) ?? ''} size={26} />
                    <span><b>{localText(m.name, locale)}</b><small>{catName2.get(m.category)}</small></span>
                    <span className="num">{far(d)}<i style={{ transform: `rotate(${turn}deg)` }}><Icon id="arrow" /></i></span>
                  </button>
                </li>
              ))}
            </ul>
            {closest?.length === 0 && <p>Nada faltando aqui.</p>}
          </>}
        </aside>
      )}
    </div>
  );
}

/** A névoa sobre as regiões ainda cobertas: desenhada uma vez, pequena, e esticada com o mapa. */
function Mist({ regions, w, h }: { regions: MapRegion[]; w: number; h: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const K = 8;
  useEffect(() => {
    const c = ref.current!;
    const g = c.getContext('2d')!;
    // desenhada bem pequena e ampliada: as bordas ficam macias sem o filtro de desfoque, que o Safari não tem
    const tiny = document.createElement('canvas');
    tiny.width = w / 72;
    tiny.height = h / 72;
    const s = tiny.getContext('2d')!;
    s.scale(1 / 72, 1 / 72);
    s.fillStyle = 'rgba(226, 232, 238, 0.95)';
    for (const r of regions) s.fill(new Path2D(regionPath(r)), 'evenodd');
    c.width = w / K;
    c.height = h / K;
    g.imageSmoothingQuality = 'high';
    g.drawImage(tiny, 0, 0, c.width, c.height);
    g.scale(1 / K, 1 / K);
    // nuvens: manchas claras e escuras só dentro da névoa
    g.globalCompositeOperation = 'source-atop';
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 900; i++) {
      const [x, y, r] = [rnd() * w, rnd() * h, 160 + rnd() * 340];
      const cloud = g.createRadialGradient(x, y, 0, x, y, r);
      const c0 = i % 2 ? '255, 255, 255' : '150, 168, 186';
      cloud.addColorStop(0, `rgba(${c0}, 0.38)`);
      cloud.addColorStop(1, `rgba(${c0}, 0)`);
      g.fillStyle = cloud;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }, [regions.map(r => r.id).join(), w, h]);
  return <canvas ref={ref} className="mapv-mist" style={{ width: w, height: h }} aria-hidden="true" />;
}

const QUICK: Record<string, string> = { secret: 'Segredos', crime: 'Crime', collect: 'Coleções', activity: 'Atividades' };

function MarkerCard(props: {
  marker: MapMarker; color: string; icon?: string[]; shape?: string; category: string; region: string; done: boolean; note: string; t: T; locale: string; texts: MapTexts | null; canRemove: boolean;
  onClose(): void; onToggle(): void; onNote(text: string): void; onRemove(): void;
}) {
  const { marker: m, t, locale } = props;
  const { pack, zoom, go, bySave } = useCodex();
  const auto = bySave.spots.has(props.marker.id);
  const [note, setNote] = useState(props.note);
  useEffect(() => setNote(props.note), [props.note]);
  const description = markerDescription(m, locale, props.texts);
  const url = photoOf(pack, m);
  const links = useLinks(m);
  const name = localText(m.name, locale);
  return (
    <div className="mapv-card" data-testid="map-card">
      {url && <Photo url={url} alt={name} onClick={() => zoom(url)} />}
      <div className="mapv-card-head">
        <Pin color={props.color} icon={props.icon} shape={props.shape} label={props.category} size={32} />
        <div><strong data-testid="map-card-name">{name}</strong><small>{[...new Set([props.category, m.type, props.region])].filter(Boolean).join(', ')}</small></div>
        <button className="icon-btn" style={{ width: 32, height: 32 }} onClick={props.onClose} aria-label={t('mapClose')}><Icon id="close" /></button>
      </div>
      <CodeTag id={m.id} />
      {description && <p>{description}</p>}
      {links.length > 0 && <div className="mapv-links">{links.map((l, i) => <button key={`${l.page}/${l.id}`} className={`btn${i ? '' : ' main'}`} onClick={() => go(l.page, l.id)}><Icon id={l.page} /><span>Abrir {l.kind}: <b>{l.name}</b></span></button>)}</div>}
      <div className="row">
        <button className={`btn${props.done ? ' on' : links.length ? '' : ' main'}`} aria-pressed={props.done} disabled={auto} onClick={props.onToggle} data-testid="map-toggle-done">{props.done ? <><Icon id="check" />{auto ? 'Feito no seu save' : t('mapMarkedDone')}</> : t('mapMarkDone')}</button>
      </div>
      <textarea className="field" placeholder={t('mapNotePlaceholder')} aria-label={t('mapNotePlaceholder')} maxLength={MAX_NOTE} value={note} onChange={e => setNote(e.target.value)} onBlur={() => note !== props.note && props.onNote(note)} data-testid="map-note" />
      {props.canRemove ? (
        <div className="row"><button className="link" onClick={() => report('local', { nome: name, texto: description, x: Math.round(m.x), y: Math.round(m.y), região: props.region })}>Enviar para a comunidade</button><button className="link err" onClick={props.onRemove}>{t('mapRemoveMarker')}</button></div>
      ) : (
        <button className="link" onClick={() => report('erro', { onde: `Mapa: ${name}`, id: m.id, x: Math.round(m.x), y: Math.round(m.y) })}><Icon id="flag" /> Algo errado neste ponto? Relate</button>
      )}
    </div>
  );
}

function NewMarkerCard({ t, at, onCancel, onSave }: { t: T; at: { x: number; y: number; region: string }; onCancel(): void; onSave(name: string, description: string): void }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  return (
    <form className="mapv-card" data-testid="map-new-marker" onSubmit={e => { e.preventDefault(); if (name.trim()) onSave(name.trim(), description.trim()); }}>
      <h3>{t('mapNewMarker')}</h3>
      <input autoFocus className="field" placeholder={t('mapMarkerName')} aria-label={t('mapMarkerName')} maxLength={80} value={name} onChange={e => setName(e.target.value)} data-testid="map-new-name" />
      <textarea className="field" placeholder={t('mapMarkerDescription')} aria-label={t('mapMarkerDescription')} maxLength={MAX_NOTE} value={description} onChange={e => setDescription(e.target.value)} />
      <div className="row"><button className="btn main" type="submit" disabled={!name.trim()} data-testid="map-new-save">Guardar para mim</button><button className="btn" type="button" onClick={onCancel}>{t('cancel')}</button></div>
      <button className="link" type="button" disabled={!name.trim()} onClick={() => { report('local', { nome: name.trim(), texto: description.trim(), x: at.x, y: at.y, região: at.region }); onSave(name.trim(), description.trim()); }}>Guardar e enviar para a comunidade</button>
    </form>
  );
}

/**
 * Pinta o fundo do mapa com a cor da borda da imagem (o mar, no de Leonida): as faixas ao lado, quando a tela
 * tem outro formato que o mapa, parecem continuação dele em vez de cinza.
 */
function edgeColor(img: HTMLImageElement, el: HTMLElement | null) {
  if (!el) return;
  try {
    const c = document.createElement('canvas');
    c.width = c.height = 8;
    const g = c.getContext('2d', { willReadFrequently: true });
    if (!g) return;
    let r = 0, gr = 0, b = 0, n = 0;
    for (const [sx, sy] of [[0, 0], [img.naturalWidth - 4, 0], [0, img.naturalHeight - 4], [img.naturalWidth - 4, img.naturalHeight - 4], [0, img.naturalHeight / 2], [img.naturalWidth - 4, img.naturalHeight / 2]]) {
      g.clearRect(0, 0, 8, 8);
      g.drawImage(img, sx, sy, 4, 4, 0, 0, 8, 8);
      const d = g.getImageData(4, 4, 1, 1).data;
      if (d[3] < 200) continue;
      r += d[0]; gr += d[1]; b += d[2]; n++;
    }
    if (n) el.style.setProperty('--map-edge', `rgb(${Math.round(r / n)}, ${Math.round(gr / n)}, ${Math.round(b / n)})`);
  } catch {
    // imagem de outra origem: fica o fundo padrão
  }
}
