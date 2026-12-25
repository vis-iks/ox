import type { AmountSplit } from 'optimus-ext/amount-split';
import type { Cost, Person, Stop, Thing } from './model';
import { addDays, today, weekday } from './words';

export const PEOPLE: readonly Person[] = [
  { id: 'mila', name: 'Mila Hartog', email: 'mila@hartog.example', phone: '+31 6 555 0101' },
  { id: 'sem', name: 'Sem Okafor', email: 'sem@okafor.example', phone: '+31 6 555 0102' },
  { id: 'yara', name: 'Yara Lindqvist', email: 'yara@lindqvist.example', phone: '+31 6 555 0103' },
  { id: 'tobias', name: 'Tobias Engel', email: 'tobias@engel.example', phone: '+31 6 555 0104' },
  { id: 'inez', name: 'Inez Caldera', email: 'inez@caldera.example', phone: '+31 6 555 0105' },
];
/** Who you can look as, to see what they see. */
export const VIEWERS: readonly { readonly id: string; readonly short: string }[] = [
  { id: 'mila', short: 'Made it' },
  { id: 'sem', short: 'Goes along' },
  { id: 'inez', short: 'Only looks' },
];

/** The trip to come begins on a Saturday, about three weeks from now. */
export const JAPAN_START = ((): string => {
  let day = addDays(today(), 18);
  while (weekday(day) !== 6) day = addDays(day, 1);
  return day;
})();
/** Today is the fourth day of this one. */
export const PORTUGAL_START = addDays(today(), -3);
export const SCOTLAND_START = addDays(today(), -124);

type Draft = readonly [place: string | null, more?: Partial<Omit<Stop, 'trip' | 'where' | 'place'>>];
/** The stops of a trip, written short: per day or list the places, in order. */
export function stopsOf(trip: string, by: string, days: Readonly<Record<string, readonly Draft[]>>, stays: Readonly<Record<string, number>>): readonly Stop[] {
  return Object.entries(days).flatMap(([where, drafts]) =>
    drafts.map(([place, more]) => ({ id: `${trip}-${more?.booking ? `${more.booking}${more.part === 'to' ? '-to' : ''}` : place}`, trip, where, place, at: null, minutes: stays[place ?? ''] ?? 30, means: null, note: '', by, votes: [], ...more })),
  );
}

/** Costs, written short: what, kind, amount, day, who paid, for whom. */
export function costsOf(trip: string, currency: Cost['currency'], rows: readonly (readonly [string, Cost['kind'], number, string, string, AmountSplit, Partial<Cost>?])[]): readonly Cost[] {
  return rows.map(([what, kind, amount, day, by, split, more], at) => ({ id: `${trip}-cost-${at + 1}`, trip, what, kind, amount, currency, day, by, split, ...more }));
}
/** What to pack or to do, by who has to: `*` before the text is done. */
export function thingsOf(trip: string, list: Thing['list'], rows: readonly (readonly [who: string | null, group: string, ...texts: string[]])[], dues: Readonly<Record<string, string>> = {}): readonly Thing[] {
  return rows.flatMap(([who, group, ...texts], row) => texts.map((own, at) => { const text = own.replace(/^\*/, ''); return { id: `${trip}-${list}-${row}-${at}`, trip, list, who, group, text, done: own.startsWith('*'), due: dues[text] }; }));
}
const hash = (text: string): number => [...text].reduce((all, letter) => (all * 31 + letter.charCodeAt(0)) >>> 0, 7);
/** A ticket that is drawn, so there is a file to open. */
export function ticket(name: string, title: string, rows: readonly (readonly [string, string])[]): { readonly name: string; readonly href: string } {
  let bars = '';
  for (let x = 40, own = hash(title + rows.join()); x < 360; own = hash(`${own}`)) { const wide = 2 + (own % 5); bars += `<rect x="${x}" y="${120 + rows.length * 44}" width="${wide}" height="70"/>`; x += wide + 2 + ((own >> 4) % 5); }
  const lines = rows.map(([label, value], at) => `<text x="40" y="${106 + at * 44}" font-size="11" fill="#64748b">${label}</text><text x="40" y="${124 + at * 44}" font-size="16">${value}</text>`).join('');
  return { name, href: `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 ${220 + rows.length * 44}" font-family="sans-serif"><rect width="400" height="100%" fill="#fff"/><rect width="400" height="72" fill="#0f766e"/><text x="40" y="45" font-size="22" font-weight="700" fill="#fff">${title}</text>${lines}<g transform="translate(0 12)">${bars}</g></svg>`)}` };
}
