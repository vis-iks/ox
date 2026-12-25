/** `3 hours ago`, `3 hr. ago` or `3h ago`: the lengths of `Intl.RelativeTimeFormat`. */
export type TimeAgoFormat = 'long' | 'short' | 'narrow';

/** How `timeAgo` says it. */
export interface TimeAgoOptions {
  /** The language; the browser's when absent. */
  readonly locale?: string;
  /** How long the words are; `long` when absent. */
  readonly format?: TimeAgoFormat;
  /** From this many days away on it says the date, `12 Mar`. */
  readonly dateAfter?: number | null;
  /** What it says of the last 45 seconds; by default what the language has for it. */
  readonly justNow?: string;
  /** The zone whose midnight makes it yesterday; the reader's when absent. */
  readonly timeZone?: string;
}

const DAY = 86_400_000;
const formats = new Map<string, Intl.RelativeTimeFormat>();

function wordsOf(locale: string | undefined, style: TimeAgoFormat, numeric: 'auto' | 'always'): Intl.RelativeTimeFormat {
  const key = `${locale} ${style} ${numeric}`;
  let words = formats.get(key);
  if (!words) formats.set(key, (words = new Intl.RelativeTimeFormat(locale, { style, numeric })));
  return words;
}

/** A date, a number or an ISO text as epoch milliseconds; `null` when it is not a moment. */
export function momentOf(at: Date | number | string | null | undefined): number | null {
  const ms = at instanceof Date ? at.getTime() : typeof at === 'string' ? Date.parse(at) : (at ?? Number.NaN);
  return Number.isFinite(ms) ? ms : null;
}

/** The number of the calendar day a moment is on, so that two can be subtracted, also over the change to summer time. */
function dayNumber(ms: number, timeZone: string | undefined): number {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(ms);
  const part = (type: string): number => Number(parts.find((own) => own.type === type)?.value);
  return Date.UTC(part('year'), part('month') - 1, part('day')) / DAY;
}

/**
 * `just now`, `5 minutes ago`, `yesterday`, `in 3 weeks`: how far `at` is from `now`, in the largest unit that
 * fits. A day is a day of the calendar: 30 hours ago is *yesterday* or *2 days ago*, whichever is true.
 * Empty when `at` is not a moment.
 */
export function timeAgo(at: Date | number | string, now: number = Date.now(), { locale, format = 'long', dateAfter = null, justNow, timeZone }: TimeAgoOptions = {}): string {
  const ms = momentOf(at);
  if (ms === null) return '';
  const seconds = (ms - now) / 1000;
  const far = Math.abs(seconds);
  const words = wordsOf(locale, format, 'always');
  if (far < 45) {
    if (justNow) return justNow;
    // Intl only knows "now" for English, which is no answer to "when was this changed?".
    return format === 'long' && /^en\b/.test(words.resolvedOptions().locale) ? 'just now' : wordsOf(locale, format, 'auto').format(0, 'second');
  }
  const minutes = Math.round(seconds / 60);
  if (Math.abs(minutes) < 60) return words.format(minutes, 'minute');
  const days = far < DAY / 1000 - 1800 ? 0 : dayNumber(ms, timeZone) - dayNumber(now, timeZone);
  if (!days) return words.format(Math.round(seconds / 3600), 'hour');
  const count = Math.abs(days);
  if (dateAfter !== null && count >= dateAfter) {
    const sameYear = new Date(ms).getFullYear() === new Date(now).getFullYear();
    return new Intl.DateTimeFormat(locale, { timeZone, day: 'numeric', month: 'short', year: sameYear ? undefined : 'numeric' }).format(ms);
  }
  // "Last week" and "last month" would be wrong as often as right; "yesterday" is exact.
  if (count < 7) return wordsOf(locale, format, 'auto').format(days, 'day');
  if (count < 30) return words.format(Math.round(days / 7), 'week');
  const months = Math.round(days / 30.44);
  return Math.abs(months) < 12 ? words.format(months, 'month') : words.format(Math.round(days / 365.25) || Math.sign(days), 'year');
}
