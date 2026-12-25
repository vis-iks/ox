import { timeAgo } from 'optimus-ext/time-ago';

const FULL = new Intl.DateTimeFormat('en', { dateStyle: 'full', timeStyle: 'short' });

/** `3 hours ago`, `yesterday`. */
export const since = (at: string, now?: number): string => timeAgo(at, now, { locale: 'en' });
export const fullDate = (iso: string): string => FULL.format(Date.parse(iso));
/** `1 vote`, `2 votes`. */
export const count = (many: number, one: string, more = `${one}s`): string => `${many} ${many === 1 ? one : more}`;
export const sizeOf = (bytes: number): string => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);
let made = 0;
/** A name for something that was just made. */
export const newId = (kind: string): string => `${kind}-${Date.now().toString(36)}-${++made}`;
