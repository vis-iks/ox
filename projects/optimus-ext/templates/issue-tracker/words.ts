import { timeAgo } from 'optimus-ext/time-ago';

/** Days, lengths of time and small numbers in words, in one place. */
export const DAY = 86_400_000;
const SHORT = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/** A day as `YYYY-MM-DD`, so many days from now. */
export const dayFromNow = (days: number): string => isoDay(new Date(Date.now() + days * DAY));
/** The day on the viewer's own calendar. */
export function isoDay(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
export const today = (): string => isoDay(new Date());
export const addDays = (day: string, days: number): string => new Date(Date.parse(day) + days * DAY).toISOString().slice(0, 10);
export const daysBetween = (from: string, to: string): number => Math.round((Date.parse(to.slice(0, 10)) - Date.parse(from.slice(0, 10))) / DAY);
/** `24 Dec`. */
export const shortDay = (day: string): string => SHORT.format(Date.parse(day.slice(0, 10)));

/** `3 hours ago`, `yesterday`. */
export const since = (at: string, now?: number): string => timeAgo(at, now, { locale: 'en' });
/** How a day stands against today: `late`, `soon` (today or tomorrow), or neither. */
export function dueLook(due: string | null, done: boolean): 'late' | 'soon' | null {
  if (!due || done) return null;
  const left = daysBetween(today(), due);
  return left < 0 ? 'late' : left < 2 ? 'soon' : null;
}

/** `1 issue`, `3 issues`. */
export const count = (many: number, one: string, more = `${one}s`): string => `${many} ${many === 1 ? one : more}`;
/** `1h 30m`; a day is eight hours of work. */
export function spell(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  const parts = [[Math.floor(minutes / 480), 'd'], [Math.floor((minutes % 480) / 60), 'h'], [minutes % 60, 'm']] as const;
  return parts.filter(([many]) => many).map(([many, unit]) => `${many}${unit}`).join(' ') || '0m';
}
export const slugOf = (text: string): string => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

/** Puts text on the clipboard; `false` when the browser refuses. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
