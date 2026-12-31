import { useEffect, useState } from 'react';
import { translated } from './i18n';

export interface Variant { name: string; stats: number[] | null; store?: string; area?: string; price?: number; at?: string[]; where?: string; base?: string }
export interface Weapon { name: string; stats: number[]; fire: string; caliber: string; mag: number | null; price: number | null; image: string | null; stores: [string, string][]; parts: [string, string, number | null, string][]; variants: Variant[] }
export interface Arsenal { classes: { id: string; name: string; weapons: Weapon[] }[]; melee: { name: string; image: string }[]; meleeVariants: Variant[] }
export interface VehicleClass { name: string; vehicles: { name: string; image: string; at?: string[]; where?: string; traffic?: 1; /** Do WAiNK. */ specialist?: string; /** Sugestão nossa. */ style?: string; waink?: { access?: string; security?: string; tracker?: string; register?: number }; bike?: true; stats?: number[] }[] }
/** Missões de cada ícone do mapa, e onde cada missão começa. */
export interface MapLinks { missions: Record<string, string[]>; start: Record<string, string> }
export interface Animal { id: string; name: string; pt: string; habitat?: string; weapon?: string; kind?: string; size?: string; image?: string; at?: string[]; note?: string; rank?: 'lendário' | 'raro' }
export interface AnimalClass { name: string; animals: Animal[] }
export interface Chapter { name: string; missions: { name: string; giver: string; image?: string; where: string; steps: string[]; tip?: string; story: string; after?: string[]; opens?: string[]; /** Opcional. */ side?: 1 }[] }

const cache = new Map<string, unknown>();
/** Um dos JSON de public/data, lido uma vez só. */
export function useData<T>(name: 'weapons' | 'vehicles' | 'animals' | 'missions' | 'real' | 'links'): T | null {
  const [data, setData] = useState(() => (cache.get(name) as T) ?? null);
  useEffect(() => {
    if (!data) void fetch(`${import.meta.env.BASE_URL}data/${name}.json`).then(r => r.json()).then(raw => { const d = translated(raw) as NonNullable<T>; cache.set(name, d); setData(d); });
  }, [name, data]);
  return data;
}
