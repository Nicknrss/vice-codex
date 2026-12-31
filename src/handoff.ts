/**
 * O progresso fora do app: o save lido no navegador e o que vem do app do PC. Tudo fica no aparelho; o endereço
 * que leva o progresso usa a parte depois do #, que o navegador não envia ao site.
 */
import { invoke } from '@tauri-apps/api/core';
import type { Current, State } from './api';

const READ = 'vice-codex-read';
const DOCS = ['vice-codex-map', 'vice-codex-checks', 'vice-codex-manual', 'vice-codex-builds'] as const;
type Docs = Partial<Record<(typeof DOCS)[number], Record<string, unknown>>>;
export interface Pack { v: 1; read: Current | null; docs: Docs }
export const SITE = 'https://vicecodex.github.io/';

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const texts = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.length < 200).slice(0, 20000) : []);
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
/** Só os campos conhecidos, do tipo certo: o endereço pode ter vindo de qualquer lugar. */
export function cleanRead(v: unknown): Current | null {
  if (!isObj(v) || !isObj(v.completion) || !Array.isArray(v.completion.items) || !isObj(v.finished)) return null;
  const f = v.finished, c = v.completion, orNull = (x: unknown) => (typeof x === 'number' ? num(x) : null);
  return {
    label: typeof v.label === 'string' ? v.label.slice(0, 200) : '', savedAt: num(v.savedAt), percent: num(v.percent),
    completion: { overall: orNull(c.overall), story: orNull(c.story), items: (c.items as unknown[]).filter(isObj).slice(0, 200).map(i => ({ id: String(i.id), goal: num(i.goal), done: orNull(i.done) })) },
    awards: Array.isArray(v.awards) ? texts(v.awards) : null,
    position: Array.isArray(v.position) && v.position.length === 2 ? [num(v.position[0]), num(v.position[1])] : null,
    finished: {
      missions: texts(f.missions), spots: texts(f.spots), weapons: texts(f.weapons), events: texts(f.events), tasks: texts(f.tasks), vehicles: texts(f.vehicles), tools: texts(f.tools),
      animals: Object.fromEntries(Object.entries(isObj(f.animals) ? f.animals : {}).map(([k, n]) => [k, num(n)])),
      counts: Object.fromEntries(Object.entries(isObj(f.counts) ? f.counts : {}).filter(([, n]) => Array.isArray(n)).map(([k, n]) => [k, [num((n as unknown[])[0]), num((n as unknown[])[1])] as [number, number]])),
      decks: orNull(f.decks),
    },
    fog: isObj(v.fog) ? { areas: num(v.fog.areas), covered: texts(v.fog.covered) } : null,
  };
}

const stored = (key: string): unknown => { try { return JSON.parse(localStorage.getItem(key) ?? 'null'); } catch { return null; } };
/** O save que este navegador já leu. */
export const storedRead = () => cleanRead(stored(READ));
export const keepRead = (r: Current | null) => (r ? localStorage.setItem(READ, JSON.stringify(r)) : localStorage.removeItem(READ));

/** Junta o que veio com o que já estava aqui: nenhuma marcação é perdida. */
export function keepPack(p: Pack) {
  const old = storedRead();
  if (p.read && (!old || p.read.savedAt >= old.savedAt)) keepRead(p.read);
  for (const key of DOCS) {
    const now = stored(key), from = p.docs[key];
    if (!isObj(from)) continue;
    const base = isObj(now) ? now : {};
    const both = (k: string) => ({ ...(isObj(base[k]) ? base[k] : {}), ...(isObj(from[k]) ? from[k] : {}) });
    const list = (v: unknown) => (Array.isArray(v) ? v.filter(isObj) : []);
    const custom = [...list(base.custom), ...list(from.custom)];
    localStorage.setItem(key, JSON.stringify(key === 'vice-codex-map' ? { done: both('done'), notes: both('notes'), custom: custom.filter((m, i) => custom.findIndex(x => x.id === m.id) === i) } : { ...base, ...from }));
  }
}

const cleanPack = (v: unknown): Pack | null => (isObj(v) && v.v === 1 && isObj(v.docs) ? { v: 1, read: cleanRead(v.read), docs: Object.fromEntries(DOCS.filter(k => isObj((v.docs as Record<string, unknown>)[k])).map(k => [k, (v.docs as Record<string, unknown>)[k]])) as Docs } : null);

const MAX = 16 << 20;
async function through(bytes: Uint8Array, t: CompressionStream | DecompressionStream) {
  const reader = new Blob([bytes as BlobPart]).stream().pipeThrough(t as unknown as ReadableWritablePair<Uint8Array, Uint8Array>).getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > MAX) throw new Error('Este progresso é grande demais.');
    parts.push(value);
  }
  return new Uint8Array(await new Blob(parts as BlobPart[]).arrayBuffer());
}
export async function encode(p: Pack) {
  const b = await through(new TextEncoder().encode(JSON.stringify(p)), new CompressionStream('deflate-raw'));
  let s = '';
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export async function decode(s: string): Promise<Pack | null> {
  try {
    const raw = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
    return cleanPack(JSON.parse(new TextDecoder().decode(await through(Uint8Array.from(raw, c => c.charCodeAt(0)), new DecompressionStream('deflate-raw')))));
  } catch { return null; }
}

let incoming: string | null = null;
/** Chegou do app com o progresso: guarda e limpa o endereço, para não ficar no histórico. */
export function catchHandoff() {
  const m = /^#\/trazer\/([\w-]+)$/.exec(location.hash);
  if (!m) return;
  incoming = m[1];
  history.replaceState(null, '', `${location.pathname}#/inicio`);
}
export const arrived = async () => { const s = incoming; incoming = null; return s ? decode(s) : null; };

/** Tudo o que esta tela sabe, para levar a outra. */
export const packOf = (state: State, docs: Docs): Pack => ({ v: 1, read: state.current, docs });
export const toSite = async (p: Pack, inApp: boolean) => { const data = await encode(p); if (inApp) await invoke<void>('take_to_site', { data }); else location.href = `${SITE}#/trazer/${data}`; };
export function toFile(p: Pack) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(p)], { type: 'application/json' }));
  a.download = 'vice-codex-progresso.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

type Reader = { memory: WebAssembly.Memory; room(n: number): number; read(at: number, n: number): bigint };
let reader: Promise<Reader> | null = null;
const load = () => (reader ??= fetch(`${import.meta.env.BASE_URL}save.wasm`).then(r => { if (!r.ok) throw new Error('O leitor de saves não carregou. Confira a internet e tente de novo.'); return r.arrayBuffer(); }).then(b => WebAssembly.instantiate(b, {})).then(w => w.instance.exports as unknown as Reader).catch(e => { reader = null; throw e; }));
async function readSave(bytes: Uint8Array): Promise<Current> {
  const w = await load();
  const at = w.room(bytes.length);
  new Uint8Array(w.memory.buffer, at, bytes.length).set(bytes);
  let out: { ok?: unknown; err?: string };
  try {
    const n = BigInt.asUintN(64, w.read(at, bytes.length));
    out = JSON.parse(new TextDecoder().decode(new Uint8Array(w.memory.buffer, Number(n >> 32n), Number(n & 0xffffffffn))));
  } catch { reader = null; throw new Error('Este save está danificado ou veio de uma versão que o Codex ainda não conhece.'); }
  const read = cleanRead(out.ok);
  if (!read) throw new Error(out.err ?? 'não é um save de história');
  return read;
}

/** Dos arquivos escolhidos (um save, uma pasta inteira ou um progresso guardado), usa o save de história mais novo. */
export async function useFiles(files: File[]): Promise<Pack> {
  const saves: { file: File; when: number }[] = [];
  for (const file of files) {
    if (file.size < 368 || file.size > 64 << 20) continue;
    const head = new Uint8Array(await file.slice(0, 40).arrayBuffer());
    const magic = String.fromCharCode(...head.subarray(0, 4));
    if (magic === 'ASAV') saves.push({ file, when: Number(new DataView(head.buffer).getBigUint64(32, true)) });
    else if (magic === 'JSAV') saves.push({ file, when: file.lastModified / 1000 });
    else if (head[0] === 0x7b && files.length === 1) { const p = cleanPack(JSON.parse(await file.text().catch(() => 'null'))); if (p) return p; }
  }
  if (!saves.length) throw new Error('Não achei nenhum save do GTA VI no que você escolheu.');
  let why: unknown;
  for (const s of saves.sort((a, b) => b.when - a.when).slice(0, 12)) {
    try { const read = await readSave(new Uint8Array(await s.file.arrayBuffer())); return { v: 1, read: { ...read, savedAt: read.savedAt || Math.round(s.when) }, docs: {} }; } catch (e) { why ??= e; }
  }
  throw why;
}
