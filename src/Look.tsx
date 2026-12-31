/** Idioma e aparência: o menu do topo e a página Preferências usam as mesmas escolhas. */
import { useEffect, useRef, useState } from 'react';
import { lang, LANGS, setLang } from './i18n';
import { Icon } from './ui';

export interface Look { palette: string; theme: 'dark' | 'light' }
/** Cada tema é um lugar ou uma hora de Leonida. As cores ficam em styles.css; aqui, as da amostra: fundo, destaque e segunda cor. */
export const PALETTES = [
  ['sunset', 'Pôr do sol', '#261731', '#ff6b9d', '#ff9a56'],
  ['laranja', 'Ocean Drive', '#32191f', '#ff9a56', '#ff6b9d'],
  ['neon', 'Noite em Vice Beach', '#141a33', '#4fd8eb', '#ff6b9d'],
  ['vice86', 'Vice City 1986', '#2a1140', '#ff62c5', '#66e3f2'],
  ['palmeira', 'Grassrivers', '#15281f', '#8fe08a', '#ff9a56'],
  ['keys', 'Leonida Keys', '#0b3036', '#ff8a70', '#63dcc8'],
  ['gellhorn', 'Port Gellhorn', '#2a211d', '#ff7a5c', '#e0b98c'],
] as const;

export function Looks({ look, setLook }: { look: Look; setLook(l: Look): void }) {
  return (
    <>
      <div className="row"><button className="chip" aria-pressed={look.theme === 'dark'} onClick={() => setLook({ ...look, theme: 'dark' })}>Escuro</button><button className="chip" aria-pressed={look.theme === 'light'} onClick={() => setLook({ ...look, theme: 'light' })}>Claro</button></div>
      <div className="looks" role="radiogroup" aria-label="Tema">{PALETTES.map(([id, name, bg, a, b]) => (
        <button key={id} role="radio" aria-checked={look.palette === id} className="look" onClick={() => setLook({ ...look, palette: id })}>
          <svg viewBox="0 0 60 36" aria-hidden="true"><rect width="60" height="36" fill={bg} /><circle cx="30" cy="25" r="11" fill={b} /><path d="M0 25h60v11H0z" fill={bg} /><path d="M12 27h36M18 31h24" stroke={a} strokeWidth="2.4" strokeLinecap="round" /></svg><span>{name}</span>
        </button>
      ))}</div>
    </>
  );
}
export const Langs = () => <div className="row" role="group" aria-label="Idioma">{LANGS.map(([id, name]) => <button key={id} lang={id} className="chip" aria-pressed={lang === id} onClick={() => lang !== id && setLang(id)}>{name}</button>)}</div>;

/** O botão do topo: diz o idioma em uso e abre as escolhas. */
export function LookMenu(p: { look: Look; setLook(l: Look): void }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const out = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); box.current?.querySelector('button')?.focus(); } };
    addEventListener('pointerdown', out);
    addEventListener('keydown', esc);
    return () => { removeEventListener('pointerdown', out); removeEventListener('keydown', esc); };
  }, [open]);
  return (
    <div className="look-menu" ref={box}>
      <button className="icon-btn lang-btn" aria-label="Idioma e aparência" title="Idioma e aparência" aria-expanded={open} onClick={() => setOpen(!open)}><Icon id="globe" /><b>{lang.slice(0, 2).toUpperCase()}</b></button>
      {open && <div className="look-pop"><h3>Idioma</h3><Langs /><h3>Aparência</h3><Looks {...p} /></div>}
    </div>
  );
}
