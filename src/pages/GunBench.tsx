import { useEffect, useMemo, useRef, useState } from 'react';
import { delta, effect, LABELS, fmt, usd, weaponId } from '../arms';
import { wiki } from '../api';
import { GUN_STORES } from '../content/shops';
import { COLORS, METALS, paintOf, RACKS, rackOf, WRAPS } from '../content/wraps';
import type { Arsenal, Weapon } from '../data';
import { bare, drawGun, frame, labelOf, partsOf, partUrl, SLOT_NAMES, slotOf, slotsOf, useKit, wear, worn, type Kit } from '../kit';
import { tile, type Paint } from '../paint';
import { RealLife } from '../RealLife';
import { report } from '../report';
import { Tell } from '../Tell';
import { Bar, Chips, Icon, Photo, useCodex } from '../ui';

type Picks = Record<string, string>;
const PAINT = 'pintura';
/** 'pintura' é a arma toda; 'pintura:Stock', só a coronha. */
const paintKey = (area: string) => (area === 'body' ? PAINT : `${PAINT}:${area}`);
/** O id da arma nas fotos da gta.wiki, tirado do nome da foto dela. */
const kitId = (w: Weapon) => w.image?.match(/^(.+)-GTAVI\.png$/)?.[1] ?? null;
const WIKI_GROUP: Record<string, string[]> = { Barrel: ['Barrels'], Bolt: ['Bolts'], Foregrip: ['Foregrips'], IronSight: ['Iron Sights'], Light: ['Lights'], Magazine: ['Magazines'], Optic: ['Optics'], Stock: ['Stocks'], Suppressor: ['Suppressors'], Muzzle: ['Suppressors'] };
const offer = (w: Weapon, key: string) => w.parts.find(p => WIKI_GROUP[slotOf(key)]?.includes(p[0]) && bare(p[1]) === bare(key.slice(key.indexOf('-') + 1)));

/** A peça sozinha, recortada da foto da arma. */
function PartPic({ kit, k }: { kit: Kit; k: string }) {
  const { t, b, c, same } = kit.parts[k];
  const [bw, bh] = [b[2] - b[0], b[3] - b[1]];
  const w = Math.max(bw, bh * 1.7, 90) * 1.16;
  const h = w / 1.7;
  const id = `c-${kit.id}-${k}`;
  return (
    <svg className="part-pic" viewBox={`${b[0] - (w - bw) / 2} ${b[1] - (h - bh) / 2} ${w} ${h}`} aria-hidden="true">
      {!same && <clipPath id={id}><path d={c} clipRule="evenodd" /></clipPath>}
      <image href={partUrl(kit, k)} x={t[1]} y={t[2]} width={960 * t[0]} clipPath={same ? undefined : `url(#${id})`} />
    </svg>
  );
}
/** Uma amostra da pintura. */
function Swatch({ p }: { p: Paint }) {
  const bg = useMemo(() => (p.kind === 'solid' || p.kind === 'metal' ? undefined : `url(${tile(p).toDataURL()})`), [p]);
  return <i className={`sample${p.kind === 'metal' ? ' metal' : ''}`} style={{ backgroundColor: p.c[0], backgroundImage: bg }} aria-hidden="true" />;
}

/** A arma montada, redesenhada a cada peça. */
function Stage({ kit, picks, paints, name }: { kit: Kit; picks: Picks; paints: Record<string, Paint>; name: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(true);
  useEffect(() => {
    let live = true;
    setBusy(true);
    drawGun(kit, picks, paints).then(done => {
      if (!live) return;
      const [x0, y0, x1, y1] = frame(kit, picks);
      const c = document.createElement('canvas');
      [c.width, c.height] = [x1 - x0, y1 - y0];
      c.getContext('2d')!.drawImage(done, -x0, -y0);
      c.setAttribute('role', 'img');
      c.setAttribute('aria-label', `${name} montada: ${worn(kit, picks).map(labelOf).join(', ') || 'de fábrica'}`);
      box.current!.replaceChildren(c);
      setError(''); setBusy(false);
    }).catch(e => { if (live) { setError(String(e.message ?? e)); setBusy(false); } });
    return () => { live = false; };
  }, [kit, picks, paints, name]);
  return <><div ref={box} className={`gun-canvas${busy ? ' busy' : ''}`} />{error && <p className="err" role="alert">{error}</p>}</>;
}

export function GunBench({ data }: { data: Arsenal }) {
  const { goals, openMap, builds, setBuild, go } = useCodex();
  const [cls, setCls] = useState(() => data.classes.find(c => c.weapons.some(w => w.name === 'Duke 556'))!.id);
  const [name, setName] = useState('Duke 556');
  const [picks, setPicks] = useState<Picks>({});
  const [tab, setTab] = useState('');
  const [area, setArea] = useState('body');
  const w = data.classes.flatMap(c => c.weapons).find(x => x.name === name)!;
  const kit = useKit(kitId(w));
  const pickGun = (n: string) => { setName(n); setPicks(builds[`arma:${n}`]?.picks ?? {}); setArea('body'); };
  const paints = useMemo(() => Object.fromEntries(Object.entries(picks).filter(([k]) => k.startsWith(PAINT)).map(([k, v]) => [k.slice(PAINT.length + 1) || 'body', paintOf(v)] as const).filter((x): x is [string, Paint] => !!x[1])), [picks]);

  const slots = kit ? slotsOf(kit) : [];
  const tabs = [...slots, PAINT];
  const now = tabs.includes(tab) ? tab : tabs[0];
  const on = kit ? worn(kit, picks) : [];
  const priced = on.map(k => ({ k, p: offer(w, k) }));
  const stats = w.stats.map((v, i) => Math.max(0, Math.min(10, priced.reduce((n, x) => n + (x.p ? delta(x.p[3])[i] : 0), v))));
  const known = priced.filter(x => x.p?.[2]);
  const areas = kit ? ['body', ...slots.filter(s => kit.areas[s] || on.some(k => slotOf(k) === s))] : [];
  const at = areas.includes(area) ? area : 'body';
  const painted = picks[paintKey(at)];
  const paint = (id: string | null) => setPicks(p => { const n = { ...p }; if (id && id !== n[paintKey(at)]) n[paintKey(at)] = id; else delete n[paintKey(at)]; return n; });

  // onde ir: a loja da pintura primeiro, se ela também vender a arma
  const range = goals.find(g => g.id === 'range');
  const medals = range?.done ?? null;
  const allGold = !!range && medals !== null && medals >= range.goal;
  const wants = Object.entries(picks).filter(([k]) => k.startsWith(PAINT)).map(([k, id]) => {
    const metal = METALS.find(m => m[0].id === id);
    const wrap = id.startsWith('estampa:') ? id.slice(8) : null;
    const rack = wrap ? rackOf(wrap) : null;
    const gold = metal?.[2] === 'medalhas' && allGold;
    return { area: k === PAINT ? 'body' : k.slice(PAINT.length + 1), id, name: wrap ?? metal?.[0].name ?? paintOf(id)?.name ?? id, store: rack ? (GUN_STORES[rack.store] || rack.store.includes('Range') || rack.store.includes('Ranch') ? rack.store : null) : gold ? null : metal && metal[2] !== 'qualquer' && metal[2] !== 'medalhas' ? metal[2] : null, medals: metal?.[2] === 'medalhas' && !allGold, price: rack?.price ?? metal?.[1] ?? null, wrap, rack };
  });
  const special = [...new Set(wants.map(x => x.store).filter((x): x is string => !!x))];
  const shop = w.stores.find(s => special.includes(s[0])) ?? w.stores.find(s => GUN_STORES[s[0]]) ?? w.stores[0];
  const sold = !!shop || !!w.price;
  const stops = [{ store: shop?.[0] ?? 'Ammu-Nation', area: shop?.[1] !== '—' ? shop?.[1] : '', gun: true }, ...special.filter(s => s !== shop?.[0]).map(s => ({ store: s, area: '', gun: false }))];
  const cost = (w.price ?? 0) + known.reduce((n, x) => n + x.p![2]!, 0) + wants.reduce((n, x) => n + (x.price ?? 0), 0);
  const pins = stops.map(s => GUN_STORES[s.store]).filter(Boolean) as string[];
  const id = `arma:${name}`;
  const kept = JSON.stringify(builds[id]?.picks ?? {}) === JSON.stringify(picks);
  const mine = Object.entries(builds).filter(b => b[1].type === 'arma');
  const changes = Object.keys(picks).length;

  return (
    <section className="sect">
      <div className="toolbar"><Chips label="Classe" value={cls} onChange={setCls} options={data.classes.map(c => [c.id, c.name] as const)} /></div>
      <div className="gunrow" data-tour="gunrow">{data.classes.find(c => c.id === cls)!.weapons.map(x => <button key={x.name} className="gun" aria-pressed={x.name === name} onClick={() => pickGun(x.name)}><Photo url={x.image && wiki(x.image)} contain /><strong>{x.name}</strong><small className="num">{usd(x.price)}</small></button>)}</div>
      <div className="bench">
        <div>
          <div className="workbench" data-tour="gunstage">
            {kit ? <Stage kit={kit} picks={picks} paints={paints} name={w.name} /> : <Photo url={w.image && wiki(w.image, 900)} contain alt={w.name} />}
            <div className="workbench-foot">
              <div><h2>{w.name}</h2><p>{changes ? [...on.map(labelOf), ...wants.map(x => x.name)].join(', ') : 'De fábrica'}</p></div>
              <div className="row"><button className="btn small" disabled={!changes} onClick={() => setPicks({})}>Voltar ao de fábrica</button></div>
            </div>
          </div>
          <div className="statline num">{LABELS.map((n, i) => { const d = stats[i] - w.stats[i]; return <div key={n}><span>{n}</span><b>{fmt(stats[i])}</b>{Math.abs(d) > 0.04 && <em className={d > 0 ? 'up' : 'down'}>{d > 0 ? '+' : '−'}{fmt(Math.abs(d))}</em>}<Bar value={stats[i] / 10} label={n} /></div>; })}</div>
          {kit && <>
            <div className="slot-tabs" role="tablist" aria-label="Encaixes" data-tour="gunslots">{tabs.map(s => { const has = s === PAINT ? wants.length > 0 : on.some(k => slotOf(k) === s); return <button key={s} role="tab" aria-selected={s === now} onClick={() => setTab(s)}>{s === PAINT ? 'Pintura' : SLOT_NAMES[s]}{has && <i aria-label="alterado" />}</button>; })}</div>
            {now !== PAINT ? (
              <div className="tiles" key={kit.id + now}>
                {!kit.must?.includes(now) && <button className="tile stock" aria-pressed={!on.some(k => slotOf(k) === now)} onClick={() => setPicks(p => wear(p, now, null))}><span className="part-pic none"><Icon id="close" /></span><strong>{['Suppressor', 'Optic', 'Foregrip', 'Light', 'Muzzle', 'Saddle', 'Magwell'].includes(now) ? 'Sem peça' : 'De fábrica'}</strong></button>}
                {partsOf(kit, now).map(k => {
                  const p = offer(w, k);
                  const is = on.includes(k);
                  return <button key={k} className="tile" aria-pressed={is} onClick={() => setPicks(x => wear(x, now, x[now] === k.slice(now.length + 1) ? null : k.slice(now.length + 1)))}><PartPic kit={kit} k={k} /><strong>{labelOf(k)}</strong><small className="num">{p ? [p[2] ? usd(p[2]) : 'grátis', effect(p[3])].filter(Boolean).join(', ') : ''}</small></button>;
                })}
              </div>
            ) : (
              <div className="paints">
                <Chips label="Onde pintar" value={at} onChange={setArea} options={areas.map(a => [a, SLOT_NAMES[a]] as const)} />
                <h3>Cores</h3>
                <div className="samples">{COLORS.map(p => <button key={p.id} className="dot" title={p.name} aria-label={p.name} aria-pressed={painted === p.id} onClick={() => paint(p.id)}><Swatch p={p} /></button>)}</div>
                <h3>Metais especiais</h3>
                <div className="tiles small">{METALS.map(([p, price]) => <button key={p.id} className="tile" aria-pressed={painted === p.id} onClick={() => paint(p.id)}><Swatch p={p} /><strong>{p.name}</strong><small className="num">{usd(price)} por peça</small></button>)}</div>
                {at === 'body' && <><h3>Estampas</h3><p className="soft">Cobrem o metal; madeira e pente guardam a cor. O desenho é nosso, feito pelo nome da estampa: no jogo ele muda um pouco.</p>
                  <div className="tiles small">{WRAPS.map(p => { const r = rackOf(p.name); return <button key={p.id} className="tile" aria-pressed={painted === p.id} onClick={() => paint(p.id)}><Swatch p={p} /><strong>{p.name}</strong><small className="num">{r.price ? `${usd(r.price)}, ${r.store}` : 'Grátis com conta Rockstar'}</small></button>; })}</div>
                  <details className="more-wraps"><summary>Estampas que ainda não sabemos desenhar</summary><p className="soft">Existem no jogo, mas o nome não mostra como são. Tem uma foto? Mande e ela entra aqui.</p>
                    <ul>{RACKS.map(r => [r, r.names.filter(n => !WRAPS.some(x => x.name === n))] as const).filter(x => x[1].length).map(([r, names]) => <li key={r.store}><strong>{r.store}</strong> <span className="num soft">{usd(r.price)}</span><br />{names.join(', ')}</li>)}</ul>
                    <button className="btn small" onClick={() => report('pintura', { arma: w.name })}>Mandar foto de uma estampa</button></details></>}
              </div>
            )}
          </>}
          <div className="origin"><RealLife kind="guns" name={w.name} /></div>
          {!kit && !kitId(w) && <p className="soft">Esta arma não aceita peças.</p>}
          <p className="soft fine">Fotos da gta.wiki, montadas aqui. Alguns encaixes ficam a poucos pixels do lugar.</p>
        </div>
        <aside className="plan" aria-live="polite" data-tour="gunplan">
          <h2>Como fazer no jogo</h2>
          {sold ? <ol>{stops.map((s, i) => <li key={s.store}><h3>{s.store}</h3>{s.area ? <small>{s.area}</small> : <small>{i ? 'Só esta loja tem a pintura' : shop ? '' : 'Ainda não se sabe qual loja vende este modelo'}</small>}
            <ul>{s.gun && <li>Compre a <b>{w.name}</b> por {usd(w.price)}.</li>}{s.gun && on.length > 0 && <li>MODIFY, Attachments: <b>{on.map(labelOf).join(', ')}</b>.</li>}
              {wants.filter(x => (x.store ?? stops[0].store) === s.store).map(x => <li key={x.area}>{x.wrap ? 'Cosmetics, Wraps' : METALS.some(m => m[0].id === x.id) ? 'Cosmetics, Colors, Special Colors' : 'Cosmetics, Colors'}: <b>{x.name}</b>{x.area !== 'body' && ` em ${SLOT_NAMES[x.area].toLowerCase()}`}{x.price ? `, ${usd(x.price)}` : ''}.</li>)}</ul></li>)}</ol>
            : <p>Esta não vende em loja. Arma pega de inimigo não aceita peça nem pintura. <button className="link" onClick={() => go('armas', weaponId(w.name))}>Ver as versões únicas</button></p>}
          {wants.some(x => x.medals) && <p className="note">O dourado polido pede as 42 medalhas de ouro nos estandes{medals !== null && ` (você tem ${medals})`}. O acetinado vende na Woodhatch, sem desafio. <button className="link" onClick={() => go('guia', 'range')}>Ver como ganhar</button></p>}
          {sold && <p>Total que já se sabe: <b className="num">{usd(cost)}</b>{on.length > known.length && `. Falta o preço de ${on.length - known.length === 1 ? 'uma peça' : `${on.length - known.length} peças`}.`}</p>}
          {pins.length > 0 && <button className="btn main" onClick={() => openMap({ title: `Lojas para a ${w.name}`, ids: pins, ...(pins.length === 1 && { focus: pins[0] }) })}><Icon id="pin" />Marcar no mapa</button>}
          <button className="btn" disabled={kept} onClick={() => setBuild(id, changes ? { type: 'arma', name, picks } : null)}>{kept && changes ? <><Icon id="check" />Montagem guardada</> : 'Guardar montagem'}</button>
          {mine.length > 0 && <div><h3>Guardadas</h3>{mine.map(([k, b]) => <div key={k} className="row"><button className="link" onClick={() => { setCls(data.classes.find(c => c.weapons.some(x => x.name === b.name))!.id); pickGun(b.name); }}>{b.name}</button><button className="icon-btn" aria-label={`Apagar a montagem da ${b.name}`} onClick={() => setBuild(k, null)}><Icon id="close" /></button></div>)}</div>}
        </aside>
      </div>
      <Tell kind="arma" title="Sabe o preço ou a loja de uma peça?" text="Muita peça ainda está sem preço aqui. Olhe no balcão e conte para a gente: entra na próxima versão." about={{ nome: w.name }} wrong={`Montador: ${w.name}`} />
    </section>
  );
}
