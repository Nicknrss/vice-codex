import { listen } from '@tauri-apps/api/event';
import { invoke } from '@tauri-apps/api/core';
import { useCallback, useEffect, useState } from 'react';
import { inApp, onSite, pc } from './api';

/**
 * O que o jogador marca. No app e no celular fica com o PC (src-tauri/src/store.rs), e os dois veem o mesmo; no site,
 * no próprio navegador. Toda mudança é uma função: se o outro lado mudou antes, ela é refeita sobre a versão nova.
 */
type Doc = { rev: number; value: unknown };
const listeners = new Set<() => void>();
let docs: Record<string, Doc> = {};
const read = (key: string) => { try { const raw = localStorage.getItem(key); return raw ? (JSON.parse(raw) as unknown) : null; } catch { return null; } };
const fetchAll = () => (inApp ? invoke<typeof docs>('store_get') : pc('store').then(r => r.json() as Promise<typeof docs>));
const put = (key: string, rev: number, value: unknown) => (inApp ? invoke<[boolean, Doc]>('store_put', { key, rev, value }) : pc('store', { key, rev, value }).then(r => r.json() as Promise<[boolean, Doc]>));

let ready: Promise<void> | null = null;
const pull = async () => { docs = await fetchAll(); listeners.forEach(f => f()); };
const load = () => (ready ??= onSite ? Promise.resolve() : pull());
if (inApp) void listen('store-changed', () => void queue(pull));

let line: Promise<unknown> = Promise.resolve();
const queue = <T,>(job: () => Promise<T>) => { const next = line.then(job); line = next.catch(() => {}); return next; };

async function change<T>(key: string, base: (raw: unknown) => T, fn: (v: T) => T) {
  await load();
  for (let i = 0; i < 6; i++) {
    const now = docs[key] ?? { rev: 0, value: null };
    const [ok, doc] = await put(key, now.rev, fn(base(now.value)));
    docs = { ...docs, [key]: doc };
    if (ok) return;
  }
  throw new Error('Não deu para guardar a marcação.');
}

export function useShared<T extends object>(key: string, empty: () => T, clean: (raw: unknown) => T = r => r as T) {
  const [value, setValue] = useState<T>(() => { const raw = onSite ? read(key) : null; return raw ? clean(raw) : empty(); });
  useEffect(() => {
    if (onSite) return;
    const base = (raw: unknown) => (raw ? clean(raw) : empty());
    const sync = () => setValue(base(docs[key]?.value));
    listeners.add(sync);
    void load().then(async () => {
      // marcações de antes de existir o arquivo no PC
      const old = inApp && !docs[key] ? read(key) : null;
      if (old) await queue(() => change(key, base, () => clean(old)));
      sync();
    }, () => {});
    return () => void listeners.delete(sync);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const update = useCallback((fn: (v: T) => T) => {
    setValue(v => { const n = fn(v); if (onSite) localStorage.setItem(key, JSON.stringify(n)); return n; });
    if (!onSite) void queue(() => change(key, raw => (raw ? clean(raw) : empty()), fn)).catch(() => void pull().catch(() => {}));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return [value, update] as const;
}

/** No celular: pergunta ao PC se algo mudou, só com a tela à vista. */
export function watchPhone(onSaves: () => void) {
  let saves = 0;
  const ask = async () => {
    if (document.hidden) return;
    const p = (await (await pc('pulse')).json()) as { saves: number; docs: Record<string, number> };
    if (saves && p.saves !== saves) onSaves();
    saves = p.saves;
    if (Object.entries(p.docs).some(([k, rev]) => docs[k]?.rev !== rev)) await queue(pull);
  };
  const run = () => void ask().catch(() => {});
  const timer = setInterval(run, 4000);
  document.addEventListener('visibilitychange', run);
  return () => { clearInterval(timer); document.removeEventListener('visibilitychange', run); };
}
