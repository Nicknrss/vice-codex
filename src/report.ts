export const REPO = 'https://github.com/Nicknrss/vice-codex';
/** Cada tipo de relato: o nome, o formulário em .github/ISSUE_TEMPLATE (que põe a etiqueta) e o que perguntar. O primeiro campo é obrigatório. */
export const FORMS = {
  segredo: ['Segredo ou evento', 'guide', ['O que é', 'Onde fica (cidade, rua ou ponto conhecido)', 'Como fazer aparecer (horário, capítulo, com quem você jogava)', 'O que se ganha']],
  missao: ['Missão', 'mission', ['O que acontece, passo a passo', 'Onde começa', 'Como apareceu (capítulo, hora, com quem você jogava)', 'O que se ganha']],
  guia: ['Guia inteiro', 'guide', ['Passo a passo, um por linha', 'Requisitos', 'Onde fica']],
  local: ['Lugar no mapa', 'place', ['O que tem neste lugar', 'Como chegar ou o que fazer']],
  arma: ['Arma ou peça', 'item', ['Onde achou, ou em qual loja vende e por quanto', 'Notas que aparecem no jogo (dano, precisão, manejo, alcance)']],
  pintura: ['Pintura de arma', 'item', ['Loja e preço', 'Em qual arma você usou']],
  carro: ['Veículo', 'item', ['Onde achou e em que horário', 'Qual oficina o WAiNK indica']],
  codigo: ['Código', 'item', ['O código', 'O que ele abre e onde fica', 'Onde você leu ou descobriu']],
  conquista: ['Dica de conquista', 'guide', ['Como você conseguiu', 'O que atrapalha']],
  mod: ['Mod para a lista', 'item', ['O link', 'O que ele faz', 'Em qual versão do jogo funciona']],
  erro: ['Erro no guia', 'wrong', ['O que está errado', 'Como é no jogo']],
  app: ['Problema no app', 'bug', ['O que aconteceu', 'O que você fazia antes']],
} as const satisfies Record<string, readonly [string, string, readonly string[]]>;
export type Kind = keyof typeof FORMS;
export type Facts = Record<string, string | number>;

/** Abre o formulário (src/ReportForm.tsx). */
export const report = (kind: Kind, facts: Facts = {}) => void window.dispatchEvent(new CustomEvent('report', { detail: { kind, facts } }));

export interface Draft { kind: Kind; facts: Facts; name: string; nature: string; answers: string[]; spoiler: string }
/** O endereço do relato já preenchido no GitHub e, quando não cabe nele, o texto para colar. A pessoa revisa e envia por lá: o app não manda nada sozinho. */
export function issue(d: Draft, version: string): [string, string] {
  const [title, template, asks] = FORMS[d.kind];
  const details = asks.map((q, i) => (d.answers[i]?.trim() ? `**${q}**\n${d.answers[i].trim()}` : '')).filter(Boolean).join('\n\n');
  const data = Object.entries({ versão: version, tipo: d.kind, ...d.facts }).map(([k, v]) => `${k}: ${v}`).join('\n');
  const make = (text: string) => `${REPO}/issues/new?${new URLSearchParams({ template: `${template}.yml`, title: `${title}: ${d.name}`, name: d.name, nature: d.nature, details: text, spoiler: d.spoiler, data })}`;
  const url = make(details);
  return url.length < 7500 ? [url, ''] : [make(''), details];
}
/** Relatos que já falam disso. */
export const similar = (name: string) => `${REPO}/issues?${new URLSearchParams({ q: `is:issue ${name}` })}`;
