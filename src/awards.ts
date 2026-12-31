import type { State } from './api';
import { achievementDescription, achievementName } from './shared/achievement-texts';
import { achievementByNumber, ACHIEVEMENT_SAVE_HASHES } from './shared/achievement-ids';
import { ACHIEVEMENTS } from './shared/achievements';
import { LOCALE } from './strings';

/** 100% de conclusão é a própria conquista nº 13. */
const FULL = 13;

/** Conquistas com nome traduzido; `at` só existe quando o VIceStation anotou a data (o save não a guarda). */
export function awardsOf(state: State, manual: Record<string, true>) {
  const save = state.current;
  const at = state.station?.achievedAt ?? {};
  const have = new Set(Object.keys(at));
  if (!save) for (const a of ACHIEVEMENTS) if (manual[`award:${a.id}`]) have.add(a.id);
  for (const h of save?.awards ?? []) {
    const id = achievementByNumber(ACHIEVEMENT_SAVE_HASHES.indexOf(h) + 1);
    if (id) have.add(id);
  }
  if (save?.percent === 100) have.add(achievementByNumber(FULL)!);
  if (ACHIEVEMENTS.every(a => a.mythic || have.has(a.id))) for (const a of ACHIEVEMENTS) have.add(a.id);
  return ACHIEVEMENTS.map(a => ({
    ...a,
    title: achievementName(a.id, a.name, LOCALE),
    text: achievementDescription(a.id, a.description, LOCALE),
    have: have.has(a.id),
    at: at[a.id] ?? null,
  }));
}
export type Award = ReturnType<typeof awardsOf>[number];
/** As que já saíram, da mais nova para a mais antiga. */
export const latest = (list: Award[]) => list.filter(a => a.have).sort((a, b) => (b.at ?? '').localeCompare(a.at ?? ''));
