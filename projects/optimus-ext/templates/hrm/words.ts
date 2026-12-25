import { timeAgo } from 'optimus-ext/time-ago';

/** Days, hours and amounts in words, in one place. */
export const DAY = 86_400_000;
const format = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en', { timeZone: 'UTC', ...options });
const SHORT = format({ day: 'numeric', month: 'short' });
const LONG = format({ day: 'numeric', month: 'long', year: 'numeric' });
const WEEKDAY = format({ weekday: 'long' });
const MONTH = format({ month: 'long', year: 'numeric' });
const EURO = new Intl.NumberFormat('en', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });

export const money = (euros: number): string => EURO.format(euros);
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
/** `14:05`. */
export const clock = (date = new Date()): string => `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
export const addDays = (day: string, days: number): string => new Date(at(day) + days * DAY).toISOString().slice(0, 10);
export const dayFromNow = (days: number): string => addDays(today(), days);
export const daysBetween = (from: string, to: string): number => Math.round((at(to) - at(from)) / DAY);
/** 1 is Monday, 7 is Sunday. */
export const weekday = (day: string): number => new Date(at(day)).getUTCDay() || 7;
export const mondayOf = (day: string): string => addDays(day, 1 - weekday(day));
/** The month of a day, so many months further, as `YYYY-MM`. */
export const monthOf = (day: string, further = 0): string => {
  const [year, month] = day.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1 + further, 1)).toISOString().slice(0, 7);
};
/** All days of a month. */
export const daysOf = (month: string): readonly string[] => {
  const first = `${month}-01`;
  return Array.from({ length: daysBetween(first, `${monthOf(first, 1)}-01`) }, (_, day) => addDays(first, day));
};

export const monthName = (month: string): string => MONTH.format(at(`${month.slice(0, 7)}-01`));
export const weekdayName = (day: string): string => WEEKDAY.format(at(day));
/** `Dec 24`. */
export const shortDay = (day: string): string => SHORT.format(at(day));
/** `December 24, 2026`. */
export const longDay = (day: string): string => LONG.format(at(day));
/** `Today`, `Tomorrow`, `Friday`, or `Dec 24`, with the time when there is one. */
export function dayWord(day: string): string {
  const left = daysBetween(today(), day);
  const word = left === 0 ? 'Today' : left === 1 ? 'Tomorrow' : left === -1 ? 'Yesterday' : left > 1 && left < 7 ? weekdayName(day) : shortDay(day);
  return day.length > 10 ? `${word}, ${day.slice(11, 16)}` : word;
}
/** `Dec 24`, or `Dec 24 – Jan 2`. */
export const span = (from: string, to: string): string => (from === to ? shortDay(from) : `${shortDay(from)} – ${shortDay(to)}`);
/** `3 hours ago`, `yesterday`. */
export const since = (at: string, now?: number): string => timeAgo(at, now, { locale: 'en' });
/** How long somebody is here: `3 years and 2 months`. */
export function stay(from: string, to = today()): string {
  const months = Math.max(0, Math.floor(daysBetween(from, to) / 30.44));
  const parts = [months >= 12 ? count(Math.floor(months / 12), 'year') : '', months % 12 || months < 12 ? count(months % 12, 'month') : ''];
  return parts.filter(Boolean).join(' and ');
}
export const ageOn = (born: string, day: string): number => Number(day.slice(0, 4)) - Number(born.slice(0, 4)) - (day.slice(5, 10) < born.slice(5, 10) ? 1 : 0);

export const minutesOf = (time: string): number => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
/** Minutes as `7:30`, below zero as `−0:15`. */
export const hours = (minutes: number): string => `${minutes < 0 ? '−' : ''}${Math.floor(Math.abs(Math.round(minutes)) / 60)}:${String(Math.abs(Math.round(minutes)) % 60).padStart(2, '0')}`;
export const signed = (minutes: number): string => (Math.round(minutes) > 0 ? `+${hours(minutes)}` : hours(minutes));

/** `1 day`, `2.5 days`. */
export const count = (many: number, one: string, more = `${one}s`): string => `${many} ${many === 1 ? one : more}`;
export const people = (many: number): string => count(many, 'person', 'people');
export const firstName = (name: string): string => name.split(' ')[0];
export const listed = (names: readonly string[]): string => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);
export const sum = (numbers: readonly number[]): number => numbers.reduce((all, one) => all + one, 0);
export const byName = (a: { readonly name: string }, b: { readonly name: string }): number => a.name.localeCompare(b.name);
