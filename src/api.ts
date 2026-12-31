import { storedRead } from './handoff';
import { lang } from './i18n';
import { getVersion } from '@tauri-apps/api/app';
import { convertFileSrc, invoke, isTauri } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { open } from '@tauri-apps/plugin-dialog';
import { openUrl } from '@tauri-apps/plugin-opener';

/** De onde vem o progresso. */
export type Source = 'pc' | 'xbox' | 'ps5' | 'file' | 'manual';
export interface Settings { portDir: string | null; source: Source; file: string | null }
export interface Item { id: string; goal: number; done: number | null }
export interface Current {
  label: string;
  savedAt: number;
  percent: number;
  completion: { overall: number | null; story: number | null; items: Item[] };
  awards: string[] | null;
  position: [number, number] | null;
  /** Missões (pelo nome) e pontos do mapa que o save já dá por feitos. */
  finished: { missions: string[]; spots: string[]; weapons: string[]; events: string[]; tasks: string[];
    /** Espécie: 1 no compêndio, 2 caçada ou pescada, 4 vendida (somados). */
    animals: Record<string, number>; vehicles: string[]; tools: string[]; counts: Record<string, [number, number]>; decks: number | null };
  /** Áreas do mapa já reveladas e as regiões do map.json ainda na névoa. */
  fog: { areas: number; covered: string[] } | null;
}
export interface Slot { id: string; label: string; savedAt: number; percent: number | null; /** A pasta de onde veio, quando há mais de uma. */ port?: string | null }
export interface State {
  settings: Settings;
  station: { portDir: string | null; playSeconds: number | null; achievedAt: Record<string, string> } | null;
  portDir: string | null;
  /** Pastas de port achadas nos discos. */
  ports: string[];
  slots: Slot[];
  current: Current | null;
  currentSlot: string | null;
  unreadable: [string, string][];
  /** As metas e os números que o jogo pede, mesmo sem save. */
  goals: Item[];
}
/** Um passo do download do save do console; os nomes vêm de consoles/. */
export interface ConsoleStep {
  step: 'idle' | 'code' | 'find' | 'consoles' | 'pair' | 'power' | 'wait' | 'read' | 'pick' | 'decrypt' | 'done' | 'error';
  code?: string; url?: string; n?: number; of?: number; error?: string; detail?: string; name?: string; slots?: string[]; again?: boolean;
  consoles?: { host: string; name: string }[]; users?: { id: string; name: string }[];
}
export interface Update { version: string; notes: string; url: string; size: number; sha256: string; auto: boolean }

export const inApp = isTauri();
/** Aberto no celular, servido pelo app do PC (src-tauri/src/phone.rs). */
export const onPhone = !inApp && !!document.querySelector('meta[name="codex-phone"]');
/** Versão do site: sem PC por trás, tudo fica no aparelho. */
export const onSite = !inApp && !onPhone;
const PHONE_KEY = 'vice-codex-key';
if (onPhone) {
  const k = new URLSearchParams(location.search).get('k');
  if (k) {
    localStorage.setItem(PHONE_KEY, k);
    history.replaceState(null, '', location.pathname + location.hash); // a chave não fica no endereço
  }
}
/** Um pedido do celular ao app do PC. */
export async function pc(path: string, body?: unknown): Promise<Response> {
  const r = await fetch(`/api/${path}`, { headers: { 'X-Codex-Key': localStorage.getItem(PHONE_KEY) ?? '' }, ...(body !== undefined && { method: 'POST', body: JSON.stringify(body) }) });
  if (!r.ok) throw new Error(r.status === 403 ? 'Este celular não está mais ligado ao PC. Leia o QR code de novo.' : `O PC respondeu com erro ${r.status}.`);
  return r;
}
export interface PhoneInfo { url: string; qr: string }
export const phoneInfo = () => invoke<PhoneInfo | null>('phone_info');
export const phoneSet = (on: boolean) => invoke<PhoneInfo | null>('phone_set', { on });
export const getState = (): Promise<State> => (inApp ? invoke<State>('get_state') : onPhone ? pc('state').then(r => r.json()) : siteState());
/** No site: o save que a pessoa abriu neste navegador ou, sem ele, só as metas do jogo, para marcar à mão. */
const siteState = async (): Promise<State> => ({ settings: { portDir: null, source: 'manual', file: null }, station: null, portDir: null, ports: [], slots: [], current: storedRead(), currentSlot: null, unreadable: [], goals: await fetch(`${import.meta.env.BASE_URL}data/goals.json`).then(r => r.json()) });
export const searchSaves = () => invoke<State>('search_saves');
export const setSettings = (settings: Settings) => invoke<State>('set_settings', { settings });
export const onSavesChanged = (fn: () => void) => listen('saves-changed', fn);
export const pickFolder = () => open({ directory: true, title: 'Pasta do port' });
export const pickSave = () => open({ title: 'Arquivo de save do GTA VI' });
export const openLink = (url: string) => void (inApp ? openUrl(url) : window.open(url, '_blank', 'noopener'));
export const version = () => (inApp ? getVersion() : Promise.resolve('site'));

export const consoleStart = (which: 'xbox' | 'ps5', host?: string) => invoke<void>('console_start', { which, host: host ?? null });
export const consolePick = (user: string) => invoke<void>('console_pick', { user });
export const consoleCancel = () => invoke<void>('console_cancel');
export const consoleForget = (which: 'xbox' | 'ps5') => invoke<State>('console_forget', { which });
export const onConsole = (fn: (s: ConsoleStep) => void) => listen<ConsoleStep>('console', e => fn(e.payload));

/** O texto da versão traz um bloco por idioma: <!-- pt-BR --> … <!-- en --> … */
export const notesIn = (notes: string) => { const parts = notes.split(/<!-- (pt-BR|en) -->/); const i = parts.indexOf(lang); return i < 0 ? notes : parts[i + 1]; };
export const checkUpdate = () => invoke<Update | null>('check_update');
/** O Rust consulta o GitHub de novo antes de baixar: nada daqui decide o endereço. */
export const installUpdate = () => invoke<void>('install_update');

/** Um JSON da internet, pelo Rust, que só aceita os endereços conhecidos. */
export const fetchJson = async <T,>(url: string): Promise<T> => (inApp ? JSON.parse(await invoke<string>('fetch_text', { url })) : (await (onPhone ? pc(`text?url=${encodeURIComponent(url)}`) : fetch(url))).json());

/** A imagem passa pelo Rust, que baixa uma vez e guarda. No site, vai direto. */
export const image = (url: string) => (inApp ? convertFileSrc(url, 'codeximg') : url);
/** Miniatura de um arquivo da gta.wiki. */
export const wiki = (file: string, shown = 180) => {
  // a menor miniatura que ainda fica nítida nesta tela
  const need = shown * Math.min(devicePixelRatio || 1, 2);
  return wikiAt(file, [360, 640, 960, 1280].find(w => w >= need * 0.9) ?? 1280);
};
/** A miniatura com uma largura certa. */
export const wikiAt = (file: string, width: number) => { const f = encodeURIComponent(file.replace(/ /g, '_')); return `https://gta.wiki/images/thumb/${f}/${width}px-${f}`; };

/** Sem o jogo instalado (Mac, Linux, site), a arte de divulgação, como a gta.wiki a publica. */
const WIKI_ART = 'https://gta.wiki/images/thumb/GTAVI-Landscape-KeyArt-UltimateEdition.png/1280px-GTAVI-Landscape-KeyArt-UltimateEdition.png';
/** A arte do jogo instalado ou, sem ele, a da wiki. */
export async function gameArt(): Promise<string> {
  if (onSite) return WIKI_ART;
  const bytes = inApp ? await invoke<ArrayBuffer>('game_art') : await (await pc('art')).arrayBuffer();
  return bytes.byteLength ? URL.createObjectURL(new Blob([bytes])) : image(WIKI_ART);
}

/** A janela pequena, sempre por cima. Sem `on`, só diz como está. */
export const overlay = (on?: boolean) => (inApp ? invoke<boolean>('overlay', { on: on ?? null }) : Promise.resolve(on ?? false));
