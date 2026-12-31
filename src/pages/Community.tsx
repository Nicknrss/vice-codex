import { image, openLink, wikiAt } from '../api';
import type { Community as Content } from '../community';
import { REPO, report, type Kind } from '../report';
import { Icon, PageHead, Section, useCodex } from '../ui';
import { Star } from './Home';

const ASKS: [Kind, string, string, string][] = [
  ['missao', 'missoes', 'Uma missão', 'Fez uma que não está aqui? Conte como apareceu.'],
  ['arma', 'armas', 'Uma arma ou peça', 'Lendária nova, loja ou preço diferente.'],
  ['pintura', 'star', 'Uma pintura de arma', 'Nome, loja, preço e uma foto.'],
  ['carro', 'carros', 'Um veículo', 'Onde achou, em que horário e qual oficina o WAiNK indica.'],
  ['codigo', 'codigos', 'Um código', 'De cofre, porta, garagem ou cheat.'],
  ['conquista', 'conquistas', 'Uma dica de conquista', 'O jeito mais rápido que você achou.'],
  ['guia', 'guia', 'Um guia inteiro', 'Requisitos, passos e lugar, do seu jeito.'],
  ['erro', 'flag', 'Um erro no guia', 'Lugar trocado, passo que não funciona, texto errado.'],
  ['app', 'settings', 'Um problema no app', 'Save que não abre, tela travada.'],
];
export function Community({ content }: { content: Content | null }) {
  const { go } = useCodex();
  return (
    <div className="page"><div className="wrap">
      <PageHead page="comunidade" title="Comunidade">O Codex cresce com quem joga. O que for conferido entra no app de todo mundo, sem esperar versão nova.</PageHead>
      <button className="found" data-tour="tell" onClick={() => report('segredo')}>
        <img src={image(wikiAt('3DUniversePortal-GTAVI.png', 960))} alt="" />
        <span><strong>Descobri um segredo ou evento novo</strong><small>Conte onde foi e como apareceu. A gente confere no jogo e coloca no guia, com o seu usuário no crédito.</small><em>Relatar para a gente<Icon id="next" /></em></span>
      </button>
      <div className="asks">{ASKS.map(([kind, icon, title, text]) => <button key={title} onClick={() => report(kind)}><Icon id={icon} /><span><strong>{title}</strong><small>{text}</small></span><Icon id="next" /></button>)}
        <button onClick={() => go('mapa')}><Icon id="mapa" /><span><strong>Um lugar no mapa</strong><small>Clique com o botão direito no ponto certo. A posição vai junto.</small></span><Icon id="next" /></button></div>
      <p className="soft" style={{ marginTop: 14 }}>Você responde aqui, e o GitHub abre com tudo preenchido para enviar, com uma conta grátis. Antes de entrar no guia, cada relato é conferido e comparado com o que já existe. <button className="link" onClick={() => openLink(`${REPO}/issues`)}>Ver o que já foi enviado</button></p>
      {content?.notices.map(n => <Section key={n.title} title={n.title}><p>{n.text} {n.url && <button className="link" onClick={() => openLink(n.url!)}>Saiba mais</button>}</p></Section>)}
      {!!content?.guides.length && <Section title="Guias dos jogadores"><div className="split">{content.guides.map(g => <article key={g.title}><h3>{g.title}</h3><p className="soft">Por {g.author}</p><p>{g.text}</p>{g.steps && <ol className="steps">{g.steps.map(s => <li key={s}><span>{s}</span></li>)}</ol>}</article>)}</div></Section>}
      {!!content?.places.length && <Section title="Locais enviados"><p>{content.places.length} locais da comunidade já estão no mapa.</p></Section>}
      <Star />
    </div></div>
  );
}
