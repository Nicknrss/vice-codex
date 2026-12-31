import { onSite, openLink, wiki } from '../api';
import { latest } from '../awards';
import { GOALS } from '../content/goals';
import { BEST } from '../content/missions';
import { SECRETS } from '../content/secrets';
import { useData, type Chapter } from '../data';
import { isDone, nearest, ratio, tally } from '../guide';
import { Projects } from '../Projects';
import { REPO } from '../report';
import { coverOf } from '../spots';
import { Bar, pct, Photo, photoOf, relative, Section, useCodex, type PageId } from '../ui';
import { AwardRow } from './Awards';
import { Download } from './Download';
import { Connect, saveName } from './Save';

export const TOP = SECRETS.filter(s => s.top).sort((a, b) => a.top! - b.top!);
export const Star = () => (
  <div className="star">
    <div><h2>Este guia ajudou você?</h2><p>Uma estrela no GitHub é grátis, leva dois segundos e faz mais gente achar o VIce Codex. É o que anima a gente a continuar.</p></div>
    <button className="btn" onClick={() => openLink(REPO)}>Dar uma estrela</button>
  </div>
);

export function Home({ art, place }: { art: string | null; place: string | null }) {
  const { state, goals, overall, awards, pack, go } = useCodex();
  const chapters = useData<Chapter[]>('missions');
  const save = state?.current;
  const tracking = !!save || goals.some(g => g.done !== null);
  const [first, ...rest] = nearest(goals);
  const won = latest(awards);
  const DOORS: [PageId, string | undefined, string, string, string | null][] = [
    ['armas', 'lendarias', 'Armas lendárias', 'Onde está cada uma, com foto', photoOf(pack, pack?.markers.find(m => m.id === 'unique-weapon-096'))],
    ['armas', 'montar', 'Monte sua arma', 'Silenciador, mira e pintura na hora', photoOf(pack, pack?.markers.find(m => m.id === 'unique-weapon-055'))],
    ['carros', undefined, 'Carros', 'Onde conseguir e a oficina ideal', wiki('Zorrusso-GTAVI-FrontQuarter.png', 400)],
    ['mapa', undefined, 'Mapa de Leonida', 'Ruas nítidas e só o que falta', `${import.meta.env.BASE_URL}map/tiles/jogo/2/6_5.webp`],
  ];
  return (
    <>
      <div className="hero">
        <div className="hero-art" style={{ backgroundImage: `url("${art ?? `${import.meta.env.BASE_URL}map/cover.webp`}")` }} aria-hidden="true" />
        <div className="wrap">
          <div>
            <h1>{save ? (place ? `Você parou em ${place}` : 'De volta a Leonida') : 'O guia completo de Leonida'}</h1>
            <p>{save ? `${saveName(save.label).name}, salvo ${relative(save.savedAt * 1000)}.` : 'Cada meta dos 100%, cada segredo e cada arma, com foto, passo a passo e o lugar no mapa.'}</p>
            <div className="row">
              {onSite && <button className="btn main" onClick={() => document.getElementById('baixar')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}>Baixar o app</button>}
              <button className={onSite ? 'btn' : 'btn main'} onClick={() => go('guia')}>{tracking ? 'Ver o que falta' : 'Abrir o guia 100%'}</button>
              <button className="btn" onClick={() => go('mapa')}>Abrir o mapa</button>
            </div>
          </div>
          {tracking && <button className="score" onClick={() => go('guia')}><span><strong className="num">{pct(overall)}</strong> do jogo</span><Bar value={(overall ?? 0) / 100} label="Progresso total" /><small className="num">{goals.filter(isDone).length} de {goals.length} metas concluídas</small></button>}
        </div>
      </div>
      <div className="wrap" style={{ paddingBottom: 80 }}>
        {onSite && <Download />}
        {!onSite && !tracking && state && <Section title="Onde você joga?" text="Ligue seu save e o guia marca sozinho o que já está feito. Só leitura: nada é gravado no save."><Connect /></Section>}
        <div className="doors">{DOORS.map(([p, id, t, d, img]) => <button key={t} className={`door${id === 'montar' ? ' near' : ''}`} onClick={() => go(p, id)}>{img && (p === 'mapa' ? <span className="photo"><img src={img} alt="" /></span> : <Photo url={img} />)}<span><strong>{t}</strong><small>{d}</small></span></button>)}</div>
        {first && tracking && (
          <Section title="O que está mais perto de fechar">
            <div className="next">
              <button className="lead" onClick={() => go('guia', first.id)}>
                <Photo url={coverOf(pack, GOALS[first.id])} />
                <div><h3>{first.name}</h3><p>{GOALS[first.id].intro}</p><p><b className="num">{tally(first)}</b></p><Bar value={ratio(first)} label={first.name} /></div>
              </button>
              <ul className="lines">
                {rest.slice(0, 6).map(g => <li key={g.id}><button className="line" onClick={() => go('guia', g.id)}><strong>{g.name}</strong><em className="num">{tally(g)}</em><Bar value={ratio(g)} label={g.name} /></button></li>)}
              </ul>
            </div>
          </Section>
        )}
        <Section title="Segredos que valem a viagem" text="Os mais comentados, com requisitos e passo a passo." tools={<button className="link" onClick={() => go('segredos')}>Ver todos os segredos</button>}>
          <div className="mosaic">
            {TOP.slice(0, 5).map(s => <button key={s.id} className="lead" onClick={() => go('segredos', s.id)}><Photo url={coverOf(pack, s, 640)} /><div><h3>{s.title}</h3><p>{s.intro.split(/(?<=[.?!”])\s/)[0]}</p></div></button>)}
          </div>
        </Section>
        <Section title="As melhores missões" tools={<button className="link" onClick={() => go('missoes')}>Ver as missões por capítulo</button>}>
          <div className="missions">
            {BEST.slice(0, 6).map(([name, text]) => (
              <button key={name} className="mission" style={{ gridTemplateColumns: '96px 1fr' }} onClick={() => go('missoes', name)}>
                <Photo url={missionImage(chapters, name)} /><span><strong>{name}</strong><small>{text}</small></span>
              </button>
            ))}
          </div>
        </Section>
        {won.length > 0 && <Section title="Suas últimas conquistas" tools={<button className="link" onClick={() => go('conquistas')}>Ver as {awards.length}</button>}><ul className="awards">{won.slice(0, 4).map(a => <AwardRow key={a.id} a={a} />)}</ul></Section>}
        <Projects />
        <Star />
      </div>
    </>
  );
}
export const missionImage = (chapters: Chapter[] | null, name: string, width = 180) => {
  const m = chapters?.flatMap(c => c.missions).find(x => x.name.toLowerCase() === name.toLowerCase());
  return m?.image ? wiki(m.image, width) : null;
};
