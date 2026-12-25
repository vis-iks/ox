import { timeAgo } from 'optimus-ext/time-ago';
import type { Means } from './model';

/** Days, times, distances and amounts in words, in one place. */
export const DAY = 86_400_000;
/** The language of every date and amount on the page. */
export const LOCALE = 'en-GB';
const RELATIVE = new Intl.RelativeTimeFormat(LOCALE, { numeric: 'auto' });
const format = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(LOCALE, { timeZone: 'UTC', ...options });
const SHORT = format({ day: 'numeric', month: 'short' });
const LONG = format({ day: 'numeric', month: 'long', year: 'numeric' });
const WEEKDAY = format({ weekday: 'long' });
const WEEKDAY_SHORT = format({ weekday: 'short' });
const NUMBER = format({ day: 'numeric' });
const ms = (day: string): number => Date.parse(day.slice(0, 10));

/** The day on the viewer's own calendar, `YYYY-MM-DD`. */
export function isoDay(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
const dates = new Map<string, Date>();
/** The other way round, for a date picker. The same moment is the same object: a new one each time looks like a change to `ngModel`, and it never stops. */
export function toDate(at: string): Date {
  const key = at.length > 10 ? at.slice(0, 16) : `${at}T00:00`;
  if (!dates.has(key)) dates.set(key, new Date(key));
  return dates.get(key)!;
}
export const today = (): string => isoDay(new Date());
/** `14:05`, of a date. */
export const clock = (date: Date): string => `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
export const addDays = (day: string, days: number): string => new Date(ms(day) + days * DAY).toISOString().slice(0, 10);
export const daysBetween = (from: string, to: string): number => Math.round((ms(to) - ms(from)) / DAY);
/** Every day from the first to the last. */
export const daysOf = (from: string, to: string): readonly string[] => Array.from({ length: Math.max(0, daysBetween(from, to) + 1) }, (_, at) => addDays(from, at));
/** 0 is Sunday, as in `opening-hours`. */
export const weekday = (day: string): number => new Date(ms(day)).getUTCDay();
/** Whether it is a day, and not the id of a list. */
export const isDay = (where: string): boolean => /^\d{4}-\d\d-\d\d$/.test(where);

export const weekdayName = (day: string): string => WEEKDAY.format(ms(day));
/** `Sat`. */
export const weekdayShort = (day: string): string => WEEKDAY_SHORT.format(ms(day));
/** `16`. */
export const dayNumber = (day: string): string => NUMBER.format(ms(day));
/** `16 Jan`. */
export const shortDay = (day: string): string => SHORT.format(ms(day));
/** `Sat 16 Jan`. */
export const dayName = (day: string): string => `${weekdayShort(day)} ${shortDay(day)}`;
/** `16 January 2027`. */
export const longDay = (day: string): string => LONG.format(ms(day));
/** `16 – 26 Jan`, or `28 Jan – 3 Feb`. */
export const span = (from: string, to: string): string => (from === to ? shortDay(from) : from.slice(0, 7) === to.slice(0, 7) ? `${dayNumber(from)} – ${shortDay(to)}` : `${shortDay(from)} – ${shortDay(to)}`);
/** `Today`, `Tomorrow`, `Friday`, or `16 Jan`. */
export function dayWord(day: string, now = today()): string {
  const left = daysBetween(now, day);
  return left === 0 ? 'Today' : left === 1 ? 'Tomorrow' : left === -1 ? 'Yesterday' : left > 1 && left < 7 ? weekdayName(day) : shortDay(day);
}
/** `3 hours ago`, `yesterday`. */
export const since = (at: string, now?: number): string => timeAgo(at, now, { locale: LOCALE });
/** How far away a day is: `in 23 days`, `4 months ago`. */
export function away(day: string, now = today()): string {
  const left = daysBetween(now, day);
  return Math.abs(left) < 45 ? RELATIVE.format(left, 'day') : RELATIVE.format(Math.round(left / 30.4), 'month');
}

/** Minutes after midnight of `14:05`. */
export const minutesOf = (time: string): number => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
/** `14:05` of minutes after midnight; past midnight it goes on with the next day. */
export const timeOf = (minutes: number): string => `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(Math.round(minutes) % 60).padStart(2, '0')}`;
/** `45 min`, `1 h 30`, `2 h`. */
export function lasting(minutes: number): string {
  const [hours, rest] = [Math.floor(Math.round(minutes) / 60), Math.round(minutes) % 60];
  return !hours ? `${rest} min` : rest ? `${hours} h ${String(rest).padStart(2, '0')}` : `${hours} h`;
}
/** `450 m`, `2.3 km`, `114 km`. */
export const distance = (metres: number): string => (metres < 995 ? `${Math.round(metres / 10) * 10} m` : `${metres < 19_500 ? (metres / 1000).toFixed(1) : Math.round(metres / 1000)} km`);
export const MEANS_NAMES: Readonly<Record<Means, string>> = { walk: 'On foot', transit: 'Public transport', bike: 'By bike', car: 'By car' };

/** `1 day`, `3 days`. */
export const count = (many: number, one: string, more = `${one}s`): string => `${many} ${many === 1 ? one : more}`;
export const firstName = (name: string): string => name.split(' ')[0];
export const listed = (names: readonly string[]): string => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);
export const sum = (numbers: readonly number[]): number => numbers.reduce((all, one) => all + one, 0);
/** What to compare when somebody searches: small letters without accents. */
export const plain = (text: string): string => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
