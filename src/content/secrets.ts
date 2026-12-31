/** Eventos e segredos com roteiro. `top`: os melhores, na ordem. Fatos conferidos nas fontes citadas; textos próprios. */
import { EXTRA, MORE } from './more-secrets';
import type { Page } from './types';

export type SecretKind = 'line' | 'event' | 'ghost' | 'nod';
export const KINDS: Record<SecretKind, string> = { line: 'Missões secretas', event: 'Eventos', ghost: 'Assombrações', nod: 'Referências' };
/** O que no save prova que foi feito. Basta um. */
export interface Proof { weapons?: string[]; tasks?: string[]; events?: string[]; /** Todos estes pontos do mapa. */ spots?: string[] }
export interface Secret extends Page { kind: SecretKind; top?: number; /** Outras palavras que a pessoa pode buscar. */ tags?: string; proof?: Proof }

const FIRST: Secret[] = [
  {
    id: 'capri', kind: 'line', top: 1, title: 'A prisão secreta de Capri', photo: 'random-event-319',
    intro: 'A missão By Invitation Only. A polícia de Capri não gosta de gente malvestida: prende você fora dos registros, e a saída é uma fuga com direito a escopeta única.',
    needs: [['Capítulo', '3 ou depois'], ['Personagem', 'Jason ou Lucia'], ['Roupa', 'Barata, suja ou de banho ajuda'], ['Procurado', 'Uma ou duas estrelas, em Capri']],
    steps: ['Vista algo simples e vá a pé para o centro de Capri, na praça Beacon Circle, em frente ao Bean Machine.', 'Espere um policial parar você. Responda até ele mandar prender e não resista.', 'Se ninguém parar você, cometa um crime leve, fique com uma ou duas estrelas e se entregue ali mesmo.', 'Se começar uma cena no lugar da tela de preso, deu certo.', 'Na cela, quebre a porta com Quadrado (PS5) ou X (Xbox).', 'Pegue as chaves do policial e abra o porta-malas da viatura: seu equipamento está lá, com a CPD Moreland 850.', 'Elimine os policiais, solte os outros presos e fuja de carro ou de barco.'],
    reward: 'A escopeta única CPD Moreland 850. Ela não vem sozinha: pegue antes de sair.',
    tips: ['Falar com a artista de rua dourada e com os policiais por perto também pode puxar a abordagem.'],
    spots: [{ title: 'Onde começa e onde fica a escopeta', ids: ['random-event-319', 'unique-weapon-097', 'random-event-412'] }], sources: ['map', 'keen'],
  },
  {
    id: 'alien', kind: 'line', top: 2, title: 'O alienígena e o sonho', photo: 'side-mission-043',
    intro: 'Um carro abandonado na estrada, roupas pelo chão e uma luz no céu. É a linha Alien Dreams, que termina num resgate e deixa os dois mais fortes para sempre.',
    needs: [['Capítulo', '2 ou depois'], ['Horário', 'De noite, de preferência depois das 2h'], ['Conquista', 'The Truth Is Out There']],
    steps: ['De noite, procure um carro parado com as quatro portas abertas e um barulho eletrônico. Os pontos estão abaixo.', 'Siga a trilha de roupas pela mata e fale com a mulher.', 'Busque o carro dela. Você é abduzido, e a conquista sai aqui.', 'Durma no esconderijo com o mesmo personagem. O sonho pode levar algumas noites.', 'No sonho, ande agachado pela esquerda dos ovos. O globo mostra onde fica o prédio de verdade.', 'Descubra o código de quatro dígitos: conte as linhas acima do teclado. Ele muda em cada jogo.', 'Acenda as luzes azuis nesta ordem: principal, 4, 3, 4, 3, 1. Depois puxe a alavanca.', 'Pegue o leite atrás da porta da esquerda e ponha na máquina da direita.', 'Acordado, vá ao prédio ao sul de Hamlet, use o mesmo código e solte o alienígena.'],
    reward: 'Mais Vida, Fôlego e Foco, para sempre, para Jason e Lucia.',
    tips: ['Se o sonho não vier, durma até a noite seguinte sem trocar de personagem.'],
    spots: [{ title: 'Carros abandonados', ids: ['side-mission-043', 'random-event-063', 'random-event-815', 'random-event-819', 'random-event-405', 'random-event-291'] }, { title: 'O prédio de verdade', ids: ['easter-egg-019'] }], sources: ['map', 'playday', 'keen'],
  },
  {
    id: 'pe-grande', kind: 'line', top: 3, title: 'O Pé-Grande de Leonida', photo: 'side-mission-040',
    intro: 'O Skunk Ape é o Pé-Grande do pântano, e o Kirk tem certeza de que ele existe. São três missões e um final que você escolhe.',
    needs: [['Capítulo', '2 para terminar'], ['Horário', 'De noite'], ['Personagem', 'O fim pede a Lucia, segundo os guias'], ['Procurado', 'Nenhuma estrela']],
    steps: ['Leia o panfleto do Kirk. O mais fácil está no Rusty Anchor, em Key Lento; há outro no Skeeter’s, em Hamlet.', 'Ligue para o Kirk pelos contatos.', 'Encontre-o de noite, perto da caminhonete, e faça Skunk Apeology 101.', 'Ache três das nove efígies de galhos. Use o Foco perto das árvores: elas brilham.', 'Espere a ligação dele, que pode demorar alguns dias de jogo.', 'De noite, faça Advanced Skunk Apeonomics, a caçada de helicóptero.', 'Escolha no fim: sedar o Kirk, sedar o Mr. Mangrove ou nenhum dos dois.'],
    reward: 'Até $10 mil, conforme a escolha, e o rifle único Mister Mangrove Laird 350.',
    warn: 'As fontes não batem no capítulo: jogadores contam que terminaram no Capítulo 1, com o Jason.',
    spots: [{ title: 'Panfletos', ids: ['side-mission-040', 'side-mission-050', 'side-mission-051', 'side-mission-052'] }, { title: 'Efígies', text: 'Bastam três.', cats: ['event'], match: /Efígie do Skunk Ape/ }, { title: 'Avistamentos', cats: ['event'], match: /Avistamento do Skunk Ape/ }], sources: ['keen', 'map', 'playday'],
  },
  {
    id: 'vidro-blindado', kind: 'event', top: 11, title: '“Esse vidro é blindado”',
    intro: 'Em Vice City, a atendente de uma loja fica numa cabine de vidro e zomba do assalto: diz que o vidro é blindado, tira selfie e chama a polícia.',
    needs: [['Onde', 'Só em Vice City, em loja com cabine fechada'], ['Como', 'Começar um assalto']],
    steps: ['Aponte a arma. Ela ri, porque o vidro aguenta mesmo.', 'Não gaste munição: vá até a porta da cabine.', 'Aperte Quadrado (PS5) ou X (Xbox) quando aparecer KICK.', 'Com a porta no chão, ela pede desculpas. Abra o caixa com Triângulo (PS5) ou Y (Xbox).', 'Saia: a polícia já está a caminho.'],
    warn: 'A gta.wiki confirma a cidade, mas nenhuma fonte dá o endereço. Um vídeo chama a loja de Emerson’s, nome que não está no mapa. Abaixo estão as 31 lojas de Vice City. Achou a certa? Relate no fim da página e ela entra na próxima versão.',
    spots: [{ title: 'Lojas de Vice City', ids: ['convenience-store-003', 'convenience-store-005', 'convenience-store-011', 'convenience-store-012', 'convenience-store-013', 'convenience-store-024', 'convenience-store-025', 'convenience-store-027', 'convenience-store-030', 'convenience-store-032', 'convenience-store-033', 'convenience-store-034', 'convenience-store-035', 'convenience-store-037', 'convenience-store-040', 'convenience-store-041', 'convenience-store-044', 'convenience-store-045', 'convenience-store-046', 'convenience-store-047', 'convenience-store-048', 'convenience-store-049', 'convenience-store-074', 'convenience-store-075', 'liquor-store-003', 'liquor-store-004', 'liquor-store-005', 'liquor-store-006', 'liquor-store-007', 'liquor-store-008', 'liquor-store-009'] }], sources: ['wiki', 'chalk', 'map'],
  },
  {
    id: 'caixa-quer-a-arma', kind: 'event', top: 12, title: 'O caixa que pede sua arma', photo: 'random-event-744',
    intro: 'No meio do assalto, o caixa acha a arma do Jason bonita e pede para segurar. Dá para dizer sim.',
    needs: [['Onde', 'Quatro lojas'], ['Como', 'Começar um assalto apontando a arma']],
    steps: ['Entre armado numa das lojas abaixo e renda o caixa.', 'Quando ele pedir a arma, aceite.', 'Ele brinca, devolve e entrega o dinheiro sem chamar a polícia.'],
    tips: ['Recusar ou atirar transforma num assalto comum.'], spots: [{ title: 'Lojas em que já aconteceu', ids: ['random-event-744', 'random-event-947', 'random-event-1075', 'random-event-448'] }], sources: ['map'],
  },
  {
    id: 'vice-city-2002', kind: 'line', top: 5, title: 'O portal para a Vice City de 2002', photo: 'vice-city-portal-001',
    intro: 'Doze subestações escrevem uma frase, um reator liga e o Jason atravessa para a Vice City do jogo de 2002, com o Malibu e o Kent Paul.',
    needs: [['Capítulo', '3 ou depois'], ['Personagem', 'Só o Jason'], ['Sem', 'Viagem rápida, RydeMe ou troca de personagem'], ['Horário', 'O fim é entre 19h e 6h']],
    steps: ['Vá à torre da Badger, em Key Lento, e ligue a energia. Aperte o botão ao lado da TV até aparecer o Malibu.', 'Visite as doze subestações na ordem da lista. Em cada uma, aperte só o botão indicado.', 'Vá sempre de carro ou aeronave sua: viajar rápido zera a sequência.', 'Com a frase completa, chega a mensagem U-235 REACTOR2 19-06.', 'Entre 19h e 6h, vá ao Reactor 2, na usina de Turtle Head, e puxe a alavanca.', 'Do outro lado, suba no Malibu e procure o Kent Paul.'],
    lists: [{ title: 'As doze subestações', text: 'A ordem forma LIFE IS PASSING ME BY.', items: [['1. Downtown', 'L: aperte D'], ['2. Balsero', 'iF: aperte D'], ['3. Key Lento', 'Ei: aperte o ponto. Tem alarme'], ['4. Penmarch Isle', 'S: aperte A'], ['5. Crosstown', 'P: aperte o ponto. A alavanca fica fora'], ['6. Port Gellhorn', 'A: aperte A'], ['7. Hamlet, leste', 'Ss: aperte A'], ['8. Gloriana Key', 'iN: aperte A'], ['9. Hamlet, oeste', 'G: aperte o ponto'], ['10. Gellhorn Raceway', 'Me: aperte W'], ['11. Hamlet, sul', 'B: aperte D'], ['12. Breakwater Quarry', 'Y: aperte W']] }],
    reward: 'A camisa do Tommy e uma moto que só existe ali.',
    tips: ['Salve antes de começar: um botão errado obriga a refazer.'],
    spots: [{ title: 'Torre, subestações e reator', cats: ['portal'] }], sources: ['map', 'playday'],
  },
  {
    id: 'desaparecidos', kind: 'line', top: 7, title: 'Os turistas desaparecidos', photo: 'side-mission-042',
    intro: 'Três cartazes, um galpão com fotos e uma linha de denúncia que atende depressa demais. É a caçada a um assassino em Port Gellhorn.',
    needs: [['Capítulo', '2 ou depois'], ['Prazo', 'Não demore: uma pessoa do motel morre se você enrolar']],
    steps: ['Examine o cartaz no escritório do Starlet Motel, em Port Gellhorn. A Kelly County Tip Line entra nos contatos.', 'Vá ao galpão em frente à oficina do Moses e entre pelo buraco do lado direito.', 'Olhe as três fotos na parede. Seu personagem as fotografa.', 'Ache os corpos: no carro afundado do lago, sob o piso do trailer perto da caixa-d’água e no porta-malas do carro rosa do ferro-velho.', 'Em cada um, examine e ligue para a Tip Line.', 'Depois da terceira ligação, volte ao galpão. Prepare-se: quem atendia o telefone é o assassino, Alvan West.', 'O outro protagonista recebe uma mensagem e vai à mina. Lute para sair dela.'],
    reward: 'Um grande avanço na relação dos dois.',
    tips: ['Dias depois, volte ao poço da mina à noite: o fantasma do Alvan aparece.'],
    spots: [{ title: 'Início e pistas', ids: ['side-mission-042', 'random-event-027', 'random-event-035'] }, { title: 'Os três corpos', ids: ['random-event-043', 'random-event-1132', 'random-event-044'] }, { title: 'O fim e o que vem depois', ids: ['random-event-687', 'random-event-1118', 'random-event-1133'] }], sources: ['playday', 'map', 'keen'],
  },
  {
    id: 'karen', kind: 'line', top: 8, title: 'A assassina do condomínio', photo: 'easter-egg-127',
    intro: 'Em Lake Bonner, alguém leva as regras do condomínio a sério demais. Quatro vítimas, quatro multas e uma moradora com spray de pimenta.',
    needs: [['Horário', 'De noite, melhor depois da meia-noite'], ['Onde', 'Lake Bonner, no sul de Waning Sands']],
    steps: ['Visite as quatro cenas. Um toque musical avisa quando você acha uma.', 'White Wash: atrás da casa do sul, pintada da cor errada.', 'Garden Waste: dentro da garagem, na parte norte.', 'Filthy Fornicator: nos fundos, ao lado da piscina.', 'Noise Pollution: no contêiner amarelo da obra. Arrombe a porta.', 'Entre pela porta lateral da garagem da Karen e examine o bloco no balcão.', 'Ela ataca com spray e faca. Derrote-a.'],
    reward: 'A moto única Maibatsu Memorial Sanchez.',
    spots: [{ title: 'As quatro vítimas e a casa', ids: ['easter-egg-123', 'easter-egg-124', 'easter-egg-125', 'easter-egg-126', 'easter-egg-127'] }], sources: ['keen', 'playday', 'map'],
  },
  {
    id: 'cool-dog', kind: 'event', top: 9, title: 'O cachorro do jet ski', photo: 'easter-egg-096',
    intro: 'Nade para longe da costa à noite e um cachorro de óculos vem buscar você de jet ski. Ele leva à ilha dos cães.',
    needs: [['Horário', 'De noite'], ['Onde', 'Mar aberto, no golfo']],
    steps: ['Vá de barco a um dos pontos e pule na água.', 'Nade para longe e espere o latido. Use o Foco para achar de onde vem.', 'Suba no jet ski e aproveite a viagem.', 'Na praia, brinque com os cães e abra a caixa do acampamento para ficar com os óculos.'],
    spots: [{ title: 'Onde pular na água', cats: ['event', 'easteregg'], match: /jet ski/i }, { title: 'O acampamento e a ilha', ids: ['easter-egg-129', 'easter-egg-276', 'easter-egg-296', 'random-event-564'] }], sources: ['map', 'playday'],
  },
  {
    id: 'final-flush', kind: 'line', top: 10, title: 'The Final Flush', photo: 'side-mission-046',
    intro: 'Um movimento contra dar descarga, um QR code no banheiro e um médico que marca encontro na lanchonete.',
    needs: [['Capítulo', 'Qualquer um'], ['App', 'WAiNK no celular']],
    steps: ['Escaneie com o WAiNK um panfleto #NoFlushers. Basta um.', 'Responda TRUTH à mensagem.', "Encontre o Dr. Merle no Frank's Waffles, em Tequesta.", 'Siga com ele até a estação de esgoto e resolva o painel de válvulas.', 'Desça à câmara de baixo e vá até o fim.'],
    reward: 'Aumento permanente de fôlego.',
    tips: ['Terminou? Procure o bunker com os corpos clonados.'],
    spots: [{ title: 'Panfletos com QR code', cats: ['easteregg', 'other', 'event'], match: /NoFlushers|última descarga/i }, { title: 'Depois da missão', ids: ['easter-egg-068', 'easter-egg-120'] }], sources: ['keen', 'map', 'playday'],
  },
  {
    id: 'sofa', kind: 'event', title: 'A mulher do sofá', photo: 'side-mission-044',
    intro: 'Ajude a carregar um sofá e você acorda numa ilha, com coleira eletrônica e alguém caçando. É a homenagem do jogo a Jogos Mortais.',
    needs: [['Capítulo', '2 ou depois'], ['Horário', 'De noite, na maioria dos pontos']],
    steps: ['Pare para ajudar a mulher com o sofá. Aceite empurrar.', 'Você apaga e acorda num contêiner, em Hyde Island.', 'Ande agachado e use o mato: o caçador enxerga longe.', 'Pegue-o por trás, ou alcance o barco.'],
    reward: 'O rifle único Island Poacher FF-50.', tips: ['Salve antes: suas armas ficam para trás no começo.'],
    spots: [{ title: 'Onde ela aparece', cats: ['event', 'other'], match: /sof[aá]/i }, { title: 'A ilha', ids: ['easter-egg-043'] }], sources: ['map', 'keen'],
  },
  {
    id: 'satanas', kind: 'line', title: 'Derrote Satanás', photo: 'side-mission-039',
    intro: 'Dois metaleiros, uma garagem aberta e uma festa que abre um portal na fogueira.',
    needs: [['Horário', 'Perto da meia-noite'], ['Onde', 'Casa dos Circles of Hell, no norte de Port Gellhorn']],
    steps: ['Vá à casa tarde da noite, quando a garagem estiver aberta.', 'Beba com eles até a van chegar.', 'Olhe para a fogueira e entre no portal.', 'Atire em Satanás sem parar de se mover.'],
    reward: 'A escopeta única Hellspawn Comshot 12.', spots: [{ title: 'Pontos', ids: ['side-mission-039', 'easter-egg-005'] }], sources: ['map', 'keen'],
  },
  {
    id: 'farol', kind: 'ghost', title: 'Os fantasmas do farol e o navio', photo: 'easter-egg-073',
    intro: 'Uma briga antiga se repete no alto do farol de St. Lucia. Quem segue as pistas acha um navio que não devia estar lá.',
    needs: [['Horário', 'Das 22h às 4h']],
    steps: ['Suba ao topo do farol depois das 22h e assista à briga.', 'Vá à casa do fantasma e leia o diário.', 'Pegue um barco para o leste até o navio surgir. Mergulhe para achar a faca.', 'Com a faca, volte ao topo do farol e olhe para o mar.'],
    reward: 'A Cursed Knife, uma faca única.', spots: [{ title: 'Farol, casa e navio', ids: ['easter-egg-073', 'easter-egg-074', 'easter-egg-075', 'random-event-093'] }], sources: ['map'],
  },
  {
    id: 'pet-cemetery', kind: 'ghost', title: 'O cemitério de animais', photo: 'easter-egg-257',
    intro: 'Em Grayson, um gato preto aparece e some. Ele quer mostrar o caminho, como no livro de Stephen King.',
    needs: [['Onde', 'Grayson'], ['Horário', 'De noite']],
    steps: ['Entre no estúdio de tatuagem do cervo zumbi e leia o bilhete na mesa.', 'Siga o gato preto. Corra: ele não espera.', 'No cemitério, acenda a vela.'],
    spots: [{ title: 'O gato, o estúdio e o cemitério', ids: ['easter-egg-257', 'easter-egg-133', 'easter-egg-134', 'easter-egg-135', 'easter-egg-314'] }], sources: ['map', 'keen'],
  },
  {
    id: 'mulher-fantasma', kind: 'ghost', title: 'A mulher da estrada', photo: 'random-event-092',
    intro: 'Os faróis piscam, o carro morre e alguém vem de quatro pelo asfalto.',
    needs: [['Horário', 'Das 21h40 às 3h'], ['Como', 'De carro']],
    steps: ['Dirija devagar por um dos trechos, à noite.', 'Quando a neblina fechar e o motor morrer, fique no carro.', 'Olhe para a frente e, depois, para o banco de trás.'],
    spots: [{ title: 'Trechos assombrados', ids: ['random-event-092', 'random-event-261', 'random-event-290', 'random-event-406', 'random-event-157', 'random-event-215', 'random-event-272', 'easter-egg-042'] }], sources: ['map'],
  },
  {
    id: 'presidente-russo', kind: 'line', title: 'Os bunkers do presidente Russo', photo: 'strangers-012',
    intro: 'Um senhor no memorial jura que a história do assassinato está mal contada. Ele tem razão, e há dois bunkers para provar.',
    steps: ['Fale com José Bermúdez no memorial Friends of Freedom.', 'Vá ao apartamento dele no motel: escada da direita, segunda porta. Leia as pistas.', 'Em Sharktooth Island, abra o alçapão com 010317 e ligue a energia.', 'Sente na cadeira, atenda o telefone e siga o chiado até o rádio. Ouça duas vezes.', 'Leia o documento e abra o cofre com 2975.', 'Em Big Pine, o teclado está na árvore ao lado do alçapão. O código é 085355.', 'Lá dentro estão o fuzil Cold War 556 e um tanque.', 'O segundo botão da sala de controle abre a sala escura. Sente ao monitor e resolva o escritório que se repete.'],
    reward: 'A pistola do presidente, o Cold War 556, um tanque e a Brainwasher 1922.',
    lists: [{ title: 'Códigos', items: [['Alçapão de Sharktooth', '010317'], ['Cofre do bunker', '2975'], ['Bunker de Big Pine', '085355']] }],
    spots: [{ title: 'Os passos', ids: ['strangers-012', 'easter-egg-149', 'easter-egg-151', 'easter-egg-325'] }, { title: 'Ligados à história', ids: ['easter-egg-210', 'easter-egg-223'] }], sources: ['map'],
  },
  {
    id: 'dodos', kind: 'line', title: 'Dodos Rising', photo: 'strangers-011',
    intro: 'Ativistas querem soltar os animais do Oceanarium, e precisam de alguém que saiba arrombar portas.',
    needs: [['Capítulo', '3 ou depois']],
    steps: ['Fale com os manifestantes na porta do Oceanarium, em Catalan Key.', 'Espere a mensagem da Rosebud e faça Sisters of the Sea.', 'Faça Bring Out the Chimp, no laboratório ao sul do aeroporto. A ordem das duas não importa.', 'Siga com Twin Flames e termine com Dodo, Rise!'],
    reward: '$5 mil e muitos animais soltos.', spots: [{ title: 'Início', ids: ['strangers-011'] }], sources: ['keen', 'map'],
  },
  {
    id: 'freddie', kind: 'line', title: 'O bunker do Freddie',
    intro: 'Um sobrevivencialista encheu o quintal de minas e drones. Ele quer que você tente entrar.',
    needs: [['Onde', 'Ao norte de Lake Leonida']],
    steps: ['Ache o terreno e entre no bunker escondido.', 'Passe pelo primeiro teste de segurança.', "Dias depois, faça Retest Freddie's Defenses.", 'Entre pelo lado da caixa-d’água, devagar: há minas no chão e drones que explodem.', 'Chegue à porta do bunker.'],
    reward: '$10 mil e o clima de furacão.', warn: 'O ponto exato ainda não está no mapa aberto. Achou? Use “Adicionar local” no mapa.', sources: ['keen'],
  },
  {
    id: 'caranguejo', kind: 'line', top: 4, title: 'O caranguejo gigante do Crab Lab', photo: 'hidden-package-128', tags: 'karkinos crab lab laboratório pântano mutante ataca jason caça',
    intro: 'Um laboratório abandonado no pântano criava caranguejos cada vez maiores. Um deles deu certo, continua lá e pula em cima de você. Depois da fuga, dá para caçá-lo.',
    needs: [['Onde', 'Gullet Marsh, em Pelican Valley'], ['Como chegar', 'De barco: a água tem aligátores'], ['Para vender', 'Com o Jason, depois de conhecer o Bret'], ['Para a caça', 'Rifle Shrewsbury SM-69']],
    steps: ['Vá de barco até o posto de pesquisa em Gullet Marsh e suba pela passarela.', 'Na parede de fora do prédio principal, perto das gaiolas de caranguejo, abra a caixa cinza e ligue a energia.', 'Na construção menor, atrás, leia a prancheta ao lado dos tanques: só a cobaia 0036 deu certo.', 'No quarto do prédio principal, olhe o chão ao lado da cama. A única palavra que não está riscada é a senha: CLEAVES.', 'Digite CLEAVES no computador e leia tudo. A dica do cofre é “sucesso em dobro”: 0036 vezes dois.', 'Saia da tela do computador. O caranguejo cai em cima de você: aperte o botão que aparecer até se soltar. Aqui ele foge, não dá para matar.', 'Abra o cofre ao lado com 0072. Dentro há dinheiro e o código da casa de barcos.', 'Siga a passarela quebrada pelo mangue até a casa de barcos e digite 0212.', 'Pegue a Crabshack VF5 e a bolsa ao lado do corpo. O botão na parede abre o portão, e o jet ski é a saída.', 'Agora a caça: vá à ilhota marcada em Wetman Bay. O caranguejo, chamado Karkinos, está lá.', 'Use o Foco para ver o ponto fraco, acerte com o rifle e mande a caça para o Bret.'],
    tips: ['As notas da bolsa são marcadas: troque com um receptador.', 'Um tiro limpo no ponto fraco rende o preço máximo do Karkinos.'],
    spots: [{ title: 'O laboratório', ids: ['easter-egg-036', 'hidden-package-128', 'hidden-package-331', 'weapon-spawn-024'] }, { title: 'Onde caçar o Karkinos', ids: ['hunting-018'] }], reward: 'A submetralhadora única Crabshack VF5, cerca de $1 mil no cofre, uma bolsa de notas marcadas e até $20.250 do Bret pelo caranguejo.', sources: ['map', 'keen', 'itemlevel', 'playday'],
  },
  {
    id: 'advogado', kind: 'event', title: 'O advogado da caçamba', photo: 'random-event-1134',
    intro: 'Ele mora no lixo, aceita remédio como pagamento e dá conselhos melhores do que parece.',
    steps: ['Passe a pé perto de uma das caçambas. De noite e sozinho é mais fácil.', 'Dê um comprimido e ouça o conselho.', 'Volte com uma bolsa cheia de carga roubada. Ele pede uma parte: aceite.', 'Fugindo da polícia, ele também pode esconder você.'],
    reward: 'A submetralhadora única Dumpster K17 MCD, em troca da parte da bolsa.',
    spots: [{ title: 'Caçambas', cats: ['event'], match: /Advogado da caçamba|Homem da caçamba/ }], sources: ['map'],
  },
  {
    id: 'papagaio', kind: 'event', title: 'O papagaio falante', photo: 'random-event-723',
    intro: 'Alguns papagaios repetem o que ouviram. Um deles ouviu onde esconderam dinheiro.',
    steps: ['Vá às árvores marcadas e pare embaixo.', 'Ouça as frases até o fim: elas dão a dica do esconderijo.', 'Siga a dica e procure com o Foco.'],
    spots: [{ title: 'Os papagaios', ids: ['random-event-723'] }], sources: ['map', 'playday'],
  },
  {
    id: 'imortal', kind: 'event', title: 'O homem imortal', photo: 'random-event-995',
    intro: 'Do alto da estação de rádio dá para ver um velhinho de chapéu na estrada. Não olhe para ele, ou olhe.',
    steps: ['Suba ao topo e pegue o rifle que está lá.', 'Procure pela luneta um velho de chapéu na estrada.', 'Depois disso ele persegue você. Balas não o param.'],
    spots: [{ title: 'As torres', ids: ['random-event-995', 'easter-egg-050'] }], sources: ['map', 'keen'],
  },
  {
    id: 'palhaco', kind: 'ghost', title: 'O palhaço do elevador', photo: 'random-event-186',
    intro: 'Um palhaço espera no segundo elevador. Ele deixa um vale-cueca, que faz sentido.',
    needs: [['Horário', 'Das 22h às 2h'], ['Onde', 'Prédio no oeste de Ocean Beach']],
    steps: ['Entre no prédio e chame os elevadores.', 'Pegue o segundo.'], spots: [{ title: 'O prédio', ids: ['random-event-186'] }], sources: ['map', 'keen'],
  },
  {
    id: 'scarface', kind: 'nod', title: 'Scarface no Sunlite Motel', photo: 'unique-weapon-011',
    intro: 'O quarto do filme, o sósia na janela e a “pequena amiga” no chão.',
    needs: [['Horário', 'Perto do meio-dia, para ver a cena']],
    steps: ['Vá ao Sunlite Motel, em Ocean Beach.', 'Veja os três homens saírem de carro.', 'Suba a escada sob o toldo vermelho até o quarto do segundo andar.', 'Pegue a arma no chão.'],
    reward: 'A submetralhadora única Little Friend W-10.', spots: [{ title: 'O motel e o sósia', ids: ['unique-weapon-011', 'easter-egg-039', 'easter-egg-258'] }], sources: ['map', 'keen'],
  },
  {
    id: 'mario', kind: 'nod', top: 6, title: 'O bloco do Super Mario', photo: 'easter-egg-044', tags: 'luigi nintendo encanador boné chapéu bong moeda',
    intro: 'Nas ruínas de uma fábrica de papel, uma tragada revela um bloco flutuando no ar. Você sabe o que fazer com ele.',
    needs: [['Onde', 'Lawton Co. Paper Mill, em Moreau'], ['Personagem', 'Jason ou Lucia']],
    steps: ['Vá às ruínas da Lawton Co. Paper Mill, ao norte do parque Mount Kalaga.', 'No meio das ruínas, ache a parede pichada com uma lona roxa e fume o bong que está ali. A visão fica esverdeada.', 'Olhe para cima: um bloco transparente aparece sobre a parede mais alta.', 'Escale os muros quebrados e use as tábuas para chegar embaixo do bloco.', 'Pule e bata nele com a cabeça. O bloco some e caem dois bonés.', 'Pegue os dois: o roxo com J é do Jason, o verde-água com L é da Lucia.', 'Para usar, abra o guarda-roupa: Acessórios, Chapéus, Bonés.'],
    tips: ['Sem fumar o bong, o bloco não aparece.', 'A roda-d’água da fábrica também é um ponto de meditação.'], reward: 'Os bonés do Jason (J) e da Lucia (L).', spots: [{ title: 'O bloco', ids: ['easter-egg-044'] }], sources: ['map', 'wiki', 'keen'],
  },
  {
    id: 'dexter', kind: 'nod', title: 'Dexter em Vice City', photo: 'easter-egg-003',
    intro: 'O apartamento, a garagem forrada de plástico e o barco. Só falta o dono.',
    steps: ['Visite o apartamento: há um colete na cama.', 'Passe pela garagem com a sala de plástico.', 'Veja o barco no píer perto do apartamento.'], spots: [{ title: 'Apartamento, garagem e barco', ids: ['easter-egg-003', 'easter-egg-016', 'easter-egg-237'] }], sources: ['map'],
  },
  {
    id: 'breaking-bad', kind: 'nod', title: 'Breaking Bad', photo: 'easter-egg-121',
    intro: 'Uma pizza no telhado e uma dedetizadora que não mata inseto nenhum.', steps: ['Olhe o telhado da casa.', 'Visite a dedetizadora.'],
    spots: [{ title: 'Pontos', ids: ['easter-egg-121', 'easter-egg-045'] }], sources: ['map'],
  },
  {
    id: 'npc', kind: 'nod', title: 'O personagem que descobriu tudo', photo: 'easter-egg-056',
    intro: 'Ele percebeu que vive num jogo e encheu a garagem de anotações, com o número 6 por toda parte.', steps: ['Entre na garagem e leia as paredes.', 'Procure as mensagens que ele deixou pela cidade.'],
    spots: [{ title: 'A garagem e as mensagens', ids: ['easter-egg-056', 'easter-egg-157', 'easter-egg-293'] }], sources: ['map'],
  },
  {
    id: 'leviata', kind: 'nod', title: 'O Leviatã', photo: 'easter-egg-113',
    intro: 'Grafites avisam que o monstro existe. No fundo do mar, há ossos grandes demais.', steps: ['Veja os grafites na costa.', 'Mergulhe até os ossos com equipamento.'],
    spots: [{ title: 'Grafites e ossos', ids: ['easter-egg-113', 'easter-egg-079', 'easter-egg-153'] }], sources: ['map'],
  },
  {
    id: 'passaros', kind: 'nod', title: 'O culto dos pássaros', photo: 'easter-egg-027',
    intro: '“Não confie nos pássaros.” Uma seita, um boneco no meio da sala e placas proibindo piados.', steps: ['Comece pela sala do ritual.', 'Leia as paredes do prédio em frente.', 'Siga as outras placas.'],
    warn: 'Ninguém provou ainda que essas pistas levam a um final.', spots: [{ title: 'As pistas', ids: ['easter-egg-027', 'easter-egg-028', 'easter-egg-146', 'easter-egg-228', 'easter-egg-266', 'easter-egg-264'] }], sources: ['map'],
  },
  {
    id: 'meteorito', kind: 'nod', title: 'O meteorito que envelhece', photo: 'random-event-773',
    intro: 'Uma mulher tomando sol entrega uma pedra e envelhece na sua frente.', steps: ['Fale com ela em Waning Sands até o fim da conversa.', 'Aceite o meteorito e olhe para ela.'],
    spots: [{ title: 'Onde ela está', ids: ['random-event-773', 'random-event-808'] }], sources: ['map', 'keen'],
  },
  {
    id: 'baleia', kind: 'event', title: 'A baleia que explode', photo: 'hidden-package-091',
    intro: 'Uma baleia encalhada, inchada de gás e de contrabando.', steps: ['Chegue perto, espere e afaste-se.', 'Recolha os pacotes que caem do céu.'], spots: [{ title: 'A praia', ids: ['hidden-package-091'] }], sources: ['map'],
  },
  {
    id: 'fonte', kind: 'nod', title: 'A fonte da juventude', photo: 'hidden-package-129',
    intro: 'Um bebedouro sob um coreto que enche Vida, Fôlego e Foco.', steps: ['Beba um gole antes de um assalto. O efeito passa.'], spots: [{ title: 'O bebedouro', ids: ['hidden-package-129'] }], sources: ['map'],
  },
  {
    id: 'bunker-3612', kind: 'nod', title: 'O bunker 3612', photo: 'easter-egg-064',
    intro: 'Uma porta com teclado e nenhum aviso. O código é 3612.', steps: ['Digite 3612 e entre.'], spots: [{ title: 'A porta', ids: ['easter-egg-064'] }], sources: ['map'],
  },
  {
    id: 'sahara', kind: 'event', title: 'Entregador por um dia', photo: 'random-event-537',
    intro: 'O caminhão quebrou e faltam três entregas. Nem todos os clientes são normais.', steps: ['Fale com o motorista parado e aceite.', 'Leve os três pacotes.'], spots: [{ title: 'Caminhões quebrados', cats: ['event'], match: /Entrega de encomenda|entregador da Sahara/ }], sources: ['map', 'playday'],
  },
];
/** Tudo o que a busca olha num segredo. */
export const secretText = (s: Secret) => [s.title, s.intro, s.tags, s.reward, KINDS[s.kind], ...(s.steps ?? [])].join(' ');
export const SECRETS: Secret[] = [...FIRST.map(s => ({ ...s, ...EXTRA[s.id] })), ...MORE];
