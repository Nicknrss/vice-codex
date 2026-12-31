/** Montador de armas: junta a foto da arma com a foto de cada peça, no lugar certo.
 *  As fotos são da gta.wiki e vêm de lá; public/data/guns só tem números (onde cada peça encaixa) e nomes de arquivo. */
import { lang } from './i18n';
import { useEffect, useState } from 'react';
import { image, wikiAt } from './api';
import { fillPaint, type Paint } from './paint';

interface Part { t: [number, number, number]; b: [number, number, number, number]; c: string; n?: string; d?: number; f?: string; same?: 1 }
export interface Kit { id: string; w: number; h: number; box: [number, number, number, number]; base: string; must?: string[]; patch?: { img: string; c: string }; parts: Record<string, Part>; areas: Record<string, string> }

/** Encaixes, na ordem em que as peças se sobrepõem. */
const ORDER = ['Frame', 'Receiver', 'Slide', 'Barrel', 'Handguard', 'Forend', 'Stock', 'Grip', 'PistolGrip', 'Trigger', 'Bolt', 'Magwell', 'Magazine', 'Saddle', 'IronSight', 'Handle', 'Foregrip', 'Light', 'Optic', 'Muzzle', 'Suppressor'];
export const SLOT_NAMES: Record<string, string> = {
  Suppressor: 'Silenciador', Muzzle: 'Boca do cano', Optic: 'Mira óptica', IronSight: 'Mira de ferro', Magazine: 'Pente', Barrel: 'Cano', Stock: 'Coronha', Foregrip: 'Empunhadura da frente', Light: 'Lanterna', Handguard: 'Guarda-mão', Forend: 'Telha', PistolGrip: 'Cabo', Grip: 'Cabo',
  Trigger: 'Gatilho', Bolt: 'Ferrolho', Slide: 'Ferrolho de cima', Receiver: 'Corpo', Frame: 'Armação', Magwell: 'Boca do pente', Saddle: 'Porta-cartuchos', Handle: 'Alça', body: 'Arma toda',
};
/** Só enfeitam a frente do cano: uma de cada vez. */
const TIP = ['Muzzle', 'Suppressor'];
export const slotOf = (key: string) => key.split('-')[0];
const SHOWN = Object.keys(SLOT_NAMES);
export const slotsOf = (kit: Kit) => [...new Set(Object.keys(kit.parts).map(slotOf))].sort((a, b) => SHOWN.indexOf(a) - SHOWN.indexOf(b));
export const partsOf = (kit: Kit, slot: string) => Object.keys(kit.parts).filter(k => slotOf(k) === slot);

const WORDS: [RegExp, string][] = [
  [/^Removed$/, 'Sem coronha'], [/^IntegratedOptic$/, 'Com mira embutida'], [/IntegralSuppressor/, ' com silenciador embutido'], [/^(\d+)Round/, '$1 tiros '], [/(\d)x(Fixed|Variable)Zoom/, '$1x'], [/39x/, ' 3-9x'], [/412x/, ' 4-12x'],
  [/MuzzleBrake/, ' freio de boca'], [/FlashHider/, ' quebra-chamas'], [/Compensator/, ' compensador'], [/Suppressor/, ' silenciador'], [/ThreadCap/, 'Tampa da rosca'], [/ModifiedChoke/, 'Choke modificado'],
  [/RedDot/, ' ponto vermelho'], [/Holo/, ' holográfica'], [/Micro$/, ' micro'], [/Ranger/, ' Ranger'], [/Handstop/, ' apoio de mão'], [/Compact/, ' compacta'], [/NightGlow/, 'Brilha no escuro'], [/Aftermarket/, 'Personalizada'], [/Folding/, 'Dobrável'], [/ShellHolder/, 'Porta-cartuchos'],
  [/CheekRiser/, 'Apoio de rosto'], [/Riser/, 'Elevada '], [/Padded/, 'Acolchoada '], [/Oversized/, 'Grande '], [/Carbine/, ' carabina'], [/Midlength/, ' média'], [/Pistol/, ' de pistola'], [/Short/, ' curto'], [/Long/, ' longo'], [/Heavy/, ' pesado'], [/Light/, ' leve'], [/Integral/, ' integral'], [/External/, ' externo'],
  [/Polymer/, ' polímero'], [/Wood/, ' madeira'], [/Metal/, ' metal'], [/Rubber/, 'Borracha'], [/Resin/, 'Resina'], [/Standard/, 'Padrão'], [/Classic/, 'Clássico'], [/Modern/, 'Moderno'], [/Military/, 'Militar'], [/Tactical/, ' tático'], [/Competition/, 'Competição'], [/Flared/, 'Alargada'], [/Vented/, 'Ventilado'], [/Straight/, 'Reto'], [/Modular/, 'Modular'], [/Bespoke/, 'Sob medida'],
];
/** 'Barrel-105inShort' vira '10,5″ curto'. */
export function labelOf(key: string): string {
  let s = key.slice(key.indexOf('-') + 1);
  s = s.replace(/^(\d+)in/, (_, n: string) => `${n === '105' || n === '125' || n === '145' || n === '165' || n === '225' || (n.length === 2 && n[1] === '5' && n !== '15') ? `${n.slice(0, -1)}${lang === 'pt-BR' ? ',' : '.'}5` : n}″ `);
  for (const [a, b] of WORDS) s = s.replace(a, b);
  s = s.replace(/(DeeverTech|StiffTip|AlphaDefense|VomFeuer)/, m => m.replace(/([a-z])([A-Z])/, '$1 $2')).replace(/\s+/g, ' ').trim();
  return s[0].toUpperCase() + s.slice(1);
}
/** A mesma peça na tabela de preços: '10.5″ Short' e '105inShort' dão no mesmo. */
export const bare = (s: string) => s.replace(/″/g, 'in').replace(/[^a-z0-9]/gi, '').toLowerCase();

const kits = new Map<string, Promise<Kit>>();
export function useKit(id: string | null): Kit | null {
  const [kit, setKit] = useState<Kit | null>(null);
  useEffect(() => {
    setKit(null);
    if (!id) return;
    let live = true;
    if (!kits.has(id)) kits.set(id, fetch(`${import.meta.env.BASE_URL}data/guns/${id}.json`).then(r => r.json()).then(k => ({ ...k, id })));
    kits.get(id)!.then(k => live && setKit(k), () => kits.delete(id));
    return () => { live = false; };
  }, [id]);
  return kit;
}

const fileOf = (kit: Kit, key: string) => kit.parts[key].f ?? `${kit.id}-GTAVI-${key}-Fitted.png`;
export const partUrl = (kit: Kit, key: string) => image(wikiAt(fileOf(kit, key), 960));
const pics = new Map<string, Promise<HTMLImageElement>>();
function pic(url: string): Promise<HTMLImageElement> {
  if (!pics.has(url)) pics.set(url, new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { pics.delete(url); no(new Error('A foto de uma peça não abriu. Confira a conexão.')); }; i.src = url; }));
  return pics.get(url)!;
}

/** Folga à esquerda, para o silenciador na ponta do cano mais longo. */
const PAD = 260;
/** As peças escolhidas mais as que elas exigem, na ordem de desenho. */
export function worn(kit: Kit, picks: Record<string, string>): string[] {
  const keys = Object.keys(kit.parts).filter(k => picks[slotOf(k)] === k.slice(slotOf(k).length + 1));
  for (const k of [...keys]) { const n = kit.parts[k].n; if (n && !keys.some(q => slotOf(q) === slotOf(n))) keys.push(n); }
  return keys.sort((a, b) => ORDER.indexOf(slotOf(a)) - ORDER.indexOf(slotOf(b)));
}
/** Tira do conjunto o que não convive com a peça nova. */
export function wear(picks: Record<string, string>, slot: string, part: string | null): Record<string, string> {
  const n = { ...picks };
  if (!part) delete n[slot]; else n[slot] = part;
  if (part && TIP.includes(slot)) for (const s of TIP) if (s !== slot) delete n[s];
  if (part && slot === 'Barrel' && part.includes('Suppressor')) for (const s of TIP) delete n[s];
  if (part && TIP.includes(slot) && n.Barrel?.includes('Suppressor')) delete n.Barrel;
  return n;
}

const sheet = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d')!; };
/** Monta a arma inteira. `paints`: pintura por área ('body' ou um encaixe). */
export async function drawGun(kit: Kit, picks: Record<string, string>, paints: Record<string, Paint>): Promise<HTMLCanvasElement> {
  const keys = worn(kit, picks);
  const need = [...new Set([kit.base, ...(kit.patch ? [kit.patch.img] : []), ...keys])];
  const got = Object.fromEntries(await Promise.all(need.map(async k => [k, await pic(partUrl(kit, k))] as const)));
  const W = kit.w + PAD;
  const g = sheet(W, kit.h);
  const tip = keys.reduce((n, k) => n + (kit.parts[k].d ?? 0), 0);
  const shift = (k: string) => PAD + (TIP.includes(slotOf(k)) ? tip : 0);
  const put = (k: string, dx: number) => { const [s, x, y] = kit.parts[k].t; const i = got[k]; g.drawImage(i, x + dx, y, 960 * s, (960 * s * i.naturalHeight) / i.naturalWidth); };
  /** Troca o que está dentro do recorte pela foto da peça. */
  const swap = (k: string, clip: string, dx: number) => {
    g.save(); g.translate(dx, 0); g.clip(new Path2D(clip), 'evenodd'); g.translate(-dx, 0);
    g.clearRect(0, 0, W, kit.h); put(k, dx); g.restore();
  };
  put(kit.base, PAD);
  if (kit.patch) swap(kit.patch.img, kit.patch.c, PAD);
  for (const k of keys) swap(k, kit.parts[k].c, shift(k));
  if (!Object.keys(paints).length) return g.canvas;

  const plainGun = sheet(W, kit.h);
  plainGun.drawImage(g.canvas, 0, 0);
  const erase = (c: CanvasRenderingContext2D, path: string, dx: number, op: GlobalCompositeOperation = 'destination-out') => { c.save(); c.globalCompositeOperation = op; c.translate(dx, 0); c.fill(new Path2D(path), 'evenodd'); c.restore(); };
  const areaOf = (s: string): [string, number] | null => { const k = keys.find(q => slotOf(q) === s); return k ? [kit.parts[k].c, shift(k)] : kit.areas[s] ? [kit.areas[s], PAD] : null; };
  for (const [area, paint] of Object.entries(paints)) {
    const p = sheet(W, kit.h);
    p.drawImage(plainGun.canvas, 0, 0);
    fillPaint(p, paint);
    if (area === 'body') {
      // a estampa cobre o metal: madeira, pente e acessórios guardam a própria cor
      if (!paint.everywhere) { if (kit.areas.wood) erase(p, kit.areas.wood, PAD); const m = areaOf('Magazine'); if (m) erase(p, ...m); }
      for (const k of keys) if (['Optic', 'Light', 'Foregrip', ...TIP].includes(slotOf(k))) erase(p, kit.parts[k].c, shift(k));
    } else {
      const m = areaOf(area);
      if (!m) continue;
      erase(p, ...m, 'destination-in');
    }
    g.drawImage(p.canvas, 0, 0);
  }
  return g.canvas;
}
/** O que cabe na tela, com a frente mais longa que o conjunto pode ter. */
export function frame(kit: Kit, picks: Record<string, string>): [number, number, number, number] {
  const keys = worn(kit, picks);
  const tip = keys.reduce((n, k) => n + (kit.parts[k].d ?? 0), 0);
  let [x0, y0, x1, y1] = [kit.box[0] + Math.min(0, tip), kit.box[1], kit.box[2], kit.box[3]];
  for (const k of keys) { const b = kit.parts[k].b; const dx = TIP.includes(slotOf(k)) ? tip : 0; x0 = Math.min(x0, b[0] + dx); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]); }
  return [Math.max(0, x0 + PAD - 24), Math.max(0, y0 - 24), Math.min(kit.w + PAD, x1 + PAD + 24), Math.min(kit.h, y1 + 24)];
}
