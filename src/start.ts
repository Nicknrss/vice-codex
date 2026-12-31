/** O que acontece antes da primeira tela. */
import { invoke } from '@tauri-apps/api/core';
import { inApp, onSite } from './api';
import { catchHandoff, SITE } from './handoff';
import { lang } from './i18n';

const LAST = 'vice-codex-last';
export async function start() {
  if (inApp) {
    // sinal de vida: se ele para, o app recarrega ou se reabre sozinho (src-tauri/src/guard.rs)
    const beat = () => invoke<boolean>('alive');
    Object.assign(window, { __beat: () => void beat() });
    // reaberto depois de uma falha: volta para onde estava
    if (await beat().catch(() => false) && !location.hash) location.hash = localStorage.getItem(LAST) ?? '';
    const keep = () => localStorage.setItem(LAST, location.hash);
    addEventListener('hashchange', keep);
    keep();
  }
  if (onSite) {
    // o que aparece na busca do Google, no idioma da página
    document.title = 'VIce Codex: guia 100% do GTA 6, mapa de Leonida e segredos';
    document.querySelector('meta[name=description]')?.setAttribute('content', 'Mapa de Leonida, guia dos 100%, segredos, armas, carros e conquistas do modo história do GTA 6 (GTA VI). Abra o seu save e veja o que falta.');
    document.head.append(Object.assign(document.createElement('link'), { rel: 'canonical', href: `${SITE}${/[?&]lang=/.test(location.search) ? `?lang=${lang.slice(0, 2)}` : ''}` }));
    catchHandoff();
    if (import.meta.env.PROD && 'serviceWorker' in navigator) void navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}
