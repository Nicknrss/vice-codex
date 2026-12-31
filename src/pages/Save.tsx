import { useEffect, useState } from 'react';
import { getState, inApp, consoleCancel, consoleForget, consolePick, consoleStart, onConsole, onPhone, onSite, openLink, pickFolder, pickSave, searchSaves, setSettings, type ConsoleStep, type Settings as Config, type Source, type State } from '../api';
import { REPO, report } from '../report';
import { keepPack, keepRead, packOf, toFile, toSite, useFiles } from '../handoff';
import { say } from '../i18n';
import { Bar, Icon, PageHead, pct, relative, Section, useCodex } from '../ui';

export const STATION = 'https://github.com/Nicknrss/VIceStation';
const NAMES: Record<Source, string> = { pc: 'PC', xbox: 'Xbox', ps5: 'PlayStation 5', file: 'Arquivo', manual: 'À mão' };

/** Trocado pelo App: atualiza o estado em toda a tela. */
export const bus = { set: (_: State) => {}, fail: (_: unknown) => {}, docs: () => ({}) as Record<string, Record<string, unknown>> };
const apply = (s: Config) => setSettings(s).then(bus.set, bus.fail);

/** Onde a pessoa joga: usado na Início, sem save, e nas Configurações. */
export function Connect() {
  const { state } = useCodex();
  const [trip, setTrip] = useState<'xbox' | 'ps5' | null>(null);
  if (!state) return null;
  if (onPhone) return <><p className="note">O save e os ajustes ficam no PC. O que você marcar aqui aparece lá também.</p><Carry /></>;
  if (onSite) return <SiteSave />;
  const s = state.settings;
  const folder = async () => { const dir = await pickFolder(); if (dir) void apply({ ...s, source: 'pc', portDir: dir }); };
  const file = async () => { const f = await pickSave(); if (f) void apply({ ...s, source: 'file', file: f }); };
  return (
    <>
      <div className="ways">
        <div><h3>PC{s.source === 'pc' && <small>em uso</small>}</h3><p>Com o VIceStation, liga sozinho. Sem ele, o Codex procura a pasta do port nos discos.</p><div className="row"><button className="btn main" onClick={() => (state.station ? void apply({ ...s, source: 'pc', portDir: null }) : openLink(STATION))}>{state.station ? 'Usar o VIceStation' : 'Instalar o VIceStation'}</button><button className="btn" onClick={folder}>Escolher pasta</button></div></div>
        <div><h3>Xbox{s.source === 'xbox' && <small>em uso</small>}</h3><p>Entre na sua conta na página da Microsoft e o save vem da nuvem.</p><button className="btn" onClick={() => setTrip('xbox')}>Ligar o Xbox</button></div>
        <div><h3>PlayStation 5{s.source === 'ps5' && <small>em uso</small>}</h3><p>Pela rede de casa, com a Transferência de Dados do próprio console.</p><button className="btn" onClick={() => setTrip('ps5')}>Ligar o PS5</button></div>
        <div><h3>Sem save</h3><p>Digite suas contagens em cada meta, ou abra um arquivo de save.</p><div className="row"><button className="btn" onClick={() => void apply({ ...s, source: 'manual' })}>Marcar à mão</button><button className="btn" onClick={file}>Abrir arquivo</button></div></div>
      </div>
      {trip && <Trip key={trip} which={trip} close={() => setTrip(null)} />}
    </>
  );
}

/** No site: a pessoa escolhe o arquivo ou a pasta, e o navegador lê. */
function SiteSave() {
  const { state } = useCodex();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pick = (folder: boolean) => {
    const i = document.createElement('input');
    i.type = 'file';
    if (folder) i.webkitdirectory = true;
    i.onchange = () => {
      const files = [...(i.files ?? [])];
      if (!files.length) return;
      setBusy(true); setError('');
      void useFiles(files).then(p => { keepPack(p); return getState().then(bus.set); }).catch(e => setError(say(e))).finally(() => setBusy(false));
    };
    i.click();
  };
  const small = matchMedia('(pointer: coarse)').matches;
  return (
    <>
      <div className="ways three">
        <div><h3>No PC</h3><p>Escolha a pasta <b>saves</b> do port, dentro de <b>data</b>. O Codex acha o save mais novo. O arquivo é lido aqui mesmo: não sai do seu aparelho.</p><div className="row">{!small && <button className="btn main" disabled={busy} onClick={() => pick(true)}>{busy ? 'Lendo…' : 'Escolher a pasta'}</button>}<button className="btn" disabled={busy} onClick={() => pick(false)}>Escolher um arquivo</button></div></div>
        <div><h3>No Xbox ou no PS5</h3><p>O app para PC busca o save no console. Depois, nele, use “Levar para o site” e abra aqui com tudo marcado.</p><button className="btn" onClick={() => openLink(`${REPO}/releases/latest`)}>Baixar o app</button></div>
        <div><h3>Sem save</h3><p>Marque missões, segredos e conquistas à mão. Fica guardado neste navegador.</p>{state?.current && <button className="btn" onClick={() => { keepRead(null); void getState().then(bus.set); }}>Esquecer o save</button>}</div>
      </div>
      {error && <p className="err" role="alert">{error}</p>}
    </>
  );
}

/** Leva o progresso do app (ou deste navegador) para o site em outro aparelho. */
function Carry() {
  const { state } = useCodex();
  const [error, setError] = useState('');
  if (!state) return null;
  const pack = () => packOf(state, bus.docs());
  return (
    <div className="carry">
      <p>{onSite ? 'Guarde seu progresso em um arquivo e abra em outro navegador com “Escolher um arquivo”.' : onPhone ? 'Leve tudo para o site e veja neste celular com o PC desligado.' : 'O site mostra o seu progresso com o PC desligado. Para ver no celular, abra o Codex nele pelo QR code (em Preferências) e toque em “Levar para o site”.'}</p>
      <div className="row">{!onSite && <button className="btn main" onClick={() => void toSite(pack(), inApp).catch(e => setError(say(e)))}>Levar para o site</button>}<button className={onSite ? 'btn main' : 'btn'} onClick={() => toFile(pack())}>Guardar em arquivo</button></div>
      <p className="soft">O progresso vai direto para o navegador. Ninguém recebe nada, nem o site.</p>
      {error && <p className="err" role="alert">{error}</p>}
    </div>
  );
}

/** Nome do save sem o "(Salvamento automático)" que o jogo põe na frente. */
export const saveName = (label: string) => { const [, auto, name] = /^(?:\((.*?)\)\s*)?(.*)$/.exec(label) ?? []; return { name: name || 'Save sem nome', auto: !!auto }; };

export function Save() {
  const { state, overall } = useCodex();
  const [busy, setBusy] = useState(false);
  const [all, setAll] = useState(false);
  if (!state) return null;
  const { settings: s, current, slots } = state;
  const own = !onPhone && !onSite;
  const search = () => { setBusy(true); void searchSaves().then(bus.set, bus.fail).finally(() => setBusy(false)); };
  return (
    <div className="page"><div className="wrap">
      <PageHead page="save" title="Seu save">O VIce Codex lê o save e marca sozinho missões, metas e conquistas. Ele só lê: nunca grava no save.</PageHead>
      {current ? (
        <section className="live">
          <div><p className="live-on">{onSite ? 'Seu save, neste navegador' : 'Acompanhando sozinho'}</p><h2>{saveName(current.label).name}</h2><p>{onSite ? <>Salvo {relative(current.savedAt * 1000)}. Jogou mais? Abra o save de novo para atualizar.</> : <>{NAMES[s.source]}, salvo {relative(current.savedAt * 1000)}. Salvou no jogo, atualizou aqui.</>}</p>{state.portDir && s.source === 'pc' && <p className="soft path">{state.portDir}</p>}</div>
          <div className="live-n"><b className="num">{pct(overall)}</b><Bar value={(overall ?? 0) / 100} label="Progresso total" /></div>
        </section>
      ) : own && s.source === 'pc' ? (
        <section className="live off"><div><h2>Nenhum save encontrado neste PC</h2><p>{state.portDir ? `A pasta ${state.portDir} ainda não tem saves. Salve uma vez no jogo e eles aparecem aqui.` : 'Procurei em todos os discos. Se o port fica dentro de outra pasta, aponte onde ele está.'}</p></div></section>
      ) : own && s.source === 'manual' ? <section className="live off"><div><h2>Marcando à mão</h2><p>Ligue um save abaixo para o Codex marcar sozinho.</p></div></section> : null}
      {own && s.source === 'pc' && <div className="row" style={{ marginTop: 16 }}><button className="btn" disabled={busy} onClick={search}><Icon id="search" />{busy ? 'Procurando…' : 'Procurar de novo'}</button></div>}
      {own && slots.length > 0 && (
        <Section title="Saves encontrados" text="O Codex lê sempre o mais novo e troca sozinho quando você salva em outro.">
          <ul className="saves">
            {slots.slice(0, all ? undefined : 6).map((x, i) => { const n = saveName(x.label); return <li key={x.id} className={i ? '' : 'now'}><span><strong>{n.name}</strong><small>{[n.auto && 'Automático do jogo', relative(x.savedAt * 1000), x.port?.split(/[\\/]/).pop()].filter(Boolean).join(', ')}</small></span><b className="num">{pct(x.percent)}</b>{!i && <em>Em uso</em>}</li>; })}
          </ul>
          {slots.length > 6 && <button className="btn more" onClick={() => setAll(!all)}>{all ? 'Mostrar só os recentes' : `Mostrar todos (${slots.length})`}</button>}
        </Section>
      )}
      <Section title={onSite ? 'Usar seu save' : onPhone ? 'No celular' : 'Onde você joga?'}><Connect /></Section>
      {!onPhone && <Section title="Levar para outro aparelho"><Carry /></Section>}
      {own && (s.source === 'xbox' || s.source === 'ps5') && <button className="link more" onClick={() => void consoleForget(s.source as 'xbox').then(bus.set, bus.fail)}>Sair da conta e apagar os saves baixados do {NAMES[s.source]}</button>}
      {state.unreadable.map(([id, why]) => <p className="err" key={id}>{id.split('~')[0]}: {say(why)}</p>)}
    </div></div>
  );
}

const ERRORS: Record<string, string> = {
  net: 'Sem resposta da internet. Confira a conexão e tente de novo.', ms: 'A Microsoft recusou o pedido. Tente de novo em alguns minutos.', account: 'Essa conta não tem perfil do Xbox, ou é uma conta infantil sem permissão.', expired: 'O código venceu. Comece de novo.',
  game: 'Não há save do GTA VI nessa conta. Abra o jogo no console com internet e salve uma vez.', saves: 'Há arquivos do jogo, mas nenhum save de história.', format: 'O save chegou num formato que ainda não conhecemos. Relate para a gente resolver.', find: 'Nenhum PS5 na rede. Ligue o console, na mesma rede deste PC.',
  pair: 'O PS5 não terminou o pareamento. No firewall, libere o VIce Codex e tente de novo.', psn: 'Entre na PSN no console e tente de novo.', power: 'O PS5 está ocupado ou em repouso. Deixe-o ligado e tente de novo.', ps5: 'A transferência parou no meio. Tente de novo.', service: 'O GarlicSaves não respondeu como esperado. Tente mais tarde.', denied: 'O GarlicSaves não autorizou essa conta.', job: 'O GarlicSaves não conseguiu abrir o save.', helper: 'O programa que fala com o console não veio nesta instalação.',
};

function Trip({ which, close }: { which: 'xbox' | 'ps5'; close(): void }) {
  const { state } = useCodex();
  const [s, setS] = useState<ConsoleStep>({ step: 'idle' });
  const [sure, setSure] = useState(which === 'xbox');
  const start = (host?: string) => { setS({ step: which === 'ps5' ? 'find' : 'wait' }); void consoleStart(which, host).catch(e => setS({ step: 'error', error: String(e) })); };
  useEffect(() => {
    if (sure) start();
    const off = onConsole(x => { setS(x); if (x.step === 'done') void apply({ ...state!.settings, source: which }); });
    return () => { void off.then(f => f()); void consoleCancel(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sure]);
  return (
    <div className="box" style={{ marginTop: 22 }} aria-live="polite">
      <h3>{NAMES[which]}</h3>
      {!sure ? <>
        <p>O save do PS5 é cifrado, e só um PS5 consegue abrir. Por isso ele passa pelo GarlicSaves, um serviço gratuito de terceiros: você entra com sua conta de lá e o arquivo vai para eles abrirem. No fim, o PS5 reinicia. Nada é gravado no console.</p>
        <div className="row"><button className="btn main" onClick={() => setSure(true)}>Entendi, continuar</button><button className="btn" onClick={() => openLink('https://garlicsaves.com')}>Conhecer o GarlicSaves</button><button className="btn" onClick={close}>Cancelar</button></div>
      </> : <>
        {s.step === 'code' && <><p>{which === 'xbox' ? 'Abra a página da Microsoft e digite o código. Ela pode mostrar o nome “Minecraft”: é o único registro que a nuvem do Xbox aceita. Sua senha não passa por aqui.' : 'Abra a página do GarlicSaves e digite o código.'}</p><span className="code">{s.code}</span><button className="btn main" onClick={() => openLink(s.url!)} style={{ justifySelf: 'start' }}>Abrir a página</button></>}
        {s.step === 'find' && <p>Procurando o PS5 na rede…</p>}
        {s.step === 'consoles' && <><p>Qual é o seu?</p><div className="row">{s.consoles?.map(c => <button key={c.host} className="btn" onClick={() => start(c.host)}>{c.name}</button>)}</div></>}
        {s.step === 'pair' && <p>No PS5, abra Configurações, Sistema, Software do sistema, Transferência de dados, e escolha <b>VIce Codex</b> na lista.{s.again && ' O PS5 desistiu de esperar: escolha de novo.'}</p>}
        {s.step === 'power' && <p>O PS5 pediu: segure o botão de ligar dele até ouvir um bipe.</p>}
        {s.step === 'wait' && <p>Esperando resposta…</p>}
        {s.step === 'pick' && <><p>De quem é o save?</p><div className="row">{s.users?.map(u => <button key={u.id} className="btn" onClick={() => void consolePick(u.id)}>{u.name}</button>)}</div></>}
        {(s.step === 'read' || s.step === 'decrypt') && <p className="num">{s.step === 'read' ? 'Baixando os saves' : 'Abrindo os saves'}{s.of ? `: ${s.n} de ${s.of}` : '…'}</p>}
        {s.step === 'done' && <p>Pronto: {s.slots?.length} {s.slots?.length === 1 ? 'save baixado' : 'saves baixados'}{s.name && ` de ${s.name}`}.</p>}
        {s.step === 'error' && <><p className="err">{ERRORS[s.error ?? ''] ?? say(s.error)}</p><div className="row"><button className="btn main" onClick={() => start()}>Tentar de novo</button><button className="btn" onClick={() => report('app', { onde: `Save do ${NAMES[which]}`, erro: `${s.error} ${s.detail ?? ''}` })}>Relatar</button></div></>}
        <button className="link" style={{ justifySelf: 'start' }} onClick={close}>{s.step === 'done' ? 'Fechar' : 'Cancelar'}</button>
      </>}
    </div>
  );
}
