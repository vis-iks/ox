import { timeAgo } from 'optimus-ext/time-ago';

/** Days and amounts in words, in one place. */
export const DAY = 86_400_000;
const SHORT = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric' });
const MOMENT = new Intl.DateTimeFormat('en', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false });

/** A moment so many days from now; below zero is before now. */
export const fromNow = (days: number): string => new Date(Date.now() + days * DAY).toISOString();
export const now = (): string => new Date().toISOString();
/** `Dec 24, 2026`. */
export const shortDay = (iso: string): string => SHORT.format(Date.parse(iso));
/** `Sun, Dec 27, 14:05`. */
export const moment = (iso: string): string => MOMENT.format(Date.parse(iso));
/** The day on the viewer's own calendar, `YYYY-MM-DD`, for the name of a file. */
export function isoDay(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

/** `3 hours ago`, `in 2 days`. */
export const since = (at: string, now?: number): string => timeAgo(at, now, { locale: 'en' });
/** What is left of a time: `2 days and 4 hours`, `12 minutes`, `40 seconds`. */
export function left(iso: string, from = Date.now()): string {
  const seconds = Math.max(0, Math.round((Date.parse(iso) - from) / 1000));
  const parts: readonly [number, string][] = [[Math.floor(seconds / 86_400), 'day'], [Math.floor(seconds / 3600) % 24, 'hour'], [Math.floor(seconds / 60) % 60, 'minute'], [seconds % 60, 'second']];
  const first = parts.findIndex(([many]) => many > 0);
  if (first < 0) return 'no time';
  return parts.slice(first, first + (first < 2 ? 2 : 1)).filter(([many]) => many).map(([many, one]) => count(many, one)).join(' and ');
}

/** `1 login`, `12 logins`. */
export const count = (many: number, one: string, more = `${one}s`): string => `${many} ${many === 1 ? one : more}`;
export const people = (many: number): string => count(many, 'person', 'people');
export const listed = (names: readonly string[]): string => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);
/** A few names, and how many more there are. */
export const shortList = (names: readonly string[], most = 3): string => (names.length > most ? `${names.slice(0, most).join(', ')} and ${names.length - most} more` : listed(names));
export const firstName = (name: string): string => name.split(' ')[0];
export const byName = (a: { readonly name: string }, b: { readonly name: string }): number => a.name.localeCompare(b.name, 'en', { sensitivity: 'base', numeric: true });
/** `820 bytes`, `14 KB`. */
export const weight = (bytes: number): string => (bytes < 1000 ? count(bytes, 'byte') : bytes < 1_000_000 ? `${Math.round(bytes / 1000)} KB` : `${(bytes / 1_000_000).toFixed(1)} MB`);

let made = 0;
/** An id of our own, until your server gives one. */
export const newId = (what: string): string => `${what}-${Date.now().toString(36)}-${++made}`;
