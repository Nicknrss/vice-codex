import { openLink } from './api';
import { Section } from './ui';

const GIT = 'https://github.com/Nicknrss/';
/** Os outros projetos do Nicknrss. [arquivo do logo, nome, o que faz, onde abre, texto do botão] */
export const PROJECTS = [
  ['vicestation', 'VIceStation', 'O começo de tudo no PC: instala o port certo para a sua placa de vídeo, ajusta o jogo e guarda seus saves.', `${GIT}VIceStation`, 'Baixar o VIceStation'],
  ['vicemenu', 'VIceMenu', 'O menu dentro do jogo. Troque de personagem e crie veículos, só no modo história.', `${GIT}VIceMenu`, 'Ver o VIceMenu'],
  ['vicetuberadio', 'VIceTubeRadio', 'O YouTube Music vira uma estação do rádio do carro, com o celular de controle remoto. Versão inicial.', `${GIT}VIceTubeRadio`, 'Ver o VIceTubeRadio'],
  ['pywel-codex', 'Pywel Codex', 'O irmão mais velho do VIce Codex: mapa, guias e 100% de Crimson Desert, também lendo o seu save.', 'https://pywel-codex.github.io/', 'Abrir o Pywel Codex'],
] as const;
export const Projects = ({ title = 'Do mesmo autor' }: { title?: string }) => (
  <Section title={title} text="Todos grátis, e cada um funciona sozinho.">
    <ul className="projects" data-tour="projects">{PROJECTS.map(([id, name, text, url, cta]) => (
      <li key={id}><img src={`${import.meta.env.BASE_URL}projects/${id}.webp`} width={80} height={80} alt="" loading="lazy" /><div><h3>{name}</h3><p>{text}</p><button className="link" onClick={() => openLink(url)}>{cta}</button></div></li>
    ))}</ul>
  </Section>
);
