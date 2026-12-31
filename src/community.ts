import { fetchJson } from './api';
import type { MapMarker, MapPack } from './shared/map';

/** community/content.json: o que os jogadores mandaram e o autor aprovou. O app lê direto do GitHub, sem precisar de versão nova. */
export interface Community {
  v: 1;
  notices: { title: string; text: string; url?: string }[];
  guides: { title: string; author: string; text: string; steps?: string[]; url?: string }[];
  places: (Pick<MapMarker, 'id' | 'category' | 'x' | 'y'> & { name: string; description?: string; author?: string })[];
  /** Correções de marcadores que já existem. */
  fixes: { id: string; remove?: boolean; x?: number; y?: number; name?: string; description?: string }[];
}
const URL_ = 'https://raw.githubusercontent.com/Nicknrss/vice-codex/main/community/content.json';
export const loadCommunity = async (): Promise<Community | null> => {
  const c = await fetchJson<Community>(URL_).catch(() => null);
  return c?.v === 1 && [c.notices, c.guides, c.places, c.fixes].every(Array.isArray) ? c : null;
};
export function withCommunity(pack: MapPack, c: Community | null): MapPack {
  if (!c) return pack;
  const cats = new Set(pack.categories.map(x => x.id));
  const fixes = new Map(c.fixes.map(f => [f.id, f]));
  const fixed = pack.markers.filter(m => !fixes.get(m.id)?.remove).map(m => { const f = fixes.get(m.id); return f ? { ...m, ...(f.x != null && { x: f.x }), ...(f.y != null && { y: f.y }), ...(f.name && { name: f.name }), ...(f.description && { description: f.description }) } : m; });
  const known = new Set(fixed.map(m => m.id));
  return { ...pack, markers: [...fixed, ...c.places.filter(p => cats.has(p.category) && Number.isFinite(p.x) && Number.isFinite(p.y) && !known.has(p.id)).map(({ author, ...p }) => ({ ...p, type: author ? `Enviado por ${author}` : 'Enviado pela comunidade' }))] };
}
