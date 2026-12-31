import { useMemo, useState, type ReactNode } from 'react';
import { usd } from '../arms';
import { wiki } from '../api';
import { SHOPS, SPECIALTY, type ShopId } from '../content/shops';
import { useData, type VehicleClass } from '../data';
import { SpotCard } from '../spots';
import { LOCALE } from '../strings';
import { Tell } from '../Tell';
import { Chips, Icon, PageHead, Photo, plain, Section, useCodex } from '../ui';

/** Sem oficina: o que é de água, ar e serviço fica só no guia de veículos descobertos. */
export const OUT = new Set(['Barcos', 'Aeronaves', 'Militares', 'Industriais', 'Emergência', 'Transporte', 'Caminhões']);
type Vehicle = VehicleClass['vehicles'][number];

/** A especialidade que o jogo mostra, quando já se sabe; senão, a nossa sugestão pelo tipo do carro. */
function workshop(v: Vehicle): { kind: string; sure: boolean } | null {
  const known = v.specialist && v.specialist !== 'none' ? v.specialist : null;
  return known ? { kind: known, sure: true } : v.style ? { kind: v.style, sure: false } : null;
}
export function Garage({ id }: { id?: string }) {
  const data = useData<VehicleClass[]>('vehicles');
  const { go } = useCodex();
  const [cls, setCls] = useState('Superesportivos');
  const [query, setQuery] = useState('');
  const classes = useMemo(() => (data ?? []).filter(c => !OUT.has(c.name)), [data]);
  if (!data) return null;
  const chosen = id ? data.flatMap(c => c.vehicles).find(v => v.name === id) : undefined;
  if (chosen) return <CarPage key={chosen.name} v={chosen} cls={data.find(c => c.vehicles.includes(chosen))!.name} />;
  const q = plain(query.trim());
  const list = classes.filter(c => q || c.name === cls).flatMap(c => c.vehicles).filter(v => !v.bike && (!q || plain(v.name).includes(q)));
  return (
    <div className="page"><div className="wrap">
      <PageHead page="carros" title="Carros">Escolha um carro ou uma moto para ver onde conseguir e qual é a oficina ideal para ele.</PageHead>
      <div className="toolbar"><input className="field" type="search" placeholder="Buscar pelo nome" aria-label="Buscar veículo" value={query} onChange={e => setQuery(e.target.value)} />
        {!q && <Chips label="Classe" value={cls} onChange={setCls} options={classes.map(c => [c.name, c.name] as const)} />}</div>
      <div className="cars" data-tour="cars">{list.map(v => { const w = workshop(v); return <button key={v.name} className="car" onClick={() => go('carros', v.name)}><Photo url={wiki(v.image, 300)} /><strong>{v.name}</strong>{w && <small>{SHOPS[SPECIALTY[w.kind][1][0]].name}</small>}</button>; })}</div>
      {!list.length && <p className="soft">Nenhum veículo com esse nome.</p>}
      <Tell kind="carro" title="Falta um carro?" text="Conte o nome e onde você achou. A gente confere e coloca na próxima versão." wrong="Carros" />
    </div></div>
  );
}

const LOCK: Record<string, string> = { locked: 'Trancado', keycloner: 'Só abre com o Key Cloner', unlocked: 'Destrancado' };
const TRACKER: Record<string, string> = { none: 'sem rastreador', standard: 'com rastreador comum', advanced: 'com rastreador avançado', military: 'com rastreador militar' };
const STEP = 6;
function CarPage({ v, cls }: { v: Vehicle; cls: string }) {
  const { go, pack, openMap, regionOf, zoom } = useCodex();
  const [all, setAll] = useState(false);
  const spots = useMemo(() => {
    const rank = (i: string) => (i.startsWith('vehicle-spawn') ? 0 : i.startsWith('standout') ? 1 : 2);
    return (v.at ?? []).flatMap(i => pack?.markers.find(m => m.id === i) ?? []).sort((a, b) => rank(a.id) - rank(b.id));
  }, [v, pack]);
  const regions = useMemo(() => { const n = new Map<string, number>(); for (const m of spots) { const r = regionOf(m); if (r) n.set(r, (n.get(r) ?? 0) + 1); } return [...n].sort((a, b) => b[1] - a[1]).slice(0, 4).map(r => r[0]); }, [spots, regionOf]);
  const show = () => openMap({ title: v.name, ids: spots.map(m => m.id), ...(spots.length === 1 && { focus: spots[0].id }) });
  const w = v.waink;
  const lock = w && [w.access && LOCK[w.access], w.security === 'alarmed' ? 'com alarme' : w.security === 'none' && 'sem alarme', w.tracker && TRACKER[w.tracker]].filter(Boolean).join(', ');
  return (
    <div className="page"><div className="wrap">
      <button className="crumb" onClick={() => go('carros')}><Icon id="back" />Carros</button>
      <div className="car-top">
        <Photo url={wiki(v.image, 1100)} alt={v.name} onClick={() => zoom(wiki(v.image, 1280))} />
        <div>
          <h1>{v.name}</h1><p className="soft">{cls}</p>
          <section data-tour="carwhere"><h2>Onde conseguir</h2>
            {v.where ? <p>{v.where}</p> : !spots.length && <p>{v.traffic ? 'Roda no trânsito de Leonida. Ainda não temos um lugar certo onde ele sempre aparece.' : 'Ainda não temos um lugar confirmado para ele.'}</p>}
            {spots.length > 0 && <p>{spots.length === 1 ? 'Há um lugar conhecido' : `Há ${spots.length} lugares conhecidos`}{regions.length > 0 && `: ${new Intl.ListFormat(LOCALE).format(regions)}`}.</p>}
            {lock && <p className="soft">{lock}.{!!w?.register && ` Registrar em seu nome custa ${usd(w.register)}.`}</p>}
            {spots.length > 0 && <button className="btn main" onClick={show}><Icon id="pin" />{spots.length > 1 ? `Ver os ${spots.length} no mapa` : 'Ver no mapa'}</button>}
          </section>
          <Workshop v={v} />
        </div>
      </div>
      {spots.length > 0 && <Section title="Os lugares" text="Os veículos comuns podem não estar lá na hora: volte em outro horário. As versões especiais têm lugar fixo.">
        <ul className="spots">{spots.slice(0, all ? undefined : STEP).map(m => <SpotCard key={m.id} m={m} title={v.name} />)}</ul>
        {!all && spots.length > STEP && <button className="btn more" onClick={() => setAll(true)}>Mostrar todos ({spots.length})</button>}
      </Section>}
      <Tell kind="carro" title={spots.length ? 'Achou em outro lugar?' : 'Sabe onde ele aparece?'} text="Conte onde e em que horário. A gente confere e coloca na próxima versão." about={{ nome: v.name }} wrong={`Carro: ${v.name}`} />
    </div></div>
  );
}

function Workshop({ v }: { v: Vehicle }) {
  const w = workshop(v);
  if (!w) return <section data-tour="carshop"><h2>Oficina ideal</h2><p>Nenhuma indicada para este veículo.</p></section>;
  const [name, shops] = SPECIALTY[w.kind];
  const paid = shops.every(s => SHOPS[s].ultimate);
  // quem não tem a Ultimate Edition precisa de outra opção
  const other = paid && v.style && v.style !== w.kind ? SPECIALTY[v.style][1].find(s => !SHOPS[s].ultimate) : undefined;
  return (
    <section data-tour="carshop"><h2>Oficina ideal</h2>
      <Shop id={shops[0]}>{SHOPS[shops[0]].ultimate && 'Só abre com a Ultimate Edition.'}</Shop>
      {other && <Shop id={other}>Sem a Ultimate Edition, a que mais combina com ele.</Shop>}
      <p className="soft">{w.sure ? `Especialidade no WAiNK: ${name.toLowerCase()}.` : 'É a nossa sugestão pelo tipo do veículo. Confira no WAiNK: dentro do carro, a oficina certa aparece no mapa do jogo com uma chave azul.'}</p>
    </section>
  );
}
function Shop({ id, children }: { id: ShopId; children?: ReactNode }) {
  const { openMap } = useCodex();
  const s = SHOPS[id];
  return <div className="shop-line"><div><strong>{s.name}</strong><span>{s.area}. {s.focus}.</span>{children && <small>{children}</small>}</div><button className="btn" onClick={() => openMap({ title: s.name, ids: [s.at], focus: s.at })}><Icon id="pin" />Ver no mapa</button></div>;
}
