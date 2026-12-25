import { timeAgo } from 'optimus-ext/time-ago';
import { zoneOffset } from 'optimus-ext/time-range';
import { clockStep } from 'optimus-ext/time-scale';
import { DAY, HOUR, MINUTE } from './noise';

/** Moments and amounts in words, in one place. */
const formats = new Map<string, Intl.DateTimeFormat>();
function format(at: number, zone: string, key: string, options: Intl.DateTimeFormatOptions): string {
  const id = `${zone}${key}`;
  if (!formats.has(id)) formats.set(id, new Intl.DateTimeFormat('en-GB', { timeZone: zone, ...options }));
  return formats.get(id)!.format(at);
}
/** The zone of whoever looks. */
export const HERE = Intl.DateTimeFormat().resolvedOptions().timeZone;
/** `14:05`. */
export const clock = (at: number, zone = HERE): string => format(at, zone, 'clock', { hour: '2-digit', minute: '2-digit' });
/** `14:05:30`. */
export const exactClock = (at: number, zone = HERE): string => format(at, zone, 'exact', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
/** `24 Dec`. */
export const shortDay = (at: number, zone = HERE): string => format(at, zone, 'day', { day: 'numeric', month: 'short' });
/** `Thu 24 Dec, 14:05:30`. */
export const moment = (at: number, zone = HERE): string => format(at, zone, 'moment', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' });
/** `Today, 14:05`, `Yesterday, 09:12` or `21 Dec, 09:12`. */
export function dayWord(at: number, zone = HERE, now = Date.now()): string {
  const day = shortDay(at, zone);
  return `${day === shortDay(now, zone) ? 'Today' : day === shortDay(now - DAY, zone) ? 'Yesterday' : day}, ${clock(at, zone)}`;
}

/** A moment as a date field wants it, in the zone of this computer: `2026-12-24T14:05`. */
export function toField(at: number): string {
  const own = new Date(at);
  return new Date(at - own.getTimezoneOffset() * MINUTE).toISOString().slice(0, 16);
}

/** Round moments for under a chart, and how each of them reads. */
export function timeTicks(from: number, to: number, most: number, zone = HERE): readonly { readonly at: number; readonly text: string }[] {
  const step = clockStep(to - from, most);
  const offset = zoneOffset(from, zone);
  const all: { at: number; text: string }[] = [];
  for (let at = Math.ceil((from + offset) / step) * step - offset; at <= to; at += step) all.push({ at, text: step >= DAY || (at + offset) % DAY === 0 ? shortDay(at, zone) : step < MINUTE ? exactClock(at, zone) : clock(at, zone) });
  return all;
}

/** `3 hours ago`, `yesterday`. */
export const since = (at: number, now?: number): string => timeAgo(at, now, { locale: 'en' });
/** How long something lasts: `40 s`, `12 min`, `3 h 10 min`, `2 days`. */
export function lasting(ms: number): string {
  if (ms < MINUTE) return `${Math.max(0, Math.round(ms / 1000))} s`;
  const minutes = Math.round(ms / MINUTE);
  if (minutes < 60) return `${minutes} min`;
  if (ms < 2 * DAY) return `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ''}`;
  return count(Math.round(ms / DAY), 'day');
}
/** A length for a list to choose from: `5 minutes`, `1 hour`. */
export const longLength = (ms: number): string => (ms >= DAY ? count(ms / DAY, 'day') : ms >= HOUR ? count(ms / HOUR, 'hour') : ms >= MINUTE ? count(ms / MINUTE, 'minute') : count(ms / 1000, 'second'));

/** `1 panel`, `3 panels`. */
export const count = (many: number, one: string, more = `${one}s`): string => `${many} ${many === 1 ? one : more}`;
export const listed = (names: readonly string[]): string => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);
export const byName = (a: { readonly name: string }, b: { readonly name: string }): number => a.name.localeCompare(b.name);
/** Text for in HTML. */
export const plain = (text: string): string => text.replace(/[&<>"]/g, (own) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[own]!);
let made = 0;
/** A name for something new. */
export const newId = (kind: string): string => `${kind}-${Date.now().toString(36)}${(++made).toString(36)}`;
