/** Lendários e painéis do Bret. Fatos conferidos em gta.wiki, GAMES.GG e gta6map; textos próprios. Os ids são os de public/data/animals.json. */
export interface Legend { id: string; name: string; where: string; pay: string; how: string; image?: string; spots?: string[]; deck?: number }
const SM = 'Shrewsbury SM-69';
export const LEGENDS: Legend[] = [
  { id: 'crocodile_legendary', name: 'Crocodilo', where: 'Entre Wetman Bay e o lago Cottonmouth', pay: '$16.250 a $28.250', how: `${SM}, na cabeça, da margem ou do barco. É o que mais paga.`, image: 'UniqueCrocodile-GTAVI.jpg', spots: ['hunting-013', 'hunting-090'] },
  { id: 'alligator_legendary_golf', name: 'Aligátor do campo de golfe', where: 'Buraco 4 do Leaf Links', pay: '$14.250 a $25.000', how: `${SM}. Cuidado com quem está jogando em volta.`, image: 'GolfCourseAlligator-GTAVI.jpg', spots: ['hunting-051'] },
  { id: 'crab_mutated', name: 'Karkinos, o caranguejo gigante', where: 'Ilhas de Wetman Bay', pay: '$11.500 a $20.250', how: 'Resolva antes o enigma do Crab Lab. Não está na lista do Bret, mas ele compra. Leve arma pesada e distância.', image: 'Karkinos-GTAVI.jpg', spots: ['hunting-018'] },
  { id: 'boar_legendary', name: 'Javali', where: 'Radar abandonado de Wild Hog Point', pay: '$10.500 a $18.250', how: `${SM}. Ele ataca: atire de um lugar alto.`, image: 'UniqueWildBoar-GTAVI.jpg', spots: ['hunting-022'] },
  { id: 'fox_legendary', name: 'Raposa-branca', where: 'Perto da Howe Dairy', pay: '$10.500 a $18.250', how: 'Hawk & Little Mediator: um rifle mais forte estraga a pele. É o painel 15.', image: 'UniqueWhiteFox-GTAVI.jpg', spots: ['hunting-063'], deck: 15 },
  { id: 'coyote_legendary', name: 'Coiote', where: 'Norte e noroeste de Belville', pay: '$9.500 a $16.750', how: 'Hawk & Little Mediator, para não estragar a pele. É o painel 14.', image: 'UniqueCoyote-GTAVI.jpg', spots: ['hunting-062'], deck: 14 },
  { id: 'panther_legendary', name: 'Pantera', where: 'Ilha Belpoint', pay: '$8.600 a $15.000', how: `${SM}, de preferência à noite. É o painel 13.`, image: 'UniquePanther-GTAVI.jpg', spots: ['hunting-091'], deck: 13 },
  { id: 'alligator_legendary_swamp', name: 'Aligátor do pântano', where: 'Centro do Buckskin Swamp', pay: '$7.900 a $13.750', how: `${SM}, na cabeça.`, image: 'UniqueSwampAlligator-GTAVI.jpg', spots: ['hunting-031', 'hunting-070'] },
  { id: 'panther_gang', name: 'Pantera da gangue', where: 'Sudeste das ilhas Frampton', pay: '$7.400 a $13.000', how: `${SM}. É longe de tudo: aproveite para limpar o mapa daquele canto. É preta e usa coleira.`, image: 'BlackPanther-GTAVI-FramptonIslands.jpg', spots: ['hunting-042'] },
  { id: 'bear_americanblack_legendary', name: 'Urso-negro', where: 'Sul de Hamlet', pay: '$6.800 a $12.000', how: `${SM}. Fique longe: aguenta mais de um tiro.`, image: 'UniqueBlackBear-GTAVI.jpg', spots: ['hunting-012'] },
  { id: 'deer_legendary', name: 'Veado', where: 'Penhasco a nordeste de Grayson', pay: '$6.400 a $11.250', how: `${SM}. Assusta fácil: ande agachado e contra o vento.`, image: 'UniqueBuck-GTAVI.jpg', spots: ['hunting-008'] },
];
/** Os 15 painéis, na ordem em que o Bret entrega. */
export const DECKS: { animals: string[]; at: string; prize?: string }[] = [
  ['group_deer_whitetailed'], ['turkey_male_rare_white', 'skunk_easternspotted', 'boar_wild'], ['toad_cane', 'nutria', 'monitor_nile'],
  ['fox_rare_golden', 'snake_easterndiamondbackrattle', 'armadillo_ninebanded'], ['coyote_rare_northernblack', 'fox_rare_black', 'panther_rare_black'], ['crocodile_american', 'snake_cottonmouth', 'rabbit_marsh'],
  ['raccoon_rare_albino', 'goose_canada', 'otter_rare_white'], ['opossum_virginia', 'boar_rare_spotted', 'bear_americanblack'], ['turtle_rare_gulfcoast', 'iguana_green_rare_blue', 'bobcat_rare_black'],
  ['muskrat_roundtailed', 'alligator_rare_albino', 'duck_rare_colorful'], ['iguana_green_rare_red', 'turtle_floridasoftshell', 'deer_whitetailed_male_rare_piebald'], ['coyote_rare_northernsilver', 'rabbit_rare_whiteblack', 'caiman_rare_albino'],
  ['panther_legendary'], ['coyote_legendary'], ['fox_legendary'],
].map((animals, i) => ({ animals, at: ['hunting-091', 'hunting-062', 'hunting-063'][i - 12] ?? `target-deck-${String(i + 1).padStart(3, '0')}`, ...(i === 8 && { prize: 'Libera a compra do rifle SMS-01, por $2.150' }), ...(i === 14 && { prize: 'Um Karin Rebel verde' }) }));
export const HUNT_STEPS = [
  'Jogue com o Jason e conheça o Bret em Veteran Hunted, depois de Coffee Break (Capítulo 2). Ele dá o rifle SM-69.',
  'Leia a carga da arma: animal pequeno pede .22; médio, 5.56; grande, o SM-69. Arma errada estraga a pele e derruba o preço.',
  'Desça do carro longe, ande agachado e contra o vento.',
  'Um tiro só, na cabeça ou no pulmão, e recolha.',
  'Mande ao Bret. Os lendários só surgem depois da dica ou do painel dele: se o lugar estiver vazio, vá para longe e volte.',
];
