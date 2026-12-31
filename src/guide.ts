/** Nomes, áreas e categorias do mapa de cada requisito dos 100%. As metas e as contas ficam em src-tauri/src/completion.rs. */
import { LOCALE, money } from './strings';
import type { Item } from './api';

export type GroupId = 'crime' | 'explore' | 'activities' | 'discover';
export const GROUPS: { id: GroupId; name: string }[] = [
  { id: 'crime', name: 'Crime e dinheiro' },
  { id: 'explore', name: 'Exploração' },
  { id: 'activities', name: 'Atividades' },
  { id: 'discover', name: 'Descobertas' },
];
export interface Requirement { group: GroupId; name: string; money?: true; map?: string[] }
export const REQUIREMENTS: Record<string, Requirement> = {
  'optional-tasks': { group: 'crime', name: 'Tarefas opcionais' },
  'gangs': { group: 'crime', name: 'Operações de gangue', map: ['gang'] },
  'banks': { group: 'crime', name: 'Assaltos a banco', map: ['bank'] },
  'vaults': { group: 'crime', name: 'Cofres-fortes', map: ['bank'] },
  'payday': { group: 'crime', name: 'Agiotas', map: ['payday'] },
  'smash': { group: 'crime', name: "Smash 'n' Grab", map: ['smash'] },
  'holdups': { group: 'crime', name: 'Assaltos a lojas', map: ['store'] },
  'sold-vehicles': { group: 'crime', name: 'Veículos vendidos ao receptador', money: true, map: ['fence'] },
  'sold-drugs': { group: 'crime', name: 'Drogas vendidas ao receptador', money: true, map: ['fence'] },
  'sold-jewelry': { group: 'crime', name: 'Joias vendidas ao receptador', money: true, map: ['fence'] },
  'sold-cash': { group: 'crime', name: 'Dinheiro marcado vendido ao receptador', money: true, map: ['fence'] },
  'flamingos': { group: 'explore', name: 'Flamingos de cocaína', map: ['flamingo'] },
  'cards': { group: 'explore', name: 'Coleções de cartas', map: ['card'] },
  'waink': { group: 'explore', name: 'Leituras do WAiNK', map: ['waink'] },
  'books': { group: 'explore', name: 'Revistas, livros e gibis', map: ['magazine'] },
  'underwater': { group: 'explore', name: 'Descobertas submarinas', map: ['underwater'] },
  'kenton': { group: 'explore', name: 'Conjuntos do Kenton', map: ['treasure'] },
  'meditation': { group: 'explore', name: 'Pontos de meditação', map: ['meditation'] },
  'playlists': { group: 'explore', name: 'Playlists únicas', map: ['playlist'] },
  'styles': { group: 'explore', name: 'Estilos', map: ['clothing'] },
  'stunts': { group: 'activities', name: 'Acrobacias', map: ['stunt', 'bridge', 'knife', 'basejump'] },
  'hoops': { group: 'activities', name: 'Cestas de basquete', map: ['hoop'] },
  'challenges': { group: 'activities', name: 'Desafios' },
  'races': { group: 'activities', name: 'Corridas diferentes vencidas', map: ['race'] },
  'race-challenges': { group: 'activities', name: 'Ouro em desafios de corrida', map: ['race'] },
  'drones': { group: 'activities', name: 'Provas de drone Top Fun', map: ['drone'] },
  'range': { group: 'activities', name: 'Ouro no estande de tiro', map: ['range'] },
  'arcade': { group: 'activities', name: 'Fliperamas jogados', map: ['arcade'] },
  'pool': { group: 'activities', name: 'Adversários de sinuca', map: ['arcade'] },
  'golf': { group: 'activities', name: 'Campos de minigolfe', map: ['arcade'] },
  'hunting': { group: 'activities', name: 'Conjuntos de caça do Bret', map: ['bret'] },
  'vehicles': { group: 'discover', name: 'Veículos descobertos', map: ['vehicle'] },
  'weapons': { group: 'discover', name: 'Armas padrão', map: ['weapon'] },
  'animals': { group: 'discover', name: 'Animais estudados', map: ['hunting'] },
};

/** Uma meta com o nome, a área e a conta do save. `done` null: não dá para saber. */
export interface Goal extends Requirement { id: string; goal: number; done: number | null }
/** `manual`: as contagens digitadas por quem não tem save no computador. */
export const goalsOf = (items: Item[], manual: Record<string, number> = {}): Goal[] => items.map(i => ({ ...REQUIREMENTS[i.id], ...i, done: i.done ?? manual[i.id] ?? null }));
export const isDone = (g: Goal) => g.done !== null && g.done >= g.goal;
export const ratio = (g: Goal) => Math.min(1, (g.done ?? 0) / g.goal);
/** As que faltam, da mais perto de fechar para a mais longe. */
export const nearest = (goals: Goal[]) => goals.filter(g => !isDone(g)).sort((a, b) => ratio(b) - ratio(a));
/** Média das metas: cada uma vale o mesmo. */
export const average = (goals: Goal[]) => (goals.length ? Math.floor((goals.reduce((n, g) => n + ratio(g), 0) / goals.length) * 100) : 0);
export const amount = (g: Goal, n: number) => (g.money ? money(n) : n.toLocaleString(LOCALE));
export const tally = (g: Goal) => (isDone(g) ? 'Concluída' : g.done === null ? `Meta: ${amount(g, g.goal)}` : `${amount(g, g.done)} de ${amount(g, g.goal)}`);
