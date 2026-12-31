/** O idioma da tela. O código é escrito em português; na montagem, tools/i18n.mjs põe __T e __J em volta das frases. */
import { createElement, Fragment, type ReactNode } from 'react';

/** Um idioma novo: src/i18n/<código>.json, public/map/text-<código>.json (tools/map_text.py) e uma linha aqui. */
export const LANGS = [['pt-BR', 'Português'], ['en', 'English']] as const;
export type Lang = (typeof LANGS)[number][0];
const KEY = 'vice-codex-lang';

const stored = localStorage.getItem(KEY);
/** ?lang=pt e ?lang=en são os endereços que os buscadores conhecem (public/sitemap.xml). */
const asked = new URLSearchParams(location.search).get('lang');
const fromUrl = asked && LANGS.find(l => l[0].toLowerCase().startsWith(asked.toLowerCase()))?.[0];
export const lang: Lang = fromUrl || LANGS.find(l => l[0] === stored)?.[0] || (navigator.languages.some(l => /^pt\b/i.test(l)) ? 'pt-BR' : 'en');
/** As listas são montadas ao abrir: trocar de idioma abre a página de novo, no mesmo lugar. */
export const setLang = (l: Lang) => { localStorage.setItem(KEY, l); if (!asked) return location.reload(); const u = new URL(location.href); u.searchParams.delete('lang'); location.replace(u); };

let words: Record<string, string> = {};
export async function loadWords() {
  document.documentElement.lang = lang;
  if (lang !== 'pt-BR') words = (await import(`./i18n/${lang}.json`)).default;
}

const fill = (s: string, vars?: unknown[]) => (vars ? s.replace(/\{(\d+)\}/g, (_, i) => String(vars[+i] ?? '')) : s);
export const __T = (key: string, vars?: unknown[]) => fill(words[key] ?? key, vars);
/** Dentro do JSX as contas podem ser elementos. */
export const __J = (key: string, vars?: ReactNode[]) => (vars ? createElement(Fragment, null, ...(words[key] ?? key).split(/\{(\d+)\}/).map((x, i) => (i % 2 ? vars[+x] : x))) : (words[key] ?? key));
/** Uma frase que só se conhece com o app aberto, como um erro. */
export const say = (text: unknown) => { const s = String(text).replace(/^Error: /, ''); return words[s] ?? s; };

/** Campos que são endereço, arquivo ou nome de busca, e não texto. */
const FIXED = new Set(['id', 'image', 'file', 'photo', 'photos', 'by', 'page', 'licence', 'at', 'icon', 'to', 'url', 'version']);
const GENERATION: Record<Exclude<Lang, 'pt-BR'>, (n: number) => string> = { en: n => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')} generation` };
/** Os textos de um JSON do Codex, no idioma da tela. */
export function translated<T>(v: T, field = ''): T {
  if (lang === 'pt-BR' || FIXED.has(field)) return v;
  if (typeof v === 'string') return (words[v] ?? v.replace(/(\d+)ª geração/g, (_, n) => GENERATION[lang as 'en'](+n))) as T;
  if (Array.isArray(v)) return v.map(x => translated(x, field)) as T;
  // os animais já trazem o nome do jogo
  if (v && typeof v === 'object' && 'pt' in v && 'name' in v) v = { ...v, pt: v.name };
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, translated(x, k)])) as T;
  return v;
}
