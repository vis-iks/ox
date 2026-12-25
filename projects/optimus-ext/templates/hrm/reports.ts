import { gapsFor } from './growth';
import type { Leave, Person } from './model';
import { addDays, daysOf, monthOf, sum, today, weekday } from './words';

/** What the numbers of the reports are made of: plain functions over people and leave. */
const share = (part: number, all: number): number => (all ? Math.round((part / all) * 1000) / 10 : 0);

/** The months up to now, the oldest first. */
export const lastMonths = (many: number): readonly string[] => Array.from({ length: many }, (_, at) => monthOf(today(), at + 1 - many));
export const lastDay = (month: string): string => { const day = daysOf(month).at(-1)!; return day > today() ? today() : day; };

/** Who was there at the end of each month, who came and who went. */
export function perMonth(all: readonly Person[], months: readonly string[]): readonly { readonly month: string; readonly there: number; readonly came: number; readonly went: number }[] {
  return months.map((month) => {
    const day = lastDay(month);
    return { month, there: all.filter(({ started, left }) => started <= day && (!left || left > day)).length, came: all.filter(({ started }) => monthOf(started) === month && started <= day).length, went: all.filter(({ left }) => left && monthOf(left) === month && left <= day).length };
  });
}
/** Of the days that people should have worked, how many in a hundred they were ill. */
export function sickShare(all: readonly Person[], leaves: readonly Leave[], free: ReadonlyMap<string, string>, from: string, to: string): number {
  const ill = leaves.filter((own) => own.kind === 'sick' && own.state === 'yes' && own.from <= to && own.to >= from);
  let [due, away] = [0, 0];
  for (let day = from; day <= to; day = addDays(day, 1)) {
    if (free.has(day)) continue;
    const at = weekday(day);
    for (const { id, days, started, left } of all) {
      if (!days.includes(at) || started > day || (left && left < day)) continue;
      due++;
      const own = ill.find((leave) => leave.person === id && leave.from <= day && leave.to >= day);
      if (own) away += own.half ? 0.5 : 1;
    }
  }
  return share(away, due);
}
/** Of the people who were there in the last year, how many in a hundred left. */
export function turnover(all: readonly Person[]): number {
  const from = addDays(today(), -365);
  const months = perMonth(all, lastMonths(12));
  const average = sum(months.map(({ there }) => there)) / months.length;
  return average ? Math.round((all.filter(({ left }) => left && left > from && left <= today()).length / average) * 100) : 0;
}
/** How many full jobs these people do together. */
export const fullJobs = (all: readonly Person[]): number => Math.round((sum(all.map(({ hours }) => hours)) / 40) * 10) / 10;

/** How many fall between each of these borders. */
export function spread(values: readonly number[], borders: readonly { readonly name: string; readonly until: number }[]): readonly { readonly name: string; readonly count: number }[] {
  return borders.map(({ name, until }, at) => ({ name, count: values.filter((own) => own < until && own >= (borders[at - 1]?.until ?? 0)).length }));
}
/** The skills that jobs ask for and people do not have yet, the most missed first. */
export function missing(all: readonly Person[]): readonly { readonly name: string; readonly people: readonly string[] }[] {
  const found = new Map<string, string[]>();
  for (const person of all) for (const { skill, level, need } of gapsFor(person, person.role)) if (level < need) found.set(skill, [...(found.get(skill) ?? []), person.id]);
  return [...found].map(([name, people]) => ({ name, people })).sort((a, b) => b.people.length - a.people.length || a.name.localeCompare(b.name));
}
