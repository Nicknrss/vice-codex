/** Dinheiro, receptadores e ferramentas. Fatos conferidos em gta.wiki, GAMES.GG, allthings.how e gta6map; textos próprios. */
import type { PageId } from '../ui';

export interface Way { title: string; text: string; when: string; pay: string; goal?: string; cats?: string[]; image?: string; photo?: string }
export const WAYS: Way[] = [
  { title: 'Golpes da história', text: 'Os maiores pagamentos do jogo, uma vez cada. No Cartel Heist, sair em silêncio rende mais que explodir a saída.', when: 'Capítulos 3 e 4', pay: '$150 mil no Cartel Heist, $250 mil no VCIA Takedown', image: 'TheCartelHeist-GTAVI-Thumbnail.png' },
  { title: 'Cofres-fortes dos bancos', text: 'Siga o guarda do carro-forte até o cofre. São oito, e cada um conta para os 100%.', when: 'Depois de That’s Where The Money Is… (Capítulo 4)', pay: 'Acima de $100 mil', goal: 'vaults', cats: ['bank'], image: 'VCIATakedown-GTAVI-Thumbnail.png' },
  { title: 'Carros da lista do Randy', text: 'Roube com o Key Cloner e entregue sem bater: o valor cai a cada amassado.', when: 'Depois de Clonin’ Keys, Makin’ Gs (Capítulo 3)', pay: 'Alguns passam de $20 mil', goal: 'sold-vehicles', cats: ['vehicle'], photo: 'fence-009' },
  { title: 'Joalherias e penhores', text: 'Quebre as vitrines, encha a bolsa e saia antes da polícia. O mapa do jogo mostra quanto cada loja rende.', when: 'Penhores no Capítulo 2; joalherias no 3', pay: 'De $1 mil a $25 mil', goal: 'smash', cats: ['smash'], photo: 'smash-n-grab-011' },
  { title: 'Bancos e empréstimos', text: 'Ligue o bloqueador de tinta antes. Sem ele, parte do dinheiro sai marcada e vale menos.', when: 'Depois de Credit Check (Capítulo 3)', pay: 'Alguns milhares por vez', goal: 'banks', cats: ['bank', 'payday'], image: 'CreditCheck-GTAVI-Thumbnail.png' },
  { title: 'Bases de gangue', text: 'Limpe a área e leve drogas, joias e o que houver no cofre. Venda cada coisa a quem paga mais.', when: 'Desde o Capítulo 1', pay: 'Depende da carga', goal: 'gangs', cats: ['gang'], photo: 'gang-operation-001' },
  { title: 'Caça para o Bret', text: 'Os animais lendários rendem de $6 mil a $28 mil cada. A pele em bom estado é que vale.', when: 'Com o Jason, depois de Coffee Break (Capítulo 2)', pay: 'Até $28.250 num só animal', goal: 'hunting', cats: ['bret'], image: 'UniqueCrocodile-GTAVI.jpg' },
  { title: 'Lojas de conveniência', text: 'O dinheiro do começo. Quase toda loja em que você entra pode ser assaltada, mesmo sem ícone no mapa.', when: 'Depois de Breakfast Run (Capítulo 2)', pay: 'Até uns $2 mil', goal: 'holdups', cats: ['store'], photo: 'convenience-store-002' },
];

export type Goods = 'drogas' | 'joias' | 'notas' | 'carros' | 'animais' | 'tesouros';
export const GOODS: [Goods, string][] = [['drogas', 'Drogas'], ['joias', 'Joias e relógios'], ['notas', 'Dinheiro marcado'], ['carros', 'Carros'], ['animais', 'Animais e peles'], ['tesouros', 'Tesouros']];
export interface Fence { name: string; at?: string; cats?: string[]; image?: string; where: string; opens: string; buys: Goods[]; best?: Goods[]; tip: string; gone?: string }
export const FENCES: Fence[] = [
  { name: 'Tyrone', at: 'fence-012', image: 'TyroneRusso-GTAVI-Portrait.png', where: 'La Perle', opens: 'Depois de Here, Kitty Kitty (Capítulo 3)', buys: ['drogas'], best: ['drogas'], tip: 'Guarde a droga até conhecê-lo: ninguém paga mais.' },
  { name: 'Yasmani', at: 'fence-013', image: 'Yasmani-GTAVI-Portrait.png', where: 'Tropik Haze, em Little Cuba', opens: 'Depois de Boobie Time (Capítulo 3)', buys: ['joias', 'notas'], best: ['joias', 'notas'], tip: 'A primeira joia entregue rende também o abridor de fechaduras.' },
  { name: 'Randy', at: 'fence-009', image: 'RandyKozlov-GTAVI-Portrait.png', where: 'Oficina em Balsero', opens: 'Depois de Car Service (Capítulo 3)', buys: ['carros'], best: ['carros'], tip: 'Só carro de luxo e de coleção. A lista de desejos dele paga bônus por estado.' },
  { name: 'Bret', at: 'fence-010', image: 'BretVogel-GTAVI-Portrait.png', where: 'Killtelligence Provisions, em Mount Kalaga', opens: 'Depois de Coffee Break (Capítulo 2), só com o Jason', buys: ['animais'], best: ['animais'], tip: 'Dá o rifle SM-69 na primeira caçada.' },
  { name: 'Kenton', at: 'fence-014', image: 'KentonRees-GTAVI-Portrait.png', where: 'Island Dreams, em Key Lento', opens: 'Depois de Island Dreams (Capítulo 1)', buys: ['tesouros'], best: ['tesouros'], tip: 'Compra o que o detector de metais acha no fundo do mar.' },
  { name: 'Moses', at: 'fence-007', image: 'MosesWatkins-GTAVI-Portrait.png', where: 'Watkins Auto Parts, em Port Gellhorn', opens: 'Depois de Moses (Capítulo 2)', buys: ['carros'], tip: 'Só carro sem rastreador. Confira com o WAiNK antes de roubar.' },
  { name: 'Pay ’n’ Spray', cats: ['fence'], where: 'Várias, em toda Leonida', opens: 'Desde o Capítulo 1; compra carros mais adiante', buys: ['carros'], tip: 'Aceita carro com rastreador e também registra em seu nome.' },
  { name: 'Casas de penhores', cats: ['fence'], where: 'Crosstown, La Perle, Salton e Hamlet', opens: 'Depois de Coffee Break (Capítulo 2)', buys: ['joias'], tip: 'Servem até você conhecer o Yasmani.' },
  { name: 'Dunk', at: 'fence-008', image: 'Dunk-GTAVI-Portrait.png', where: 'Trailer em Port Gellhorn', opens: 'Capítulo 2', buys: ['drogas', 'joias', 'notas'], tip: 'Compra de tudo e paga o mínimo. Só se a bolsa encher.' },
  { name: 'Brian', at: 'fence-005', image: 'BrianHeder-GTAVI-Portrait.png', where: 'Depósito em Key Lento, código 7700', opens: 'Depois de Lab Fees (Capítulo 1)', buys: ['drogas', 'joias', 'notas'], tip: 'O único do começo que aceita os três.' },
  { name: 'Donnie', at: 'fence-006', image: 'Donnie-GTAVI-AnExtendedLook-Portrait.png', where: 'Trailer em Key Lento', opens: 'Capítulo 1', buys: ['drogas'], tip: 'Venda logo o que tiver.', gone: 'Some em Swamped' },
];
export const MONEY_RULES: [string, string][] = [
  ['Deposite sempre', 'No bolso cabem até $20 mil por pessoa, e você perde tudo se morrer ou for preso. No BuckMe o dinheiro fica seguro: use um caixa eletrônico.'],
  ['Mercadoria não é dinheiro', 'Droga, joia e nota marcada só viram dinheiro com o receptador certo. Cada um leva até duas bolsas; o porta-malas guarda o resto.'],
  ['Acima de $1.000, só com conta', 'Lojas não aceitam bolso cheio de notas em compra cara. Abra a conta em Buck Me, no Capítulo 1.'],
  ['Gaste antes do fim do Capítulo 4', 'Depois de Sunset, as contas são congeladas. Compre carro, arma e roupa antes.'],
  ['Antes da última missão', 'Em Honest Abe, passe o que tiver para a conta família do BuckMe.'],
];

export interface Tool { id: string; name: string; original: string; how: string; where: string; use: string; mission?: string; image?: string; main?: true; to?: [PageId, string?] }
/** `id`: o nome que o save usa em bySave.tools. */
export const TOOLS: Tool[] = [
  { id: 'snapgun', name: 'Abridor de fechaduras', original: 'Snap Gun', main: true, mission: 'Boobie Time', where: 'Yasmani, em Little Cuba (Capítulo 3)', how: 'Faça o primeiro dos Yasmani’s Jewelry Jobs: pegue o anel de diamante na Richardson Jewelry & Diamonds e entregue na mesa dele. Ele dá a ferramenta na hora.', use: 'Diante de porta trancada, escolha “Use Snap Gun” em vez de arrombar: abre sem alarme.', image: 'Yasmani-GTAVI-Portrait.png' },
  { id: 'keycloner', name: 'Clonador de chaves', original: 'Key Cloner', main: true, mission: 'Clonin’ Keys, Makin’ Gs', where: 'Randy, em Ocean Beach (Capítulo 3)', how: 'O Randy manda o programa no começo da missão. Aceite a instalação do key_cloner nas configurações do celular: sem isso, a opção não aparece.', use: 'Abre carro sem chave, de luxo, e barcos trancados. Fique perto até a leitura terminar.', image: 'RandyKozlov-GTAVI-Portrait.png' },
  { id: 'slimjim', name: 'Régua de porta', original: 'Slim Jim', main: true, mission: 'Moses', where: 'Moses, em Port Gellhorn (Capítulo 2)', how: 'Vem na própria missão.', use: 'Abre porta e porta-malas de carro comum sem quebrar o vidro nem disparar o alarme. Não liga carro sem chave.', image: 'SlimJim-GTAVI-AnExtendedLook-Using.png' },
  { id: 'cutofftool', name: 'Cortadora', original: 'Cut-Off Tool', main: true, mission: 'Meet the Heders', where: 'Capítulo 3', how: 'Vem na própria missão.', use: 'Corta o cadeado dos contêineres SCOOP e de alguns veículos. Se o contêiner estiver cercado, há uma máquina por perto para abrir caminho.', image: 'MeetTheHeders-GTAVI-Thumbnail.png' },
  { id: 'prybar', name: 'Pé de cabra', original: 'Pry Bar', mission: 'Meet the Heders', where: 'Capítulo 3', how: 'Os guias citam essa missão, mas há saves com ele já no Capítulo 1.', use: 'Abre caixas lacradas: mais dinheiro nas bases de gangue.', image: 'Crowbar-GTAVI.png' },
  { id: 'dyepackjammer', name: 'Bloqueador de tinta', original: 'Dye Pack Jammer', main: true, mission: 'Credit Check', where: 'Galpão do Raul, em Stockyard (Capítulo 3)', how: 'Está na mesa, antes do primeiro banco.', use: 'Ligue antes de assaltar banco ou loja de empréstimo, para a tinta não marcar as notas.', image: 'CreditCheck-GTAVI-Thumbnail.png' },
  { id: 'metaldetector', name: 'Detector de metais', original: 'Metal Detector', mission: 'Island Dreams', where: 'Kenton, em Key Lento (Capítulo 1)', how: 'Vem na própria missão.', use: 'Embaixo d’água, a luz vai do vermelho ao verde conforme você chega perto.', image: 'MetalDetector-GTAVI.png' },
  { id: 'binoculars', name: 'Binóculo', original: 'Binoculars', mission: 'Gone Fishing', where: 'Capítulo 1', how: 'Vem na própria missão.', use: 'Marca guardas de longe e registra animais no compêndio.', image: 'Binoculars-GTAVI-AnExtendedLook.png' },
  { id: 'flashlight', name: 'Lanterna', original: 'Flashlight', mission: 'Gone Fishing', where: 'Capítulo 1', how: 'Vem na própria missão.', use: 'Para casas, cavernas e bunkers.', image: 'GoneFishing-GTAVI-Thumbnail.png' },
  { id: 'dufflebag', name: 'Bolsa', original: 'Duffel Bag', mission: 'Lab Fees', where: 'Capítulo 1', how: 'Vem na própria missão.', use: 'Leva droga, joia e nota marcada até quem compra.', image: 'GTAVITrailer2-GTAVI-SS11.jpg' },
  { id: 'headphones', name: 'Fones de ouvido', original: 'Headphones', where: 'Lojas de eletrônicos', how: 'Compre em qualquer uma: o ícone fica em Style, Electronics.', use: 'Rádio e podcasts a pé.', image: 'GameHorde-GTAVI-LuciaClefHeadphonesPurple.jpg' },
  { id: 'masks', name: 'Máscaras', original: 'Masks', where: 'Ammu-Nation e lojas de roupa', how: 'Compre uma e guarde no guarda-roupa ou na roda de itens.', use: 'Escondem o rosto de testemunhas e câmeras. Tire quando ninguém estiver vendo.', image: 'SpecialClothing-GTAVI-Jason3HoleSkiMaskMint.jpg' },
];
/** Tipos de loja do mapa: o que se faz em cada uma. */
export const STORES: { name: string; cats: string[]; types: string[]; text: string; tip: string; to?: [PageId, string?] }[] = [
  { name: 'Ammu-Nation e lojas de armas', cats: ['shop'], types: ['Ammu-Nation'], text: 'Armas, munição, colete, máscaras e pintura. Cada loja tem estoque próprio.', tip: 'Quase todas têm uma pintura que só ela vende.', to: ['armas', 'comprar'] },
  { name: 'Oficinas', cats: ['shop'], types: ['Oficina de modificações'], text: 'Cada oficina cuida de um estilo: tuner, lowrider, off-road, luxo, moto.', tip: 'Em Armas e carros, cada veículo mostra a oficina ideal para ele.', to: ['carros'] },
  { name: 'Pay ’n’ Spray', cats: ['fence'], types: ["Pay 'n' Spray"], text: 'Conserta, pinta, tira o rastreador, registra e compra carros.', tip: 'Trocar a pintura longe da polícia faz ela perder você.' },
  { name: 'Lojas de roupas', cats: ['shop'], types: ['Loja de roupas'], text: 'Rua, esporte, social, praia e brechó.', tip: 'Troque de roupa depois de um assalto: a descrição muda.' },
  { name: 'Lojas de calçados', cats: ['shop'], types: ['Loja de calçados'], text: 'Tênis, botas e sandálias.', tip: 'Gastar $100 mil somando todas as lojas rende a conquista Treat Yo Self.' },
  { name: 'Eletrônicos', cats: ['shop'], types: ['Eletrônicos', 'Loja de celulares'], text: 'Fones de ouvido e acessórios do celular.', tip: 'É o único lugar que vende os fones, que contam como equipamento.' },
  { name: 'Lojas de conveniência e bebidas', cats: ['store'], types: ['Loja de conveniência', 'Loja de bebidas'], text: 'Comida, gaze e cigarro. Também dá para assaltar.', tip: 'Quem já assaltou com o rosto à mostra pode ser reconhecido na volta.' },
];
