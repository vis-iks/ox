import { PROFILES } from './data';
import type { Person } from './model';
import { sum } from './words';

export interface Gap {
  readonly skill: string;
  readonly level: number;
  readonly need: number;
}
/** What a job asks, against what somebody can. */
export const gapsFor = (person: Person, role: string): readonly Gap[] => Object.entries(PROFILES[role] ?? {}).map(([skill, need]) => ({ skill, need, level: person.skills[skill] ?? 0 }));
/** How much of a job somebody can do already, in per cent. */
export function fit(person: Person, role: string): number {
  const gaps = gapsFor(person, role);
  return gaps.length ? Math.round((sum(gaps.map(({ level, need }) => Math.min(level, need))) / sum(gaps.map(({ need }) => need))) * 100) : 0;
}
/** 0 still learns the job, 1 does it, 2 does more than it asks. */
export function standing(person: Person): 0 | 1 | 2 {
  const gaps = gapsFor(person, person.role);
  if (!gaps.length) return 1;
  const over = sum(gaps.map(({ level, need }) => level - need)) / gaps.length;
  return over < -0.3 ? 0 : over < 0.34 ? 1 : 2;
}
export const STANDINGS = ['Still learns the job', 'Does the job', 'Does more than it asks'] as const;
