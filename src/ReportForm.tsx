/** Relatar algo: pergunta o que é, se é novo e se tem spoiler, mostra o que já existe de parecido e abre o GitHub preenchido. */
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { openLink, version } from './api';
import { FORMS, issue, similar, type Facts, type Kind } from './report';
import { useIndex } from './pages/Search';
import { nameOf } from './spots';
import { Chips, Icon, plain, Sheet, useCodex } from './ui';

type Nature = 'novo' | 'completa' | 'corrige';
const NATURE: [Nature, string][] = [['novo', 'É novo'], ['completa', 'Completa algo que já tem'], ['corrige', 'Corrige um erro']];
const FIXED = new Set<Kind>(['erro', 'app']);
const nothing = () => {};

export function ReportHost() {
  const [ask, setAsk] = useState<{ kind: Kind; facts: Facts } | null>(null);
  useEffect(() => { const on = (e: Event) => setAsk((e as CustomEvent).detail); window.addEventListener('report', on); return () => window.removeEventListener('report', on); }, []);
  return ask && <ReportForm {...ask} close={() => setAsk(null)} />;
}

function ReportForm({ kind: first, facts, close }: { kind: Kind; facts: Facts; close(): void }) {
  const [kind, setKind] = useState(first);
  const [name, setName] = useState(String(facts.nome ?? facts.onde ?? facts.arma ?? ''));
  const [nature, setNature] = useState<Nature>('novo');
  const [answers, setAnswers] = useState<string[]>([String(facts.texto ?? '')]);
  const [spoiler, setSpoiler] = useState<'nao' | 'sim' | null>(null);
  const [which, setWhich] = useState('');
  const [missing, setMissing] = useState('');
  const [sent, setSent] = useState<{ url: string; long: string } | null>(null);
  const [app, setApp] = useState('');
  useEffect(() => void version().then(setApp, nothing), []);
  const asks: readonly string[] = FORMS[kind][2];
  const fixed = FIXED.has(kind);
  const same = useSimilar(fixed ? '' : name);

  function send(e: FormEvent) {
    e.preventDefault();
    const gaps = [!name.trim() && 'o nome', !answers[0]?.trim() && `“${asks[0]}”`, kind !== 'app' && !spoiler && 'se tem spoiler', spoiler === 'sim' && !which.trim() && 'qual é o spoiler'].filter(Boolean);
    if (gaps.length) return setMissing(`Falta dizer ${gaps.join(', ')}.`);
    const { nome: _n, texto: _t, ...rest } = facts;
    const [url, long] = issue({
      kind, name: name.trim(), answers, facts: rest,
      nature: kind === 'app' ? 'Problema no app' : kind === 'erro' ? 'Correção' : NATURE.find(n => n[0] === nature)![1],
      spoiler: spoiler === 'sim' ? `Sim: ${which.trim()}` : 'Não',
    }, app);
    if (long) void navigator.clipboard?.writeText(long).catch(nothing);
    setSent({ url, long });
    void openLink(url);
  }
  return (
    <Sheet label="Relatar para a gente" onClose={close}>
      {sent ? (
        <div className="sheet-body report">
          <h2>Falta só enviar</h2>
          <ol className="steps">
            <li><span>O GitHub abriu com o seu relato preenchido. Entre com a sua conta, que é grátis.</span></li>
            {sent.long && <li><span>O texto era comprido e foi copiado. Cole com Ctrl+V no campo “Detalhes”.</span></li>}
            <li><span>Se tiver foto ou vídeo do jogo, arraste para o campo “Fotos”.</span></li>
            <li><span>Toque no botão verde para enviar. A gente confere e, se entrar no guia, o crédito é seu.</span></li>
          </ol>
          <div className="row"><button className="btn main" onClick={() => openLink(sent.url)}>Abrir de novo</button><button className="btn" onClick={() => setSent(null)}>Mudar algo</button><button className="btn" onClick={close}>Pronto</button></div>
        </div>
      ) : (
        <form className="sheet-body report" onSubmit={send}>
          <h2>Relatar para a gente</h2>
          <label>O que é<select className="field" value={kind} onChange={e => { setKind(e.target.value as Kind); setAnswers([]); }}>{Object.entries(FORMS).map(([k, f]) => <option key={k} value={k}>{f[0]}</option>)}</select></label>
          <label>{kind === 'app' ? 'O problema, em poucas palavras' : kind === 'erro' ? 'Onde está o erro' : 'Nome'}<input className="field" value={name} maxLength={100} onChange={e => setName(e.target.value)} /></label>
          {same.length > 0 && (
            <div className="same" role="status">
              <strong>O Codex já tem estes. É um deles?</strong>
              <ul>{same.map(h => <li key={h.kind + h.name}><span>{h.name}<small>{h.kind}</small></span><button type="button" className="btn small" onClick={() => { setName(h.name); setNature('completa'); }}>É este</button></li>)}</ul>
            </div>
          )}
          {!fixed && <fieldset><legend>É novo no Codex?</legend><Chips<Nature> label="É novo no Codex?" value={nature} onChange={setNature} options={NATURE} /></fieldset>}
          {asks.map((q, i) => <label key={kind + q}>{q}<textarea className="field" rows={i ? 2 : 3} maxLength={4000} value={answers[i] ?? ''} onChange={e => setAnswers(a => Object.assign([...a], { [i]: e.target.value }))} /></label>)}
          {kind !== 'app' && <fieldset><legend>Tem spoiler da história, de um enigma ou de uma recompensa?</legend><Chips<string> label="Tem spoiler?" value={spoiler ?? ''} onChange={v => setSpoiler(v as 'nao' | 'sim')} options={[['nao', 'Não tem'], ['sim', 'Tem']]} /></fieldset>}
          {spoiler === 'sim' && <label>Qual é o spoiler, e em que parte aparece<input className="field" value={which} maxLength={200} onChange={e => setWhich(e.target.value)} /></label>}
          {missing && <p className="err" role="alert">{missing}</p>}
          <div className="row"><button className="btn main" type="submit"><Icon id="send" />Continuar no GitHub</button>{name.trim().length > 2 && <button className="link" type="button" onClick={() => openLink(similar(name.trim()))}>Ver se alguém já relatou</button>}</div>
          <p className="soft fine">Você revisa antes de enviar. Nunca anexe o seu save: ele é pessoal.</p>
        </form>
      )}
    </Sheet>
  );
}

/** O que o Codex já tem com um nome parecido: guias, listas e pontos do mapa. */
function useSimilar(name: string) {
  const { pack } = useCodex();
  const index = useIndex(nothing);
  const known = useMemo(() => [...index.map(h => ({ name: h.name, kind: h.kind })), ...(pack?.markers ?? []).map(m => ({ name: nameOf(m), kind: 'Mapa' }))].map(h => ({ ...h, key: plain(h.name) })), [index, pack]);
  return useMemo(() => {
    const words = plain(name.trim()).split(/\s+/).filter(w => w.length > 2);
    if (!words.length) return [];
    const seen = new Set<string>();
    return known
      .map(h => ({ ...h, n: words.filter(w => h.key.includes(w)).length }))
      .filter(h => h.n >= Math.max(1, Math.ceil(words.length * 0.6)))
      .sort((a, b) => b.n - a.n || a.key.length - b.key.length)
      .filter(h => !seen.has(h.key) && seen.add(h.key))
      .slice(0, 4);
  }, [known, name]);
}
