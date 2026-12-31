/** O passeio: vai às páginas de verdade, acende cada parte e explica. Abre na primeira vez e pode ser refeito em Configurações. */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { onSite } from './api';
import { Icon, type PageId } from './ui';

interface Step { page: PageId; id?: string; at?: string; /** Clica nisto quando o alvo ainda não está na tela. */ via?: string; title: string; text: string }
const CHAPTERS: { name: string; steps: Step[] }[] = [
  { name: 'Começo', steps: [
    { page: 'inicio', title: 'Bem-vindo a Leonida', text: 'Um minuto de passeio e você sabe usar tudo. Dá para pular quando quiser e refazer depois em Ajustes.' },
    { page: 'inicio', at: '.top nav', title: 'Tudo fica aqui em cima', text: 'A barra some quando você desce a página e volta quando você sobe. No canto esquerdo, o logo leva sempre para o Início.' },
    { page: 'inicio', at: '.top .tools', title: 'Seu progresso', text: 'O primeiro botão mostra quanto do jogo você fez e abre o seu save.' },
    { page: 'busca', at: '.search-box', title: 'Procure qualquer coisa', text: 'Missão, personagem, animal, loja, arma, código: escreva em português ou no nome original.' },
  ] },
  { name: 'Seu save', steps: [
    { page: 'save', at: '.live, .ways, .page .note', title: onSite ? 'Traga o seu save' : 'Ligue o save uma vez', text: onSite ? 'Escolha a pasta do save e o Codex marca o que você já fez. Ele é lido aqui mesmo, sem sair do aparelho. Sem save, marque à mão.' : 'No PC ele costuma achar sozinho. Xbox e PS5 também dão. Salvou no jogo, atualizou aqui. O Codex só lê: nunca mexe no save.' },
  ] },
  { name: 'Os 100%', steps: [
    { page: 'guia', at: '.areas', title: 'O que falta para os 100%', text: 'Cada quadro é uma meta. Clique para ver o passo a passo, as fotos e só os lugares que ainda faltam.' },
    { page: 'missoes', at: '.missions', title: 'Missões por capítulo', text: 'Clique em uma para ver onde começa, os passos e o que ela libera. O fim fica atrás de um aviso de spoiler.' },
    { page: 'conquistas', at: '.awards', title: 'Conquistas', text: 'Clique em uma para ver como ela sai e quanto você já fez.' },
  ] },
  { name: 'Mapa', steps: [
    { page: 'mapa', at: '.mapv-side', title: 'Escolha o que ver', text: 'Ligue e desligue cada tipo de lugar. As abas Tudo, Faltam e Feitos limpam o mapa.' },
    { page: 'mapa', at: '[data-tour=overlay]', title: 'O que tem por perto', text: onSite ? 'Este botão deixa só o mais importante em volta, com a distância. No app, ele vira uma janela pequena que fica por cima do jogo.' : 'Este botão deixa só o mais importante em volta, com a distância. No PC, o app vira uma janela pequena que fica por cima do jogo.' },
    { page: 'mapa', at: '.mapv-tools', title: 'Chegue mais perto', text: 'Use a roda do mouse ou estes botões. Clique em um ícone para ver a foto e marcar como feito.' },
  ] },
  { name: 'Segredos', steps: [
    { page: 'segredos', at: '[data-tour=secrets]', title: 'Segredos e eventos', text: 'Clique na foto para abrir. Lá dentro estão os requisitos, o passo a passo e o lugar no mapa. O que o save prova, o Codex marca sozinho.' },
    { page: 'codigos', at: '.code-list', title: 'Cofres e cheats', text: 'Os códigos de cofre que já se conhecem e os cheats, com botão para copiar.' },
  ] },
  { name: 'Dicas', steps: [
    { page: 'dicas', at: '.areas-nav', title: 'Dinheiro, lojas e estilo', text: 'O que rende mais, quem compra, onde achar cada ferramenta, tatuagens, cabelo, unhas, personagens e animais.' },
  ] },
  { name: 'Armas', steps: [
    { page: 'armas', id: 'montar', at: '[data-tour=gunrow]', title: 'Escolha a arma', text: 'Troque a classe em cima e clique na arma que quer montar.' },
    { page: 'armas', id: 'montar', at: '[data-tour=gunslots]', title: 'Monte peça por peça', text: 'Clique no silenciador, na mira ou no pente e a peça entra na arma na hora. Em Pintura, escolha cor, metal ou estampa.' },
    { page: 'armas', id: 'montar', at: '[data-tour=gunplan]', title: 'Leve para o jogo', text: 'Aqui aparecem a loja, o menu e o preço de cada coisa que você escolheu.' },
  ] },
  { name: 'Carros', steps: [
    { page: 'carros', at: '[data-tour=cars]', title: 'Escolha o carro', text: 'Todos separados por classe, com a oficina ideal embaixo do nome.' },
    { page: 'carros', id: 'Banshee', at: '[data-tour=carwhere]', title: 'Onde conseguir', text: 'Os lugares onde ele aparece, se tem alarme ou rastreador, e o botão que marca tudo no mapa.' },
    { page: 'carros', id: 'Banshee', at: '[data-tour=carshop]', title: 'A oficina ideal', text: 'Cada oficina do jogo cuida de um estilo. Aqui você já sabe para qual levar.' },
  ] },
  { name: 'Comunidade', steps: [
    { page: 'comunidade', at: '[data-tour=tell]', title: 'Descobriu algo novo?', text: 'Um segredo, um evento, uma peça: relate para a gente. Depois de conferido, entra na próxima versão para todo mundo.' },
    { page: 'mods', at: '[data-tour=projects]', title: 'Os outros projetos', text: 'O VIceStation instala o jogo no PC, o VIceMenu é o menu dentro dele e o VIceTubeRadio põe sua música no rádio do carro. E, em Crimson Desert, existe o Pywel Codex.' },
    { page: 'inicio', title: 'É isso. Boa viagem', text: 'Para refazer o passeio, abra Ajustes, em Preferências. Se o Codex ajudar, uma estrela no GitHub anima a gente a continuar.' },
  ] },
];
const ALL = CHAPTERS.flatMap((c, chapter) => c.steps.map(s => ({ ...s, chapter })));

export function Tour({ go, close }: { go(p: PageId, id?: string): void; close(): void }) {
  const [n, setN] = useState(0);
  const [box, setBox] = useState<DOMRect | null>(null);
  const [place, setPlace] = useState({ top: false, start: false });
  const card = useRef<HTMLElement>(null);
  const s = ALL[n];
  useEffect(() => { document.documentElement.dataset.touring = ''; return () => { delete document.documentElement.dataset.touring; }; }, []);
  useEffect(() => { card.current?.focus({ preventScroll: true }); }, [n]);
  useEffect(() => {
    go(s.page, s.id);
    setBox(null);
    let seen: Element | null = null;
    let clicked = false;
    const visible = (q: string) => [...document.querySelectorAll(q)].find(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; });
    const track = () => {
      if (!s.at) return;
      const el = visible(s.at);
      if (!el) { const door = s.via && !clicked && visible(s.via); if (door) { clicked = true; (door as HTMLElement).click(); } setBox(null); return; }
      if (el !== seen) {
        seen = el;
        if (!el.closest('.top')) { const r = el.getBoundingClientRect(); window.scrollTo({ top: scrollY + r.top - Math.max(100, (innerHeight - r.height) / 2 - 60) }); }
      }
      const r = el.getBoundingClientRect();
      setBox(b => (b && Math.abs(b.x - r.x) + Math.abs(b.y - r.y) + Math.abs(b.width - r.width) + Math.abs(b.height - r.height) < 1 ? b : r));
    };
    const first = setTimeout(track, 30);
    const id = setInterval(track, 120);
    return () => { clearTimeout(first); clearInterval(id); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n]);
  /** O canto que menos cobre o alvo. */
  useLayoutEffect(() => {
    const c = card.current;
    if (!c || !box) return setPlace({ top: false, start: false });
    const [w, h, m] = [c.offsetWidth, c.offsetHeight, 22];
    const cover = (top: boolean, start: boolean) => { const x = start ? m : innerWidth - w - m; const y = top ? 84 : innerHeight - h - m; return Math.max(0, Math.min(x + w, box.right) - Math.max(x, box.left)) * Math.max(0, Math.min(y + h, box.bottom) - Math.max(y, box.top)); };
    const best = [[false, false], [false, true], [true, false], [true, true]].map(([top, start]) => ({ top, start, over: cover(top, start) })).sort((a, b) => a.over - b.over)[0];
    setPlace({ top: best.top, start: best.start });
  }, [box, n]);
  const move = (d: number) => (n + d >= ALL.length ? close() : setN(Math.max(0, n + d)));
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if ((e.target as Element).closest?.('select, input, textarea')) return; if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') move(1); else if (e.key === 'ArrowLeft') move(-1); };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  });
  const y0 = box && Math.max(4, box.top - 8);
  const y1 = box && Math.min(innerHeight - 4, box.bottom + 8);
  return (
    <>
      <div className={`tour-ring${box ? '' : ' none'}`} style={box ? { left: Math.max(4, box.left - 8), top: y0!, width: Math.min(innerWidth - 8, box.width + 16), height: Math.max(0, y1! - y0!) } : undefined} aria-hidden="true" />
      <aside ref={card} className={`tour${place.top ? ' at-top' : ''}${place.start ? ' at-start' : ''}`} role="dialog" aria-labelledby="tour-title" aria-describedby="tour-text" tabIndex={-1}>
        <div className="tour-head">
          <select className="field" aria-label="Parte do passeio" value={s.chapter} onChange={e => setN(ALL.findIndex(x => x.chapter === Number(e.target.value)))}>{CHAPTERS.map((c, i) => <option key={c.name} value={i}>{c.name}</option>)}</select>
          <span className="num">{n + 1} / {ALL.length}</span>
          <button className="icon-btn" aria-label="Fechar o passeio" onClick={close}><Icon id="close" /></button>
        </div>
        <div aria-live="polite"><h2 id="tour-title">{s.title}</h2><p id="tour-text">{s.text}</p></div>
        <div className="tour-bar" aria-hidden="true"><i style={{ transform: `scaleX(${(n + 1) / ALL.length})` }} /></div>
        <div className="row">{n < ALL.length - 1 && <button className="link" onClick={close}>Pular</button>}<span />{n > 0 && <button className="btn" onClick={() => move(-1)}>Voltar</button>}<button className="btn main" onClick={() => move(1)}>{n === ALL.length - 1 ? 'Começar a usar' : 'Continuar'}</button></div>
      </aside>
    </>
  );
}
