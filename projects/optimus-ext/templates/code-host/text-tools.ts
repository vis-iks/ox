import { timeAgo } from 'optimus-ext/time-ago';

/** Words about time, small numbers and links, in one place. */
const DAY = new Intl.DateTimeFormat('en', { weekday: 'long', day: 'numeric', month: 'long' });
const SHORT = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric' });

/** `3 hours ago`, `yesterday`, `2 months ago`. */
export const since = (at: string, now?: number): string => timeAgo(at, now, { locale: 'en' });
export const shortDate = (iso: string): string => SHORT.format(Date.parse(iso));
export const dayOf = (iso: string): string => DAY.format(Date.parse(iso));
/** `1 file`, `3 files`. */
export const count = (many: number, one: string, more = `${one}s`): string => `${many} ${many === 1 ? one : more}`;
export const sizeOf = (text: string): string => (text.length < 1024 ? `${text.length} bytes` : `${(text.length / 1024).toFixed(1)} kB`);

export const escapeHtml = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** `Ada, Bo and Mei`. */
export const listed = (words: readonly string[]): string => new Intl.ListFormat('en').format(words);
/** `1 m 04 s`. */
export const took = (ms: number): string => (ms < 60_000 ? `${Math.max(1, Math.round(ms / 1000))} s` : `${Math.floor(ms / 60_000)} m ${String(Math.round((ms % 60_000) / 1000)).padStart(2, '0')} s`);

/** The issues a text says it closes: `Closes #57`. */
export function closedBy(html: string): readonly number[] {
  const words = html.replace(/<[^>]*>/g, ' ');
  return [...new Set([...words.matchAll(/\b(?:closes|fixes|resolves) #(\d+)/gi)].map(([, number]) => Number(number)))];
}

/** `Sticky search, again` as `sticky-search-again`, for a branch or a label. */
export const slugOf = (text: string): string => text.toLowerCase().replace(/[^a-z0-9./-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

/** Puts text on the clipboard; `false` when the browser refuses. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
