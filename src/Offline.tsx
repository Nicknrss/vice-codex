/** O site sem internet: public/sw.js guarda o guia na primeira visita, e o mapa inteiro quando a pessoa pede. */
import { useEffect, useState } from 'react';
import { onSite } from './api';
import { Icon } from './ui';

/** Aviso discreto quando a internet cai. */
export function Offline() {
  const [off, setOff] = useState(!navigator.onLine);
  useEffect(() => { const f = () => setOff(!navigator.onLine); addEventListener('online', f); addEventListener('offline', f); return () => { removeEventListener('online', f); removeEventListener('offline', f); }; }, []);
  return onSite && off ? <p className="off-tag" role="status"><Icon id="offline" />Sem internet: o guia e suas marcações continuam aqui.</p> : null;
}

const MAP = 'vice-codex-map-files';
export function OfflineBox() {
  const [n, setN] = useState<[number, number] | null>(null);
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle');
  const ready = 'serviceWorker' in navigator && 'caches' in window;
  const tiles = () => fetch(`${import.meta.env.BASE_URL}map/tiles.json`).then(r => r.json() as Promise<string[]>);
  useEffect(() => { if (ready) void Promise.all([tiles(), caches.open(MAP).then(c => c.keys())]).then(([all, have]) => { if (have.length >= all.length) setState('done'); }, () => {}); }, [ready]);
  const save = async () => {
    setState('busy');
    try {
      const all = await tiles(), cache = await caches.open(MAP);
      let at = 0, ok = 0;
      const worker = async () => { while (at < all.length) { const url = new URL(all[at++], location.href).href; if (!(await cache.match(url))) await cache.add(url); setN([++ok, all.length]); } };
      await Promise.all([1, 2, 3, 4, 5, 6].map(worker));
      void navigator.storage?.persist?.();
      setState('done');
    } catch { setState('error'); }
  };
  return (
    <article className="box"><h2>Sem internet</h2>
      <p>Depois da primeira visita, o guia, as missões, os códigos e o que você marcou abrem sem internet. As fotos precisam de conexão.</p>
      {!ready ? <p className="soft">Este navegador não deixa guardar o site.</p> : state === 'done' ? <p className="proof"><Icon id="check" />O mapa inteiro está guardado neste aparelho.</p> : <button className="btn" style={{ justifySelf: 'start' }} disabled={state === 'busy'} onClick={() => void save()}>{state === 'busy' ? `Guardando… ${n ? Math.round((n[0] / n[1]) * 100) : 0}%` : 'Guardar o mapa inteiro (39 MB)'}</button>}
      {state === 'error' && <p className="err">A internet caiu ou falta espaço. O que já veio está guardado: tente de novo para continuar.</p>}
      <p className="soft">No celular, use “Adicionar à tela de início” no menu do navegador e abra como um app.</p>
    </article>
  );
}
