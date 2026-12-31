/** O que um ícone do mapa abre: a missão, o segredo, a arma, o veículo ou o guia dele. */
import { weaponId } from './arms';
import { useData, type AnimalClass, type Arsenal, type MapLinks, type VehicleClass } from './data';
import type { MapMarker } from './shared/map';
import { guideOf } from './spots';
import type { PageId } from './ui';

export interface Link { page: PageId; id?: string; kind: string; name: string }
export function useLinks(m: MapMarker): Link[] {
  const missions = useData<MapLinks>('links')?.missions[m.id];
  const vehicles = useData<VehicleClass[]>('vehicles');
  const arsenal = useData<Arsenal>('weapons');
  const animals = useData<AnimalClass[]>('animals');
  const out: Link[] = [];
  const guide = guideOf(m);
  if (guide?.page === 'segredos') out.push({ page: 'segredos', id: guide.id, kind: guide.line ? 'a missão' : 'o segredo', name: guide.title });
  for (const name of missions ?? []) out.push({ page: 'missoes', id: name, kind: 'a missão', name });
  if (m.category === 'weapon') {
    const w = arsenal?.classes.flatMap(c => c.weapons).find(x => x.variants.some(v => v.at?.includes(m.id)));
    if (w) out.push({ page: 'armas', id: weaponId(w.name), kind: 'a arma', name: w.name });
  }
  if (m.category === 'vehicle') for (const v of vehicles?.flatMap(c => c.vehicles).filter(x => x.at?.includes(m.id)).slice(0, 2) ?? []) out.push({ page: 'carros', id: v.name, kind: 'o veículo', name: v.name });
  if (m.type === 'Oficina de modificações') out.push({ page: 'carros', kind: 'a aba', name: 'Carros' });
  const beast = m.category === 'hunting' && animals?.flatMap(c => c.animals).find(a => a.at?.includes(m.id));
  if (guide?.page === 'guia') out.push({ page: 'guia', id: guide.id, kind: 'o guia', name: beast ? beast.pt : guide.title });
  return out;
}
