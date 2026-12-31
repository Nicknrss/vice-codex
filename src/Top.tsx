/** A barra de cima: uma ilha solta no centro, como a do VIceStation. Sai ao rolar para baixo e volta ao subir. */
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { inApp } from './api';
import { openNews } from './News';
import type { Look } from './pages/Settings';
import { areaOf, Icon, Logo, type PageId } from './ui';

/** Onze abas, cada uma com o seu ícone. As páginas parecidas dividem a mesma, e trocam no alto da página (AREAS). */
export const NAV: [PageId, string, string?][][] = [
  [['inicio', 'Início'], ['guia', 'Guia 100%'], ['mapa', 'Mapa']],
  [['missoes', 'Missões'], ['segredos', 'Segredos'], ['codigos', 'Códigos']],
  [['armas', 'Armas e carros'], ['conquistas', 'Conquistas']],
  [['comunidade', 'Comunidade'], ['busca', 'Busca'], ['save', 'Ajustes', 'settings']],
];

/** Escondida ao descer; de volta ao subir, no topo da página, com o mouse no alto da janela ou com o foco do teclado nela. */
function useAutoHide() {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let last = scrollY;
    let near = false;
    const busy = () => near || !!document.querySelector('.top :focus-visible');
    const onScroll = () => {
      if (scrollY < 60 || scrollY < last - 6) setHidden(false);
      else if (scrollY > last + 6) setHidden(!busy());
      last = scrollY;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const was = near;
      near = e.clientY <= (near ? 90 : 14);
      if (near) setHidden(false);
      else if (was && scrollY >= 60 && !busy()) setHidden(true);
    };
    const onFocus = () => busy() && setHidden(false);
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('pointermove', onMove);
    addEventListener('focusin', onFocus);
    return () => { removeEventListener('scroll', onScroll); removeEventListener('pointermove', onMove); removeEventListener('focusin', onFocus); };
  }, []);
  return hidden;
}

export function Top({ mini, onMini, page, go, percent, look, setLook, fresh }: { /** Janela pequena, por cima do jogo. */ mini: boolean; onMini(): void; fresh: boolean; page: PageId; go(p: PageId): void; percent: string | null; look: Look; setLook(l: Look): void }) {
  const hidden = useAutoHide();
  const nav = useRef<HTMLElement>(null);
  const mark = useRef<HTMLSpanElement>(null);
  useEffect(() => { document.documentElement.toggleAttribute('data-nav-hidden', hidden); }, [hidden]);
  // Do mais folgado ao mais apertado: ícone e nome, o mesmo mais junto, só ícones com o nome da aba aberta, só ícones.
  useLayoutEffect(() => {
    const el = nav.current!;
    const fit = () => {
      for (const fits of ['full', 'snug', 'icon', 'bare']) {
        el.dataset.fit = fits;
        const last = el.querySelector<HTMLElement>('button:last-of-type')!;
        if (last.offsetLeft + last.offsetWidth <= el.clientWidth) break;
      }
      // A marca vai até a aba aberta: a ponta da frente chega antes, a de trás vem atrás.
      const at = el.querySelector<HTMLElement>('[aria-current]');
      const m = mark.current!;
      m.hidden = !at;
      if (!at) return;
      const x = at.offsetLeft;
      m.dataset.to = x < parseFloat(m.style.left || '0') ? 'left' : 'right';
      Object.assign(m.style, { left: `${x}px`, right: `${el.clientWidth - x - at.offsetWidth}px` });
      el.scrollLeft = x - (el.clientWidth - at.offsetWidth) / 2;
    };
    fit();
    void document.fonts.ready.then(fit);
    const ro = new ResizeObserver(fit);
    ro.observe(el.parentElement!);
    return () => ro.disconnect();
  }, [page, percent, mini]);
  const dark = look.theme === 'dark';
  return (
    <header className="top">
      {mini ? (
        <div className="grip" data-tauri-drag-region title="Arraste para mover">
          <b>VIce Codex</b>{percent && <span className="num">{percent}</span>}
          <button className="icon-btn" aria-label="Voltar ao tamanho normal" title="Voltar ao tamanho normal" onClick={onMini}><Icon id="grow" /></button>
        </div>
      ) : <button className="brand" aria-label="VIce Codex, made by Nicknrss. Ir para o início" onClick={() => go('inicio')}><Logo /><small aria-hidden="true">Made by Nicknrss</small></button>}
      <nav ref={nav} aria-label="Páginas" onPointerMove={e => e.currentTarget.style.setProperty('--mx', `${e.clientX - e.currentTarget.getBoundingClientRect().left}px`)}>
        <span className="lamp" aria-hidden="true" />
        <span ref={mark} className="mark" aria-hidden="true" />
        {NAV.map((group, i) => (
          <Fragment key={i}>
            {i > 0 && <i aria-hidden="true" />}
            {group.map(([p, name, icon]) => (
              <button key={p} aria-current={p === (areaOf(page)?.[0][0] ?? page) ? 'page' : undefined} onClick={() => go(p)}><Icon id={icon ?? p} /><span>{name}</span></button>
            ))}
          </Fragment>
        ))}
      </nav>
      {!mini && <div className="tools">
        <button className={`save-tag${percent ? '' : ' off'}`} title={percent ? 'Acompanhando seu save' : 'Ligar seu save'} onClick={() => go('save')}>{percent ?? 'Ligar save'}</button>
        {inApp && <button className="icon-btn" aria-label="Modo overlay" title="Modo overlay: janela pequena por cima do jogo" onClick={onMini}><Icon id="overlay" /></button>}
        <button className={`icon-btn bell${fresh ? ' fresh' : ''}`} aria-label={fresh ? 'Novidades, ainda não vistas' : 'Novidades'} title="O que há de novo" onClick={openNews}><Icon id="bell" /></button>
        <button className="icon-btn" aria-label="Trocar entre claro e escuro" title="Trocar entre claro e escuro" onClick={() => setLook({ ...look, theme: dark ? 'light' : 'dark' })}><Icon id={dark ? 'sun' : 'moon'} /></button>
      </div>}
    </header>
  );
}
