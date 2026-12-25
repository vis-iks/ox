import { timeAgo } from 'optimus-ext/time-ago';

/** Days, sizes and amounts in words, in one place. */
export const DAY = 86_400_000;
const format = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en', options);
const FULL = format({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const LONG = format({ day: 'numeric', month: 'long', year: 'numeric' });
const MONTH = format({ month: 'long', year: 'numeric' });
const CLOCK = format({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const NUMBER = new Intl.NumberFormat('en');

export const fullDay = (at: Date): string => FULL.format(at);
export const longDay = (at: Date): string => LONG.format(at);
export const monthName = (at: Date): string => MONTH.format(at);
/** `14:05`. */
export const clock = (at: Date): string => CLOCK.format(at);
export const number = (many: number): string => NUMBER.format(many);
/** `1 photo`, `1,204 photos`. */
export const count = (many: number, one: string, more = `${one}s`): string => `${number(many)} ${many === 1 ? one : more}`;
export const listed = (names: readonly string[]): string => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);
export const sum = (numbers: readonly number[]): number => numbers.reduce((all, one) => all + one, 0);
export const upper = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/** `840 KB`, `3.2 MB`, `41 GB`. */
export function size(bytes: number): string {
  const [value, unit] = bytes >= 1e9 ? [bytes / 1e9, 'GB'] : bytes >= 1e6 ? [bytes / 1e6, 'MB'] : [bytes / 1e3, 'KB'];
  return `${NUMBER.format(Number(value.toFixed(value >= 10 ? 0 : 1)))} ${unit}`;
}
/** `0:07`, `1:24`. */
export const length = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
/** `3 hours ago`, `yesterday`. */
export const since = (at: Date, now?: number): string => timeAgo(at, now, { locale: 'en' });
/** From the first day to the last: `3 – 9 May 2024`, or one day when it is one. */
export const between = (from: Date, to: Date): string => LONG.formatRange(from, to);
export const dayStart = (at: Date): Date => new Date(at.getFullYear(), at.getMonth(), at.getDate());
export const addDays = (at: Date, days: number): Date => new Date(at.getFullYear(), at.getMonth(), at.getDate() + days, at.getHours(), at.getMinutes(), at.getSeconds());
/** Whole days from one to the other, also over the change to summer time. */
export const daysBetween = (from: Date, to: Date): number => Math.round((dayStart(to).getTime() - dayStart(from).getTime()) / DAY);
/** A day on the viewer's own calendar, `YYYY-MM-DD`. */
export const isoDay = (at: Date): string => `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}`;
/** How old somebody is on a day, in years, or in months before the second birthday. */
export function ageOn(born: string, at: Date): string {
  const [year, month, day] = born.split('-').map(Number);
  const months = (at.getFullYear() - year) * 12 + at.getMonth() + 1 - month - (at.getDate() < day ? 1 : 0);
  return months < 0 ? '' : months < 24 ? count(months, 'month') : `${Math.floor(months / 12)} years`;
}
