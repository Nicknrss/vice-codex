/** Códigos de cofres, portas e garagens. Conferidos entre MetaForge, GAMES.GG e as notas do Open GTA 6 Map. */
export interface Code {
  name: string;
  area: string;
  /** Um código, ou os que já saíram: nesse caso o jogo sorteia. */
  codes: string[];
  kind: 'cofre' | 'porta' | 'missao';
  /** Onde fica, ou onde o jogo mostra o número. */
  hint?: string;
  /** Pontos do mapa. */
  ids?: string[];
  /** Missão em que se usa, com o nome de public/data/missions.json. */
  mission?: string;
  /** Uma fonte só, ou relato de jogador. */
  weak?: true;
}
const c = (kind: Code['kind'], name: string, area: string, codes: string, ids?: string[], hint?: string, more?: Partial<Code>): Code => ({ kind, name, area, codes: codes.split(' '), ...(ids && { ids }), ...(hint && { hint }), ...more });
const BANK_A = '2155 0541 8794 1641 3652';
const BANK_B = '6749 8256 1561 1264 2935';
export const CODES: Code[] = [
  // operações de gangue
  c('cofre', 'Kingpin Bowling', 'Port Gellhorn', '0300', ['safe-015', 'gang-operation-004'], 'Escritório pequeno, no canto nordeste.'),
  c('cofre', 'Brooks Boatworks', 'Port Gellhorn', '6823', ['safe-004', 'safe-006', 'gang-operation-007'], 'Serve no cofre do armazém e no do escritório. O mapa na parede do escritório mostra os códigos dos três lugares da região.'),
  c('cofre', 'La Cascara Motel', 'Port Gellhorn', '6969', ['safe-009', 'gang-operation-006'], 'Último andar.'),
  c('cofre', 'Nova Auto Junkyard', 'Hamlet', '7777', ['safe-036', 'gang-operation-009'], 'Escritório da porta de enrolar branca. A M7 pichou o número na parede.'),
  c('cofre', 'Sunrise RV Park', 'Grassrivers', '6769', ['safe-038', 'gang-operation-002'], 'Prédio das docas. Está num bloco de notas.'),
  c('cofre', 'Palmer Fishing Warehouse', 'Watson Bay', '1886', ['safe-035', 'gang-operation-011', 'luxury-watch-021'], 'Andar de cima. O computador do térreo também mostra.'),
  c('cofre', 'Watson Bay Safehouse', 'Watson Bay', '1819', ['gang-operation-042'], 'Ao lado do computador da cozinha, que tem o código no e-mail.'),
  c('cofre', 'Laboratório da Farm Fix', 'Belville', '2121', ['safe-012', 'gang-operation-012'], 'Escritório de cima. Está em vermelho num bloco de notas.'),
  c('cofre', 'Esconderijo dos motoqueiros', 'Ambrosia', '1982', ['safe-011'], 'É o ano na bandeira da gangue.'),
  c('cofre', 'Comércio ilegal de tênis', 'La Perle', '4124', ['safe-018']),
  c('cofre', 'JanJak’s Garage', 'La Perle', '4444', ['safe-022', 'gang-operation-018'], 'Num papel na geladeira ao lado.'),
  c('cofre', 'Casa Guardia', 'Little Cuba', '1965', ['safe-027', 'gang-operation-023']),
  c('cofre', 'Saber Shipping Yard', 'Little Cuba', '8046', ['safe-029']),
  c('cofre', 'Saber Shipping Facility', 'Balsero', '1122', ['safe-026'], 'Escritório de cima. O número está circulado no mapa da parede.'),
  c('cofre', 'Leonida Carrier Warehouse', 'Balsero', '9256', ['safe-023', 'gang-operation-028'], 'Escritório dos fundos. Entre pelo alçapão do telhado.'),
  c('cofre', 'Chatfield Storage & Logistics', 'ilha Waxman', '5800', ['safe-028', 'gang-operation-027']),
  c('cofre', 'Carter Mining Boathouse', 'Port Gellhorn', '1836 4263 2798 0278 5594', ['safe-001', 'gang-operation-032'], 'Num post-it na segunda mesa da entrada.'),
  c('porta', 'Fachada de charutos', 'La Perle', '1426', ['safe-019', 'gang-operation-029'], 'Teclado da porta dos fundos.'),
  // segredos e mundo aberto
  c('porta', 'Armazém Black Eagle: porta', 'Balsero', '789987', ['weapon-spawn-050'], 'Porta do escritório.'),
  c('cofre', 'Armazém Black Eagle: cofre', 'Balsero', '031462', ['weapon-spawn-050'], 'Guarda a lendária Black Eagle Import Kalinga .50.'),
  c('cofre', 'Posto de pesquisa', 'Pelican Valley', '0072', undefined, 'A senha do computador está riscada no chão do quarto; o computador manda dobrar o número 0036.'),
  c('porta', 'Casa de barcos', 'Pelican Valley', '0212', ['hidden-package-331'], 'O código está no cofre do posto de pesquisa.'),
  c('cofre', 'Trailer abandonado', 'lago Cottonmouth', '44017', undefined, 'Os números estão nos postais e fotos da parede.'),
  c('cofre', 'Trailer', 'Port Gellhorn', '5710', undefined, undefined, { weak: true }),
  c('cofre', 'Lavanderia abandonada', 'Belville', '62412', ['safe-052'], 'Debaixo do cartão colecionável.'),
  c('cofre', 'Marbelle Hotel', 'Crosstown', '955214', ['easter-egg-010'], 'No térreo.'),
  c('cofre', 'Iate naufragado', 'ilha Belpoint', '731997', ['safe-045'], 'Atrás do quadro.'),
  c('cofre', 'Navio Gabriella', 'baía de Leonida', '0521', ['clothing-pickups-073', 'safe-057'], 'Sala ao lado da ponte de comando.'),
  c('cofre', 'Burg Facility 1', 'fundo do mar', '80085', ['safe-336', 'easter-egg-022', 'meteorite-092'], 'Debaixo da boia amarela. Tem um fragmento de meteorito.'),
  c('cofre', 'Casa deserta', 'Emerald Springs', '23554', ['collectible-card-113'], 'Entre pelo telhado.'),
  c('cofre', 'Big Day Motel, quarto 115', 'Ambrosia', '4242', ['safe-055', 'card-los-santos-panic-013'], 'O homem no banheiro diz o número.'),
  c('cofre', 'Uncle Jack’s Liquor (Stormy)', 'Bayside', '7869', ['safe-053', 'collectible-card-042'], 'Dá para pedir ao atendente.'),
  c('cofre', '247 de Ocean Beach', 'Ocean Beach', '1739', ['convenience-store-050', 'safe-169'], 'Sala dos fundos. Tem um cartão e um revólver raro.'),
  c('cofre', 'Garagem ao lado do Fin & Farm', 'Ocean Beach', '02605'),
  c('cofre', 'Mount Hailes Country Club', 'lago Leonida', '1818', undefined, 'No escritório.'),
  c('cofre', 'Armazém da marina', 'Watson Bay', '0135', ['safe-115'], 'Escritório de cima.'),
  c('cofre', 'Escritório no último andar', 'Stockyard', '2217', ['safe-105']),
  c('cofre', 'Armazém', 'Salton', '5721', undefined, undefined, { weak: true }),
  c('cofre', 'Apartamento', 'Rockridge', '5454', undefined, undefined, { weak: true }),
  c('cofre', 'Decor Plaza', 'Decor District', '9010', ['safe-140'], 'O número está com o guarda.', { weak: true }),
  c('porta', 'Bunker da ilha Sharktooth: porta', 'ilha Sharktooth', '010317', ['easter-egg-151'], 'A porta redonda, cheia de pichação.'),
  c('cofre', 'Bunker da ilha Sharktooth: cofre', 'ilha Sharktooth', '2975', ['easter-egg-151'], 'No quarto do presidente Russo.'),
  c('porta', 'Bunker de Big Pine', 'Big Pine', '085355', ['easter-egg-325', 'standout-vehicle-063'], 'O teclado fica na árvore ao lado do alçapão.'),
  c('porta', 'Recepção do bunker (Project Rumba)', 'Big Pine', '090607', ['easter-egg-325'], 'No computador, entre com President Russo e 0612.'),
  c('porta', 'Bunker de Frampton', 'ilhas Frampton', '3612', ['easter-egg-064']),
  c('porta', 'Prédio do sonho alienígena', 'depois da abdução', '1342 1243 2314 2431 4312', ['easter-egg-019'], 'Sempre 1, 2, 3 e 4 em outra ordem: conte as barras de luz sobre o teclado no sonho.'),
  c('porta', 'Garagem da Vanessa', 'La Perle', '92665', ['garage-016', 'safehouse-007'], 'Del Rio Boulevard. Fica sua a partir do Capítulo 3.'),
  c('porta', 'Garagem da Nancy', 'Moreau', '6156', ['standout-vehicle-006', 'easter-egg-250'], 'Guarda o Crawler dela.'),
  c('porta', 'Celeiro do Emancipator Stallion', 'oeste de Ambrosia', '120113', ['standout-vehicle-028']),
  c('porta', 'Garagem do pomar de maçãs', 'Kelly County', '360782', undefined, 'É a capa da revista no celeiro.', { weak: true }),
  c('porta', 'Torre de vigia: galpão', 'Mount Kalaga', '69185', ['easter-egg-326'], 'No quadro do alto da torre. Se não abrir, tente 691865.', { weak: true }),
  c('porta', 'Garagem da casa de festa', 'Key Lento', '092319'),
  c('porta', 'Cabana Evergreen', 'lago Tallaloko', '7304', undefined, 'Sala do ritual.'),
  c('porta', 'Garagem da polícia', 'Crosstown', '5270', undefined, 'Porta lateral.'),
  c('porta', 'Southside Storage', 'Salton', '1010', ['garage-017'], 'O Cheetah 1010 está lá dentro.'),
  c('porta', 'Sede dos No Flushers', 'Ocean Beach', '8554013', ['waink-curiosity-059']),
  c('porta', 'Depósito', 'Hamlet', '8651', ['hidden-package-502']),
  c('porta', 'Armazém', 'Balsero', '9810', undefined, undefined, { weak: true }),
  c('porta', 'Laboratório Kitty Litter', 'North Balsero', '1999', ['kitty-litter-lab-008'], 'É o número do outdoor à direita.'),
  // lojas e bancos
  c('cofre', 'Payline Loans 247', 'Hamlet', '1046', ['safe-129', 'payday-loan-002'], 'Números em destaque em cima dos computadores.'),
  c('cofre', 'Shorefront Ambrosia', 'Ambrosia', '7468', ['bank-018'], undefined, { weak: true }),
  c('cofre', 'Shorefront Downtown', 'Downtown', '3101', ['bank-011'], undefined, { weak: true }),
  c('cofre', 'Shorefront Ocean Beach', 'Ocean Beach', '0161', ['bank-016'], undefined, { weak: true }),
  c('cofre', 'Shorefront Ocean Beach, o grande', 'Ocean Beach', '4265 7148 4300 0285 9640', ['bank-025', 'safe-161'], 'No e-mail do computador da sala de segurança.'),
  c('cofre', 'Fleeca Ocean Beach', 'Ocean Beach', '9283 1257', ['bank-015'], '9283 com a dica do Yasmani. Na missão Credit Check, muda.'),
  c('cofre', 'Fleeca Ocean Beach, o grande', 'Ocean Beach', '5228 8140', ['bank-002', 'safe-170']),
  c('cofre', 'Fleeca Downtown', 'Downtown', BANK_A, ['bank-022', 'safe-147']),
  c('cofre', 'Fleeca Peacock Bay', 'Peacock Bay', BANK_A, ['bank-010', 'safe-150']),
  c('cofre', 'Fleeca do aeroporto', 'VCIA', BANK_A, ['bank-019', 'safe-181']),
  c('cofre', 'Fleeca Washington Beach', 'Washington Beach', '0541 2155', ['bank-001', 'safe-160']),
  c('cofre', 'Fleeca Key Lento', 'Key Lento', '1747', ['safe-049', 'bank-006'], undefined, { weak: true }),
  c('cofre', 'Gibson Brothers Bank', 'Capri', '2526 4654 7432 0660 5287', ['bank-008', 'safe-186']),
  c('cofre', 'Lombank Downtown', 'Downtown', BANK_B, ['bank-021', 'safe-146'], 'No e-mail do computador da sala das copiadoras.'),
  c('cofre', 'Lombank Ocean Beach', 'Ocean Beach', BANK_B, ['bank-014', 'bank-023', 'bank-024', 'safe-164', 'safe-172']),
  c('cofre', 'Icegem', 'Downtown', '2532', ['smash-n-grab-010'], undefined, { weak: true }),
  c('cofre', 'Covgari', 'Decor District', '0502', ['smash-n-grab-024'], undefined, { weak: true }),
  c('cofre', 'Roval Jewelry', 'Decor District', '7256', ['smash-n-grab-023'], undefined, { weak: true }),
  c('cofre', 'Skala', 'Belville', '2407', ['smash-n-grab-031'], undefined, { weak: true }),
  c('cofre', 'Marshal’s', 'Vice Beach', '4688', ['smash-n-grab-026'], undefined, { weak: true }),
  c('cofre', 'Kowalski', 'Belville', '1282 9665', ['smash-n-grab-032', 'safe-118']),
  c('cofre', 'Avery Pawn', 'Port Gellhorn', '3434 5107', ['smash-n-grab-034', 'safe-108']),
  c('cofre', 'Fast Cash', 'Little Cuba', '3916 3476', ['smash-n-grab-014', 'safe-106']),
  c('cofre', 'Down Town Pawn', 'Vice City', '3340 3398 0026', ['smash-n-grab-019', 'safe-342'], 'Há quem ache o cofre já aberto.'),
  c('cofre', 'Pawn City', 'Vice City', '3562', ['smash-n-grab-009', 'safe-120']),
  c('cofre', 'Pawn & Gun', 'Port Gellhorn', '8668 3110', ['safe-123', 'ammu-nation-002']),
  c('cofre', 'Victoria Lee Jeweler', 'Capri', '1237 1337 8187 1234', ['smash-n-grab-003']),
  // missões
  c('missao', 'Moonstone Boutique', 'Key Lento', '0420', undefined, 'Porta do laboratório de ácido.', { mission: 'Lab Fees' }),
  c('missao', 'Depósito do Brian', 'Key Lento', '7700', undefined, 'Teclado da porta.', { mission: 'Lab Fees' }),
  c('missao', 'Garagem do Vamos', 'Grayson', '2727', ['card-liberty-city-penetrators-006'], 'É a placa do carro.'),
  c('missao', 'Delights Cabaret', 'Capítulo 2', '2008', undefined, 'Abrir alerta toda a segurança. Tenha a saída pronta.', { mission: 'Afternoon Delight' }),
  c('missao', 'Garagem do Raul', 'ilha Waxman', '2404', undefined, 'Guarda o carro de fuga.', { mission: 'First Impressions' }),
  c('missao', 'Casa de Empeño', 'trabalhos do Yasmani', '1680', ['smash-n-grab-027'], 'Só durante o trabalho.'),
  c('missao', 'Richardson Jewelry & Diamonds', 'trabalhos do Yasmani', '6815', ['smash-n-grab-011', 'safe-111'], 'Só durante o trabalho.'),
  c('missao', 'Donovan Banks & Co.', 'trabalhos do Yasmani', '0104', ['smash-n-grab-007'], 'Só durante o trabalho.'),
  c('missao', 'Rococo Rich', 'trabalhos do Yasmani', '5853', ['smash-n-grab-028'], 'Só durante o trabalho.'),
  c('missao', 'Blanc & Giroux', 'trabalhos do Yasmani', '1632 2025', ['smash-n-grab-022', 'safe-315'], '1632 durante o trabalho. Fora dele, há quem relate 2025, num adesivo na mesa.'),
  c('missao', 'Legendary Custom Jewelry', 'Ocean Beach', '4207', ['smash-n-grab-029'], 'Em Mall Rats, espere o Billy descobrir o número.'),
  c('missao', 'Hangar do Pete', 'Sundown Private Airfield', '3718', undefined, 'Sala dos fundos, em The Last Mile: Passing the Torch.'),
];
const BY_ID = new Map<string, Code[]>();
for (const x of CODES) for (const id of x.ids ?? []) BY_ID.set(id, [...(BY_ID.get(id) ?? []), x]);
export const codesAt = (id: string): Code[] => BY_ID.get(id) ?? [];
export const codesOf = (mission: string) => CODES.filter(x => x.mission === mission);
