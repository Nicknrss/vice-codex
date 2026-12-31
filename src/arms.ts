import { LOCALE, money } from './strings';
import { plain } from './ui';

/** O que as páginas de armas têm em comum. */
export const LABELS = ['Dano', 'Precisão', 'Manejo', 'Alcance'];
export const fmt = (n: number) => n.toLocaleString(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const usd = (n: number | null | undefined) => (n == null ? 'não vende' : money(n));
export const weaponId = (name: string) => plain(name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const GROUP: Record<string, string> = { Barrels: 'Cano', Bolts: 'Ferrolho', Foregrips: 'Empunhadura', 'Iron Sights': 'Mira de ferro', Lights: 'Lanterna', Magazines: 'Pente', Optics: 'Mira óptica', Stocks: 'Coronha', Suppressors: 'Silenciador' };
const EFFECT: [RegExp, string][] = [[/Accuracy/g, 'Precisão'], [/Handling/g, 'Manejo'], [/Range/g, 'Alcance'], [/Standard .*/g, 'Peça de fábrica'], [/CLOSE RANGE/g, 'Curta distância'], [/MID RANGE/g, 'Média distância'], [/Magazine size/g, 'Tiros:'], [/Toggled while aiming/g, 'Liga ao mirar'], [/Slight zoom.*/g, 'Leve aproximação sem luneta'], [/(\d)\.(\d)/g, '$1,$2']];
export const effect = (s: string) => EFFECT.reduce((t, [a, b]) => t.replace(a, b), s);
export const delta = (s: string) => ['Damage', 'Accuracy', 'Handling', 'Range'].map(k => +(s.match(new RegExp(`${k} ([+-][\\d.]+)`))?.[1] ?? 0));
