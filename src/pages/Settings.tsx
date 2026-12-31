import { Notes } from '../News';
import { PROJECTS } from '../Projects';
import { useEffect, useState } from 'react';
import { checkUpdate, inApp, installUpdate, openLink, phoneInfo, phoneSet, version, type PhoneInfo, type Update } from '../api';
import { REPO } from '../report';
import { PageHead, useCodex, versionName } from '../ui';

export interface Look { palette: string; theme: 'dark' | 'light' }
export const PALETTES = [['sunset', 'Pôr do sol', '#ff6b9d'], ['laranja', 'Ocean Drive', '#ff9a56'], ['neon', 'Neon', '#4fd8eb'], ['palmeira', 'Palmeira', '#7ddf9a']] as const;
/** O guia no celular, pela rede de casa. */
function PhoneBox() {
  const [info, setInfo] = useState<PhoneInfo | null>(null);
  const [error, setError] = useState('');
  useEffect(() => void phoneInfo().then(setInfo), []);
  const set = (on: boolean) => void phoneSet(on).then(i => { setInfo(i); setError(''); }, e => setError(String(e)));
  return (
    <article className="box"><h2>No celular</h2>
      {info ? <>
        <p>Aponte a câmera do celular para o código. Ele precisa estar no mesmo Wi-Fi que este PC, com o app aberto.</p>
        <img className="qr" src={`data:image/svg+xml;utf8,${encodeURIComponent(info.qr)}`} alt="QR code para abrir no celular" />
        <p className="soft path">{info.url.split('/?')[0]}</p>
        <p className="soft">Quem lê o código vê seu progresso e pode marcar itens. Desligar cancela o código.</p>
        <button className="btn" style={{ justifySelf: 'start' }} onClick={() => set(false)}>Desligar</button>
      </> : <>
        <p>Abra o mapa e o guia no celular enquanto joga. O que marcar em um aparece no outro.</p>
        <button className="btn" style={{ justifySelf: 'start' }} onClick={() => set(true)}>Ligar</button>
        <p className="soft">Se o sistema perguntar sobre o firewall, permita em redes privadas.</p>
      </>}
      {error && <p className="err">{error}</p>}
    </article>
  );
}

export function UpdateButton({ auto }: { auto: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!auto) return <button className="btn main" onClick={() => openLink(`${REPO}/releases/latest`)}>Abrir a página da versão</button>;
  return <><button className="btn main" disabled={busy} onClick={() => { setBusy(true); void installUpdate().catch(e => { setError(String(e)); setBusy(false); }); }}>{busy ? 'Baixando…' : 'Reiniciar e atualizar'}</button>{error && <span className="err">{error}</span>}</>;
}


export function Settings({ look, setLook }: { look: Look; setLook(l: Look): void }) {
  const { state } = useCodex();
  const [v, setV] = useState('');
  const [update, setUpdate] = useState<Update | null | 'none' | 'busy' | 'error'>(null);
  useEffect(() => void version().then(setV), []);
  if (!state) return null;
  const look_ = () => { setUpdate('busy'); void checkUpdate().then(u => setUpdate(u ?? 'none'), () => setUpdate('error')); };
  return (
    <div className="page"><div className="wrap">
      <PageHead page="config" title="Preferências" />
      <div className="settings">
        <article className="box"><h2>Aparência</h2>
          <div className="row"><button className="chip" aria-pressed={look.theme === 'dark'} onClick={() => setLook({ ...look, theme: 'dark' })}>Escuro</button><button className="chip" aria-pressed={look.theme === 'light'} onClick={() => setLook({ ...look, theme: 'light' })}>Claro</button></div>
          <div className="swatches" role="radiogroup" aria-label="Cor de destaque">{PALETTES.map(([id, name, c]) => <button key={id} role="radio" aria-checked={look.palette === id} aria-label={name} title={name} className="swatch" style={{ background: c }} onClick={() => setLook({ ...look, palette: id })} />)}</div></article>
        {inApp && <PhoneBox />}
        <article className="box" hidden={!inApp}><h2>Atualização</h2><p>Versão {versionName(v)}. O app procura versões novas no GitHub ao abrir e a cada hora.</p>
          {update && typeof update === 'object' ? <><p>A versão {versionName(update.version)} saiu.</p>{update.notes.trim() && <Notes text={update.notes} />}<UpdateButton auto={update.auto} /></> : <button className="btn" style={{ justifySelf: 'start' }} disabled={update === 'busy' || !inApp} onClick={look_}>Procurar agora</button>}
          {update === 'none' && <p>Você está na versão mais nova.</p>}{update === 'error' && <p className="err">Não deu para consultar o GitHub.</p>}</article>
        <article className="box"><h2>Novidades</h2><p>Tudo o que cada atualização trouxe. A janela abre sozinha depois de atualizar.</p><button className="btn" style={{ justifySelf: 'start' }} onClick={() => window.dispatchEvent(new Event('news'))}>Ver as novidades</button></article>
        <article className="box"><h2>Aprender a usar</h2><p>O passeio mostra cada parte do Codex, no lugar certo.</p><button className="btn" style={{ justifySelf: 'start' }} onClick={() => window.dispatchEvent(new Event('tour'))}>Fazer o passeio</button></article>
        <article className="box"><h2>Do mesmo autor</h2>{PROJECTS.map(([, n, t, u]) => <div key={n}><button className="link" onClick={() => openLink(u)}>{n}</button><p>{t}</p></div>)}</article>
        <article className="box"><h2>Créditos</h2>
          <p>VIce Codex. Made by <b>Nicknrss</b>. Código aberto, GPL-3.0. Projeto de fã, sem ligação com a Rockstar Games, a Take-Two, a Microsoft ou a Sony.</p>
          <p>Mapa, fotos dos lugares e descrições: Open GTA 6 Map (fbritoferreira e colaboradores) e gtadb.org, CC BY 4.0. As fotos são capturas do jogo e vêm da internet; não acompanham o app.</p>
          <p>Imagens de armas, veículos, missões, personagens, animais e lojas: gta.wiki. Os fatos das dicas foram conferidos na gta.wiki (CC BY-NC-SA 3.0), na allthings.how, no GAMES.GG e na Shacknews, com texto nosso. A arte é da Rockstar Games. Números das armas: allthings.how. Oficinas: IGGM. Carros e armas reais: Wikipédia e Wikimedia Commons, com o autor de cada foto embaixo dela.</p>
          <p>Leitor de saves e lista de missões: Makita Launcher e Save Garage (NotHGM), GPL-3.0. Nomes dos campos: gta6-hash-database, MIT. Xbox: xbox-cloud-save-downloader, MIT. PS5: GarlicTransfer e Save Garage, GPL-3.0. Nomes das missões: Astra XO (jazzbuzz), GPL-3.0. Ícones do mapa: Lucide, ISC. Letras: Barlow e, na marca, Kaushan Script, OFL.</p>
          <button className="link" style={{ justifySelf: 'start' }} onClick={() => openLink(REPO)}>Código no GitHub</button></article>
      </div>
    </div></div>
  );
}
