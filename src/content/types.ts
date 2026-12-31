/** Um grupo de lugares do mapa: por categoria (e tipo) ou por id. */
export interface Spots { title: string; text?: string; cats?: string[]; types?: string[]; match?: RegExp; ids?: string[] }
/** Uma página de guia: serve para as metas dos 100%, os segredos e as missões secundárias. */
export interface Page {
  id: string;
  title: string;
  /** O que é, em uma ou duas frases. */
  intro: string;
  /** Requisitos: capítulo, personagem, horário. */
  needs?: [string, string][];
  steps?: string[];
  tips?: string[];
  /** O que pode dar errado ou o que as fontes ainda não confirmam. */
  warn?: string;
  reward?: string;
  spots?: Spots[];
  /** Listas em texto: contatos, desafios, códigos. */
  lists?: { title: string; text?: string; items: [string, string][] }[];
  /** Marcador cuja foto abre a página. */
  photo?: string;
  /** Arquivo da gta.wiki, em alta. Vale mais que a foto do marcador. */
  image?: string;
  /** Fotos com legenda: arquivo da gta.wiki e o que ela mostra. */
  shots?: [string, string][];
  sources?: (keyof typeof SOURCES)[];
}
export const SOURCES = {
  map: ['Open GTA 6 Map', 'https://github.com/fbritoferreira/gta6'],
  wiki: ['gta.wiki', 'https://gta.wiki/w/Grand_Theft_Auto_VI'],
  power: ['PowerPyx', 'https://www.powerpyx.com/gta-6-all-challenges-guide/'],
  things: ['allthings.how', 'https://allthings.how/gta-6-challenges-list/'],
  gg: ['GAMES.GG', 'https://games.gg/gta-6/guides/'],
  shack: ['Shacknews', 'https://www.shacknews.com/'],
  keen: ['KeenGamer', 'https://www.keengamer.com/'],
  itemlevel: ['Item Level', 'https://itemlevel.net/'],
  playday: ['playday.one', 'https://playday.one/'],
  droid: ['The Droid Guy', 'https://thedroidguy.com/'],
  gamer: ['TheGamer', 'https://www.thegamer.com/grand-theft-auto-6-gta-6-achievement-trophy-guide/'],
  saver: ['Timesaver', 'https://timesaver.gg/blog/gta-6-trophy-list'],
  leonida: ['Open Leonida', 'https://openleonida.com/guides/gta-vi-easiest-trophies-platinum/'],
  rant: ['GameRant', 'https://gamerant.com/gta-6-trophy-guide-achievements-list/'],
  chalk: ['Nerds Chalk', 'https://nerdschalk.com/'],
  scoop: ['The GTA Scoop', 'https://gtascoop.com/guides/gta-6-easter-eggs-and-secrets/'],
  aside: ['GTA Side', 'https://gtaside.com/tips/gta6/easter-eggs/'],
  fextra: ['Fextralife', 'https://gta6.wiki.fextralife.com/All_Secrets_and_Easter_Eggs_in_GTA_6'],
  guide: ['gta.guide', 'https://gta.guide/gta-6/guides/gta-6-easter-eggs'],
} as const;
