/** Resumos curtos das missões, sem contar finais. Os nomes, capítulos e imagens vêm de public/data/missions.json. */
export const CHAPTERS: Record<string, string> = {
  Prologue: 'Prólogo', 'Chapter 1: Just Like Paradise': 'Capítulo 1: Just Like Paradise', 'Chapter 2: Paradise Lost': 'Capítulo 2: Paradise Lost',
  'Chapter 3: Tits Ass Drug Money': 'Capítulo 3', 'Chapter 4: Vice City, Baby': 'Capítulo 4: Vice City, Baby!', 'Chapter 5: Top of the World, Ma': 'Capítulo 5: Top of the World, Ma',
};
/** As melhores, segundo o que mais se repete nas listas de Beebom, Ofzen e FandomWire. */
export const BEST: [string, string][] = [
  ['The Cartel Heist', 'O grande golpe do Capítulo 3. Muda o resto da história e vale a conquista Break the Bank.'],
  ['VCIA Takedown', 'O aeroporto inteiro vira campo de batalha. Logo depois, os cofres-fortes ficam liberados.'],
  ['The End Of The Road', 'O encerramento. Deixe um save manual antes.'],
  ['Breakfast Run', 'O primeiro assalto a dois. Ensina a trabalhar em dupla.'],
  ['Discharge Time', 'Fecha o Capítulo 1 e tira a história das ilhas.'],
  ['Safe Word', 'Uma das mais estranhas do Capítulo 3, no bom sentido.'],
  ['Protective Custody', 'Ação do começo ao fim, já perto do desfecho.'],
];
/** O que cada missão libera ou pede. Só o que as fontes confirmam. */
export const NOTES: Record<string, string> = {
  'Lab Fees': 'Libera o Brian como receptador.', 'Island Dreams': 'Libera os tesouros do Kenton.', 'Feng Shui': 'Libera a pescaria do Cal.', 'Down to Earth': 'Depois dela, medite com a Lucia na varanda: some no fim do capítulo.',
  'Day Release': 'Depois dela aparece Ring the Bell!, que some antes de Swamped.', Swamped: 'Faça Ring the Bell! antes de começar.', 'Tourist Trap': 'Faça as duas tarefas da Shirley antes de começar.', 'Don Gone': "Libera Donnie's Lost Drugs.",
  'Slam Dunk': 'Libera as dicas de assalto do Dunk.', 'Coffee Break': 'Libera as casas de penhores, o Bret e o Billy.', "Dealer's Choice": 'Libera as corridas do Yago.', 'Here, Kitty Kitty': 'Libera os laboratórios Kitty Litter.', 'Boobie Time': 'Libera o Yasmani como receptador.',
  'Mami Knows Best': 'Uma das duas que liberam a linha da Andy.', 'Car Service': 'Uma das duas que liberam a linha da Andy.', 'Credit Check': 'Libera os assaltos a banco.', "Clonin' Keys, Makin' Gs": 'Libera o Key Cloner e a lista de desejos do Randy.',
  'Pool Day': 'Libera as entregas aéreas do Pete.', Moses: 'Dá o slim jim.', 'Meet the Heders': 'Dá a cortadora e abre os contêineres SCOOP.', Tyrone: 'Libera o melhor comprador de drogas.', 'Lawyer Up': 'Libera This Is a Free Call From…, que some depois.', 'VCIA Takedown': "Libera That's Where The Money Is… e os cofres-fortes.", 'The Cartel Heist': 'Salve num espaço novo antes: não há como repetir.', 'The End Of The Road': 'Última missão. Os 100% continuam depois dela.',
};
