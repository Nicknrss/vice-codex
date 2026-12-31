/** Melhores armas e montagens. Os números vêm de public/data/weapons.json; as escolhas são nossas, por esses números. */
export const PARTS: [string, string][] = [
  ['Cano longo', 'Mais alcance, menos manejo. Para rifle e fuzil de longe.'], ['Cano curto', 'Mais manejo, menos alcance. Para submetralhadora e pistola.'], ['Ferrolho tático', 'Pequeno ganho de manejo e de cadência, quase sem custo.'],
  ['Empunhadura', 'Reduz o recuo: a rajada sobe menos.'], ['Mira óptica', 'Mira mais fechada e em primeira pessoa. Não muda a nota.'], ['Pente estendido', 'Mais tiros antes de recarregar.'], ['Silenciador', 'Troca pela lanterna no menu de armas. Serve para chegar sem alarme.'],
];
export const ROLES: { id: string; name: string; text: string; pick: (s: number[]) => number; classes: string[] }[] = [
  { id: 'precision', name: 'Maior precisão', text: 'Para acertar longe. A nota vai até 10 e nenhuma arma chega a 100%.', pick: s => s[1] * 10 + s[3], classes: ['sniper', 'tactical', 'assault', 'mg'] },
  { id: 'damage', name: 'Maior dano', text: 'Para derrubar com menos tiros.', pick: s => s[0] * 10 + s[1], classes: ['sniper', 'tactical', 'shotgun', 'revolver', 'mg', 'assault'] },
  { id: 'fast', name: 'Mais ágeis', text: 'Para lojas, corredores e tiro de dentro do carro.', pick: s => s[2] * 10 + s[0], classes: ['pistol', 'smg', 'revolver'] },
  { id: 'balance', name: 'Mais equilibradas', text: 'A soma das quatro notas. Para levar uma arma só.', pick: s => s[0] + s[1] + s[2] + s[3], classes: ['assault', 'smg', 'tactical'] },
];
