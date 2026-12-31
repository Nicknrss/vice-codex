/** Dicas: dinheiro, equipamentos, lojas, estilo, personagens e animais. */
import { useState, type ReactNode } from 'react';
import { wiki } from '../api';
import { FENCES, GOODS, MONEY_RULES, STORES, TOOLS, WAYS, type Fence, type Goods } from '../content/money';
import { PEOPLE, ROLES, type Person, type Role } from '../content/people';
import { MAGS, PIERCINGS, SALONS, TATTOOS, type Mag, type MagKind, type Salon, type Studio } from '../content/style';
import { MapCrop, SpotList } from '../spots';
import { Tell } from '../Tell';
import { Bar, Chips, Icon, PageHead, Photo, photoOf, plain, Section, Sheet, useCodex } from '../ui';
import { AnimalGuide } from './Animals';

export type TipTab = 'dinheiro' | 'itens' | 'lojas' | 'tatuagens' | 'cabelo' | 'maquiagem' | 'personagens' | 'animais';
export const TIP_TABS: [TipTab, string][] = [['dinheiro', 'Dinheiro'], ['itens', 'Equipamentos'], ['lojas', 'Lojas'], ['tatuagens', 'Tatuagens'], ['cabelo', 'Cabelo e barba'], ['maquiagem', 'Maquiagem e unhas'], ['personagens', 'Personagens'], ['animais', 'Animais']];
export const isTipTab = (id?: string): id is TipTab => TIP_TABS.some(t => t[0] === id);
const INTRO: Record<TipTab, string> = {
  dinheiro: 'O que rende mais, quem compra cada coisa e como não perder tudo na volta para casa.',
  itens: 'As 12 ferramentas do jogo: onde pegar, em que missão e para que servem.',
  lojas: 'O que se faz em cada tipo de loja e onde fica a mais perto.',
  tatuagens: 'Onze estúdios, cada um com desenhos que só ele tem, e 17 desenhos escondidos em revistas.',
  cabelo: 'Dezoito salões e barbearias, os estilos que só um deles faz e os que vêm de revistas.',
  maquiagem: 'Só a Lucia usa. Treze salões fazem maquiagem, oito fazem unhas.',
  personagens: 'Quem é quem, onde encontrar e o que cada um libera. O que estraga a história fica escondido.',
  animais: 'Onde ficam os 11 lendários, os 15 painéis do Bret e cada espécie do compêndio.',
};
export function Tips({ tab = 'dinheiro' }: { tab?: TipTab }) {
  const { go } = useCodex();
  return (
    <div className="page"><div className="wrap">
      <PageHead page="dicas" title="Dicas">{INTRO[tab]}</PageHead>
      <div className="areas-nav"><Chips<TipTab> label="Assunto" value={tab} onChange={t => go('dicas', t)} options={TIP_TABS} /></div>
      {tab === 'dinheiro' ? <Money /> : tab === 'itens' ? <Tools /> : tab === 'lojas' ? <Stores /> : tab === 'tatuagens' ? <Tattoos /> : tab === 'cabelo' ? <Hair /> : tab === 'maquiagem' ? <Makeup /> : tab === 'personagens' ? <People /> : <AnimalGuide />}
      <Tell title="Sabe algo que não está aqui?" text="Um preço, uma loja, um estilo, um truque para ganhar dinheiro: relate e entra na próxima versão." kind="guia" about={{ onde: `Dicas: ${TIP_TABS.find(t => t[0] === tab)![1]}` }} wrong={`Dicas (${tab})`} />
    </div></div>
  );
}

/** Um quadro com foto que abre um painel. */
function Tile({ url, at, title, sub, tag, body }: { url?: string | null; at?: string; title: string; sub: string; tag?: string; body(close: () => void): ReactNode }) {
  const { pack, zoom } = useCodex();
  const [open, setOpen] = useState(false);
  const m = at ? pack?.markers.find(x => x.id === at) : undefined;
  const photo = url ?? photoOf(pack, m);
  const pic = photo ? <Photo url={photo} /> : m ? <MapCrop m={m} /> : <Photo />;
  return (
    <li>
      <button className="enter" onClick={() => setOpen(true)}>{pic}<span><strong>{title}</strong><small>{sub}</small></span>{tag && <em className="tag">{tag}</em>}</button>
      {open && <Sheet label={title} onClose={() => setOpen(false)}>{photo ? <Photo url={photo} alt={title} onClick={() => zoom(photo)} /> : pic}<div className="sheet-body"><div><h2>{title}</h2><p className="soft">{sub}</p></div>{body(() => setOpen(false))}</div></Sheet>}
    </li>
  );
}
function MapButton({ title, ids, cats }: { title: string; ids?: string[]; cats?: string[] }) {
  const { openMap } = useCodex();
  return <button className="btn main" onClick={() => openMap(cats ? { cats } : { title, ids, ...(ids?.length === 1 && { focus: ids[0] }) })}><Icon id="pin" />Ver no mapa</button>;
}
const Facts = ({ list }: { list: [string, ReactNode][] }) => <dl className="card-facts">{list.filter(f => f[1]).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
const HowTo = ({ list }: { list: [string, string][] }) => <div className="facts">{list.map(([t, x]) => <div key={t} className="fact flat"><div><strong>{t}</strong><span>{x}</span></div></div>)}</div>;

function Money() {
  const { go, openMap, pack } = useCodex();
  const [what, setWhat] = useState<Goods>('drogas');
  const buyers = FENCES.filter(f => f.buys.includes(what)).sort((a, b) => Number(!!b.best?.includes(what)) - Number(!!a.best?.includes(what)));
  return (
    <>
      <Section title="O que rende mais" text="Do maior pagamento para o menor.">
        <div className="cards">{WAYS.map(w => (
          <article key={w.title} className="card">
            <button className="card-main" onClick={() => (w.goal ? go('guia', w.goal) : go('missoes'))}><Photo url={w.image ? wiki(w.image, 420) : photoOf(pack, pack?.markers.find(m => m.id === w.photo))} /><span><strong>{w.title}</strong><em>{w.pay}</em></span></button>
            <div className="card-text"><p>{w.text}</p><p className="soft">{w.when}.</p></div>
            <div className="card-foot"><button className="link" onClick={() => (w.goal ? go('guia', w.goal) : go('missoes'))}>{w.goal ? 'Como fazer' : 'Ver as missões'}</button>{w.cats && <button className="link" onClick={() => openMap({ cats: w.cats })}>Ver no mapa</button>}</div>
          </article>
        ))}</div>
      </Section>
      <Section title="Para quem vender" text="Escolha o que tem na bolsa. O primeiro da lista é quem paga melhor.">
        <Chips<Goods> label="Mercadoria" value={what} onChange={setWhat} options={GOODS} />
        <ul className="buyers">{buyers.map(f => <Buyer key={f.name} f={f} best={!!f.best?.includes(what)} />)}</ul>
      </Section>
      <Section title="Para não perder o que ganhou"><HowTo list={MONEY_RULES} /></Section>
    </>
  );
}
function Buyer({ f, best }: { f: Fence; best: boolean }) {
  const { openMap, pack } = useCodex();
  const ids = f.at ? [f.at] : (pack?.markers ?? []).filter(m => m.category === 'fence' && (f.name.startsWith('Pay') ? m.type !== 'Receptador' : /pawn|penhores/i.test(String(m.name)))).map(m => m.id);
  const photo = f.image ? wiki(f.image, 120) : photoOf(pack, pack?.markers.find(m => m.id === ids[0]));
  return (
    <li className={best ? 'best' : ''}><Photo url={photo} /><div><h3>{f.name}{best && <em>Melhor preço</em>}</h3><p className="soft">{f.where}. {f.opens}.{f.gone && ` ${f.gone}.`}</p><p>{f.tip}</p></div>
      <button className="btn small" onClick={() => openMap({ title: f.name, ids, ...(ids.length === 1 && { focus: ids[0] }) })}><Icon id="pin" />Mapa</button></li>
  );
}

function Tools() {
  const { bySave, state, checks, check, go } = useCodex();
  const known = !!state?.current;
  const have = (id: string) => bySave.tools.has(id) || !!checks[`item:${id}`];
  const n = TOOLS.filter(t => have(t.id)).length;
  return (
    <Section title={n === TOOLS.length ? 'Você tem as 12' : known ? `Você tem ${n} de 12` : 'As 12 ferramentas'} text="No jogo, veja em Pausa, Progresso, Equipamento.">
      <div className="tally wide"><Bar value={n / TOOLS.length} label="Equipamentos" /></div>
      <ul className="tools-list">{TOOLS.map(t => { const ok = have(t.id); return (
        <li key={t.id} className={ok ? 'done' : ''}><Photo url={t.image ? wiki(t.image, 300) : null} />
          <div><h3>{t.name}</h3><p className="soft">{t.original}. {t.where}</p><p><b>Como conseguir:</b> {t.how}</p><p><b>Para que serve:</b> {t.use}</p>
            <div className="row">{bySave.tools.has(t.id) ? <span className="proof"><Icon id="check" />Está no seu save</span> : <button className={`btn small${ok ? ' on' : ''}`} aria-pressed={ok} onClick={() => check(`item:${t.id}`, !ok)}>{ok ? 'Tenho' : 'Já tenho'}</button>}{t.mission && <button className="link" onClick={() => go('missoes', t.mission!.replace(/’/g, "'"))}>Missão {t.mission}</button>}</div></div></li>
      ); })}</ul>
    </Section>
  );
}

function Stores() {
  const { pack, go } = useCodex();
  const [open, setOpen] = useState(0);
  const pick = STORES[open];
  const of = (s: (typeof STORES)[number]) => (pack?.markers ?? []).filter(m => s.cats.includes(m.category) && s.types.includes(m.type ?? ''));
  return (
    <>
      <Section title="Escolha o tipo de loja">
        <div className="cards small">{STORES.map((s, i) => { const l = of(s); return (
          <article key={s.name} className={`card${i === open ? ' picked' : ''}`}><button className="card-main" aria-pressed={i === open} onClick={() => setOpen(i)}><Photo url={photoOf(pack, l.find(m => m.photo))} /><span><strong>{s.name}</strong><em className="num">{l.length} no mapa</em></span></button></article>
        ); })}
          <article className="card"><button className="card-main" onClick={() => go('dicas', 'tatuagens')}><Photo url={wiki(TATTOOS[0].image!, 420)} /><span><strong>Estúdios de tatuagem</strong><em>11, com guia próprio</em></span></button></article>
          <article className="card"><button className="card-main" onClick={() => go('dicas', 'cabelo')}><Photo url={wiki(SALONS[3].image!, 420)} /><span><strong>Salões e barbearias</strong><em>18, com guia próprio</em></span></button></article>
        </div>
      </Section>
      <section className="sect"><div className="shop-note"><div><h2>{pick.name}</h2><p>{pick.text}</p><p className="soft">{pick.tip}</p></div>{pick.to && <button className="btn" onClick={() => go(pick.to![0], pick.to![1])}>Abrir o guia completo</button>}</div></section>
      <SpotList key={pick.name} spots={{ title: 'Onde ficam', cats: pick.cats, types: pick.types }} page={pick.name} />
    </>
  );
}

function MagList({ kinds, title, text, group }: { kinds: MagKind[]; title: string; text: string; group: string[] }) {
  const { bySave, progress, openMap, mark } = useCodex();
  const list = MAGS.filter(m => kinds.includes(m.kind));
  const counts = group.map(g => bySave.counts[g]).filter(Boolean);
  const got = counts.length ? counts.reduce((n, c) => n + c[0], 0) : null;
  const all = counts.reduce((n, c) => n + c[1], 0);
  return (
    <Section title={title} text={`${text}${got != null ? ` Seu save já tem ${got} de ${all}${got && got < all ? ', mas não diz quais: marque as que lembrar' : ''}.` : ''}`} tools={<button className="btn" onClick={() => openMap({ title, ids: list.map(m => m.at) })}><Icon id="pin" />Todas no mapa</button>}>
      <ul className="spots">{list.map((m: Mag) => { const ok = !!progress.done[m.at]; return (
        <Tile key={m.name} url={wiki(m.image, 620)} title={m.name} sub={m.where.split('. ')[0]} tag={ok ? 'Lida' : undefined} body={() => <>
          <p>{m.where}</p><p className="soft">A foto mostra o lugar da revista. Aponte o WAiNK para ela, espere a leitura e o estilo entra no menu das lojas.</p>
          <div className="row"><MapButton title={m.name} ids={[m.at]} /><button className={`btn${ok ? ' on' : ''}`} aria-pressed={ok} onClick={() => mark(m.at, !ok)}>{ok ? 'Lida' : 'Já li'}</button></div></>} />
      ); })}</ul>
    </Section>
  );
}
function Tattoos() {
  const { zoom } = useCodex();
  return (
    <>
      <Section title="Qual estúdio faz o quê" text="A coleção comum é igual em todos. Os desenhos de assinatura só existem no estúdio que os criou: escolha a tatuagem e depois o destino.">
        <ul className="spots">{TATTOOS.map((s: Studio) => (
          <Tile key={s.name} url={wiki(s.image!, 620)} at={s.at} title={s.name} sub={`${s.look}, ${s.area}`} tag={s.ultimate ? 'Ultimate Edition' : undefined} body={() => <>
            <p>{s.text}{s.ultimate && ' Só abre com a Ultimate Edition.'}</p>
            {s.extra && <Photo url={wiki(s.extra, 560)} alt={`${s.name}: desenhos`} contain onClick={() => zoom(wiki(s.extra!, 1280))} />}
            {s.picks.length > 0 && <div><h3>Os que valem a visita</h3><Facts list={s.picks.map(([n, w, p]) => [n, [w, p].filter(Boolean).join(', ')])} /></div>}
            <div className="row"><MapButton title={s.name} ids={[s.at]} /></div></>} />
        ))}</ul>
      </Section>
      <Section title="Como desbloquear as especiais"><HowTo list={[
        ['Revistas', 'Dezessete revistas espalhadas liberam desenhos novos em qualquer estúdio. Estão logo abaixo.'],
        ['Mãos combinando', 'Com o relacionamento no nível máximo, passe com o casal na frente de um estúdio. Um deles convida, e cada um tatua a mão do outro.'],
        ['O mesmo desenho nos dois', 'Rose, Eastern Dragon, Love Me Nots e Together Forever estão no menu do Jason e da Lucia. Winged Skeletons também, no Electric Fang.'],
        ['Butterfly Lady, a secreta', 'No Electric Fang, à noite, jogue o fliperama DELUXX rosa e amarelo. O desenho aparece no menu das costas.'],
        ['Vice City Style', 'No Capítulo 4 surge uma categoria “Special” no menu.'],
        ['Zombie Deer', 'Encontre o gato preto de Grayson três vezes, em lugares diferentes, para abrir o escritório da revista.'],
      ]} /></Section>
      <MagList kinds={['tatuagem']} group={['tatuagens']} title="As 17 revistas de tatuagem" text="Escaneie com o WAiNK e faça o desenho em qualquer estúdio." />
      <Section title="Antes de sentar na cadeira"><HowTo list={[
        ['Contorno, sombra ou cor', 'Aperte para cima ou para baixo no desenho para trocar a versão. Cada uma tem um preço.'],
        ['Acima de $1.000', 'Só com conta no BuckMe. Tatuagem grande quase sempre passa disso.'],
        ['Tirar custa $250', 'As de assinatura só saem no estúdio que as fez. As que o Jason já tinha no começo não saem.'],
        ['Onde achar', 'Procure o coração laranja no mapa, ou Mapa, Estilo, Tatuagens.'],
      ]} /></Section>
      <Section title="Brincos e piercings" text="Também saem dos estúdios, na segunda aba do menu: sobrancelha, nariz e orelha, a partir de $45.">
        <ul className="gallery">{PIERCINGS.map(p => <li key={p}><Photo url={wiki(p, 300)} alt={p.includes('Lucia') ? 'Lucia com brinco' : 'Jason com brinco'} onClick={() => zoom(wiki(p, 1280))} /></li>)}</ul>
      </Section>
    </>
  );
}
function SalonTiles({ list, nails }: { list: Salon[]; nails?: boolean }) {
  return (
    <ul className="spots">{list.map(s => (
      <Tile key={s.name} url={s.image ? wiki(s.image, 620) : null} at={s.at} title={s.name} sub={nails && s.nails ? s.nails.join(', ') : `${s.kind}, ${s.area}`} tag={s.ultimate ? 'Ultimate Edition' : undefined} body={() => <>
        <p>{s.text}{s.ultimate && ' Só abre com a Ultimate Edition.'}</p>
        <Facts list={[['Bairro', s.area], ['Tipo', s.kind], ['Cabelo', 'Sim, para os dois'], ['Maquiagem', s.makeup ? 'Sim, para a Lucia' : 'Não'], ['Unhas', s.nails ? `Sim. Procure ${s.nails.join(', ')}` : 'Não']]} />
        <div className="row"><MapButton title={s.name} ids={[s.at]} /></div></>} />
    ))}</ul>
  );
}
function Hair() {
  const [kind, setKind] = useState<'Todos' | Salon['kind']>('Todos');
  return (
    <>
      <Section title="Onde cortar" text="Os cortes comuns são iguais em todos. Os de assinatura mudam de salão para salão.">
        <div className="toolbar"><Chips<'Todos' | Salon['kind']> label="Tipo" value={kind} onChange={setKind} options={(['Todos', 'Barbearia', 'Unissex', 'Salão de beleza'] as const).map(k => [k, k] as const)} /></div>
        <SalonTiles list={SALONS.filter(s => kind === 'Todos' || s.kind === kind)} />
      </Section>
      <Section title="Como conseguir os melhores"><HowTo list={[
        ['Para o Jason', 'Clip & Fade, em Stockyard: 6 cortes próprios e 21 criativos, os raspados com desenho, de $100 a $310.'],
        ['Para a Lucia', 'Lori Scott, em Watson Bay, tem oito penteados próprios. Com a Ultimate Edition, o Sara’s tem nove e cinco raspados coloridos.'],
        ['Tranças', 'Salon Belle e Fabiola’s, os dois em Rockridge.'],
        ['Preço', 'O comum da Lucia fica entre $52 e $95.'],
        ['Revistas', 'Sete cabelos da Lucia, sete do Jason e seis barbas só aparecem no menu depois que você lê a revista com o WAiNK.'],
      ]} /></Section>
      <MagList kinds={['cabelo-lucia']} group={['cabelo-lucia']} title="Revistas de cabelo da Lucia" text="São sete." />
      <MagList kinds={['cabelo-jason']} group={['cabelo-jason']} title="Revistas de cabelo do Jason" text="São sete." />
      <MagList kinds={['barba']} group={[]} title="Revistas de barba e bigode" text="São seis, só do Jason." />
    </>
  );
}
function Makeup() {
  return (
    <>
      <Section title="Unhas: os oito salões" text="Embaixo de cada nome estão os conjuntos que valem a visita. O menu separa unha curta e comprida."><SalonTiles nails list={SALONS.filter(s => s.nails)} /></Section>
      <Section title="Maquiagem: mais cinco lugares" text="Os oito de cima também maquiam. Estes maquiam, mas não fazem unha."><SalonTiles list={SALONS.filter(s => s.makeup && !s.nails)} /></Section>
      <Section title="Para durar e gastar menos"><HowTo list={[
        ['A maquiagem sai', 'Borra com o tempo e some na água. Deixe para depois do mergulho.'],
        ['Refazer', 'O visual grátis dá para refazer quando quiser. O do salão, só pagando outra vez.'],
        ['As cores comuns repetem', 'Black Gel e French Manicure aparecem em vários salões. Não atravesse a cidade por elas.'],
        ['Glossy Red Stars', 'Unha extra, de graça para quem tem o Vintage Vice City Pack.'],
        ['Dois de uma vez', 'Salon Belle e Fabiola’s ficam no mesmo bairro: em uma parada você vê dois menus.'],
      ]} /></Section>
      <MagList kinds={['maquiagem']} group={['maquiagem']} title="As oito revistas de maquiagem" text="Cada uma libera um visual que nenhum salão mostra antes." />
    </>
  );
}

function People() {
  const { state } = useCodex();
  const [role, setRole] = useState<'todos' | Role>('todos');
  const [query, setQuery] = useState('');
  const q = plain(query.trim());
  const over = (state?.current?.completion.story ?? 0) >= 100;
  const groups = ROLES.filter(r => role === 'todos' || r[0] === role).map(([r, name]) => [name, PEOPLE.filter(p => p.role === r && (!q || plain(`${p.name} ${p.where ?? ''} ${p.give ?? ''}`).includes(q)))] as const).filter(g => g[1].length);
  return (
    <>
      <section className="sect"><div className="toolbar"><input className="field" type="search" placeholder="Buscar nome ou lugar" aria-label="Buscar personagem" value={query} onChange={e => setQuery(e.target.value)} /><Chips<'todos' | Role> label="Grupo" value={role} onChange={setRole} options={[['todos', 'Todos'], ...ROLES]} /></div></section>
      {groups.map(([name, list]) => <Section key={name} title={name}><ul className="people">{list.map(p => <PersonCard key={p.name} p={p} over={over} />)}</ul></Section>)}
      {!groups.length && <p className="soft">Ninguém com esse nome.</p>}
    </>
  );
}
function PersonCard({ p, over }: { p: Person; over: boolean }) {
  const { zoom } = useCodex();
  const [open, setOpen] = useState(false);
  return (
    <li><button className="person" onClick={() => setOpen(true)}><Photo url={wiki(p.image, 300)} /><strong>{p.name}</strong><small>{p.where ?? ''}</small></button>
      {open && <Sheet label={p.name} onClose={() => setOpen(false)}><button className="portrait" aria-label="Ampliar retrato" onClick={() => zoom(wiki(p.image, 1280))}><Photo url={wiki(p.image, 620)} alt={p.name} contain /></button>
        <div className="sheet-body"><h2>{p.name}</h2><p>{p.text}</p><Facts list={[['Onde', p.where], ['Libera', p.give]]} />{p.late && <Spoiler over={over}>{p.late}</Spoiler>}{p.at && <div className="row"><MapButton title={p.name} ids={[p.at]} /></div>}</div></Sheet>}
    </li>
  );
}
/** Texto que conta parte da história: só aparece quando a pessoa pede, ou se já passou por ali. */
export function Spoiler({ over, children }: { over: boolean; children: ReactNode }) {
  const [show, setShow] = useState(over);
  return <div className="spoiler">{show ? <><h3>O que acontece</h3><p>{children}</p></> : <><h3><Icon id="segredos" />Spoiler da história</h3><p>Daqui para baixo tem o que acontece no jogo. Você ainda não chegou lá, ou o Codex não sabe se chegou.</p><button className="btn" onClick={() => setShow(true)}>Mostrar assim mesmo</button></>}</div>;
}
