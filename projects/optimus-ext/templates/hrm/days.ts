import type { Half } from './model';
import { addDays, weekday } from './words';

export interface Holiday {
  readonly id: string;
  readonly name: string;
  readonly day: string;
}

/** Easter Sunday, after Gauss. */
export function easter(year: number): string {
  const [a, b, c] = [year % 19, Math.floor(year / 100), year % 100];
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const [month, day] = [Math.floor((h + l - 7 * m + 114) / 31), ((h + l - 7 * m + 114) % 31) + 1];
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** The public holidays of the Netherlands. For another country, change this list. */
export function holidaysOf(year: number): readonly Holiday[] {
  const sunday = easter(year);
  const king = weekday(`${year}-04-27`) === 7 ? `${year}-04-26` : `${year}-04-27`;
  return [
    { id: 'new-year', name: 'New Year’s Day', day: `${year}-01-01` },
    { id: 'easter', name: 'Easter Monday', day: addDays(sunday, 1) },
    { id: 'king', name: 'King’s Day', day: king },
    { id: 'liberation', name: 'Liberation Day', day: `${year}-05-05` },
    { id: 'ascension', name: 'Ascension Day', day: addDays(sunday, 39) },
    { id: 'whit', name: 'Whit Monday', day: addDays(sunday, 50) },
    { id: 'christmas', name: 'Christmas Day', day: `${year}-12-25` },
    { id: 'boxing', name: 'Boxing Day', day: `${year}-12-26` },
  ];
}

/** The days between two days, both included, on which somebody would have worked. */
export function workdays(from: string, to: string, days: readonly number[], free: ReadonlyMap<string, string>): readonly string[] {
  const all: string[] = [];
  for (let day = from; day <= to && all.length < 400; day = addDays(day, 1)) if (days.includes(weekday(day)) && !free.has(day)) all.push(day);
  return all;
}
/** What a leave costs, in days. */
export function cost(from: string, to: string, half: Half, days: readonly number[], free: ReadonlyMap<string, string>): number {
  const all = workdays(from, to, days, free).length;
  return half && from === to ? all / 2 : all;
}
