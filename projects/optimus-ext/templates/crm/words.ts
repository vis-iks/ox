import { timeAgo } from 'optimus-ext/time-ago';

/** Days, amounts and lengths of time in words, in one place. */
export const DAY = 86_400_000;
const SHORT = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const WEEKDAY = new Intl.DateTimeFormat('en', { weekday: 'long', timeZone: 'UTC' });
const MONTH = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const EURO = new Intl.NumberFormat('en', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const EURO_SHORT = new Intl.NumberFormat('en', { style: 'currency', currency: 'EUR', notation: 'compact', maximumFractionDigits: 1 });

export const money = (euros: number): string => EURO.format(euros);
/** `€24K`, where there is no room for the whole amount. */
export const moneyShort = (euros: number): string => EURO_SHORT.format(euros);

/** The day on the viewer's own calendar, `YYYY-MM-DD`. */
export function isoDay(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
export const today = (): string => isoDay(new Date());
export const dayFromNow = (days: number): string => isoDay(new Date(Date.now() + days * DAY));
export const addDays = (day: string, days: number): string => new Date(Date.parse(day.slice(0, 10)) + days * DAY).toISOString().slice(0, 10);
export const daysBetween = (from: string, to: string): number => Math.round((Date.parse(to.slice(0, 10)) - Date.parse(from.slice(0, 10))) / DAY);
/** The month of a day, so many months further, as `YYYY-MM`. */
export const monthOf = (day: string, further = 0): string => {
  const [year, month] = day.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1 + further, 1)).toISOString().slice(0, 7);
};
export const monthName = (month: string): string => MONTH.format(Date.parse(`${month.slice(0, 7)}-01`));
/** `Dec 24`. */
export const shortDay = (day: string): string => SHORT.format(Date.parse(day.slice(0, 10)));
/** `Today`, `Tomorrow`, `Friday`, or `Dec 24`, with the time when there is one. */
export function dayWord(due: string): string {
  const left = daysBetween(today(), due);
  const word = left === 0 ? 'Today' : left === 1 ? 'Tomorrow' : left === -1 ? 'Yesterday' : left > 1 && left < 7 ? WEEKDAY.format(Date.parse(due.slice(0, 10))) : shortDay(due);
  return due.length > 10 ? `${word}, ${due.slice(11, 16)}` : word;
}

/** `3 hours ago`, `yesterday`. */
export const since = (at: string, now?: number): string => timeAgo(at, now, { locale: 'en' });
export function spell(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  return [minutes >= 60 ? `${Math.floor(minutes / 60)} h` : '', minutes % 60 ? `${minutes % 60} min` : ''].filter(Boolean).join(' ') || '0 min';
}

/** `1 deal`, `3 deals`. */
export const count = (many: number, one: string, more = `${one}s`): string => `${many} ${many === 1 ? one : more}`;
export const people = (many: number): string => count(many, 'person', 'people');
export const firstName = (name: string): string => name.split(' ')[0];
export const sum = (numbers: readonly number[]): number => numbers.reduce((all, one) => all + one, 0);

/** Puts text on the clipboard; `false` when the browser refuses. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
