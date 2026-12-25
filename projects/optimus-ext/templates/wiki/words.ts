import { timeAgo } from 'optimus-ext/time-ago';

/** Days and numbers in words, in one place. */
export const DAY = 86_400_000;
const FULL = new Intl.DateTimeFormat('en', { dateStyle: 'full', timeStyle: 'short' });
const format = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en', { timeZone: 'UTC', ...options });
const SHORT = format({ day: 'numeric', month: 'short' });
const LONG = format({ day: 'numeric', month: 'long', year: 'numeric' });
const WEEKDAY = format({ weekday: 'long' });
const NUMBER = new Intl.NumberFormat('en');

const at = (day: string): number => Date.parse(day.slice(0, 10));
/** The day on the viewer's own calendar, `YYYY-MM-DD`. */
export function isoDay(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
const dates = new Map<string, Date>();
/** The other way round, for a date picker. The same day is the same object: a new one each time looks like a change to `ngModel`, and it never stops. */
export function toDate(day: string): Date {
  const key = day.slice(0, 10);
  if (!dates.has(key)) dates.set(key, new Date(`${key}T00:00`));
  return dates.get(key)!;
}
export const today = (): string => isoDay(new Date());
export const addDays = (day: string, days: number): string => new Date(at(day) + days * DAY).toISOString().slice(0, 10);
export const dayFromNow = (days: number): string => addDays(today(), days);
export const daysBetween = (from: string, to: string): number => Math.round((at(to) - at(from)) / DAY);
/** A moment so many days ago; with `hours` less than a day it is that long ago. */
export const daysAgo = (days: number): string => new Date(Date.now() - days * DAY).toISOString();
/** `Dec 24`. */
export const shortDay = (day: string): string => SHORT.format(at(day));
/** `December 24, 2026`. */
export const longDay = (day: string): string => LONG.format(at(day));
export const fullDate = (iso: string): string => FULL.format(Date.parse(iso));
/** `Today`, `Tomorrow`, `Friday`, or `Dec 24`. */
export function dayWord(day: string): string {
  const left = daysBetween(today(), day);
  return left === 0 ? 'Today' : left === 1 ? 'Tomorrow' : left === -1 ? 'Yesterday' : left > 1 && left < 7 ? WEEKDAY.format(at(day)) : shortDay(day);
}
/** `3 hours ago`, `yesterday`. */
export const since = (at: string, now?: number): string => timeAgo(at, now, { locale: 'en' });
/** `1 page`, `1,204 pages`. */
export const count = (many: number, one: string, more = `${one}s`): string => `${NUMBER.format(many)} ${many === 1 ? one : more}`;
export const firstName = (name: string): string => name.split(' ')[0];
export const listed = (names: readonly string[]): string => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);
export const sum = (numbers: readonly number[]): number => numbers.reduce((all, one) => all + one, 0);
/** For the name of a file or an anchor: `Rye with seeds` is `rye-with-seeds`. */
export const slug = (text: string): string => text.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'page';
/** What belongs together, in the order it came. */
export function groupBy<T>(all: readonly T[], name: (one: T) => string): readonly (readonly [string, readonly T[]])[] {
  const groups = new Map<string, T[]>();
  for (const one of all) groups.set(name(one), [...(groups.get(name(one)) ?? []), one]);
  return [...groups];
}
