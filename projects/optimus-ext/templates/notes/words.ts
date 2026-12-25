import { timeAgo } from 'optimus-ext/time-ago';

/** Days, hours and numbers in words, in one place. */
const NUMBER = new Intl.NumberFormat('en');
const pad = (number: number, length = 2): string => String(number).padStart(length, '0');

/** The day on the viewer's own calendar, `YYYY-MM-DD`. */
export const isoDay = (date: Date): string => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
export const today = (): string => isoDay(new Date());
/** A day as a date at its first minute, on the viewer's own clock. */
export const dateOf = (day: string): Date => new Date(`${day.slice(0, 10)}T00:00`);
export function addDays(day: string, days: number): string {
  const date = dateOf(day);
  date.setDate(date.getDate() + days);
  return isoDay(date);
}
export const dayFromNow = (days: number): string => addDays(today(), days);
export const isDay = (text: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(text) && isoDay(dateOf(text)) === text;
/** So many days before now, at an hour of that day. */
export const momentAgo = (days: number, clock = '19:40'): string => new Date(`${dayFromNow(-days)}T${clock}`).toISOString();

const days = new Map<string, Date>();
/** For a date picker. The same day is the same object: a new one each time looks like a change to `ngModel`, and it never stops. */
export function toDate(day: string): Date | null {
  if (!isDay(day)) return null;
  if (!days.has(day)) days.set(day, dateOf(day));
  return days.get(day)!;
}

/** A date in a form such as `dddd D MMMM YYYY` or `HH:mm`. What is between square brackets stays as it is. */
export function formatDate(date: Date, form: string): string {
  const say = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en', options).format(date);
  const parts: Record<string, () => string> = {
    YYYY: () => String(date.getFullYear()), YY: () => pad(date.getFullYear() % 100),
    MMMM: () => say({ month: 'long' }), MMM: () => say({ month: 'short' }), MM: () => pad(date.getMonth() + 1), M: () => String(date.getMonth() + 1),
    DD: () => pad(date.getDate()), D: () => String(date.getDate()),
    dddd: () => say({ weekday: 'long' }), ddd: () => say({ weekday: 'short' }),
    HH: () => pad(date.getHours()), H: () => String(date.getHours()), mm: () => pad(date.getMinutes()), ss: () => pad(date.getSeconds()),
  };
  return form.replace(/\[([^\]]*)\]|YYYY|YY|MMMM|MMM|MM|M|DD|D|dddd|ddd|HH|H|mm|ss/g, (part, kept?: string) => kept ?? parts[part]());
}

/** `3 hours ago`, `yesterday`. */
export const since = (at: string, now?: number): string => timeAgo(at, now, { locale: 'en' });

export const number = (many: number): string => NUMBER.format(many);
/** `1 note`, `12 notes`. */
export const count = (many: number, one: string, more = `${one}s`): string => `${number(many)} ${many === 1 ? one : more}`;
export const byText = (a: string, b: string): number => a.localeCompare(b, 'en', { numeric: true, sensitivity: 'base' });
