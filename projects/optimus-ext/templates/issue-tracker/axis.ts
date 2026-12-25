import { addDays, daysBetween } from './words';

/** How many pixels a day is, for each zoom. */
const ZOOMS = { weeks: 20, months: 7, quarters: 3 } as const;
export type Zoom = keyof typeof ZOOMS;

export interface Tick {
  readonly label: string;
  readonly left: number;
  readonly width: number;
}
export interface Axis {
  readonly from: string;
  readonly to: string;
  readonly perDay: number;
  readonly width: number;
  readonly months: readonly Tick[];
  /** Where the thin lines are: weeks, or months when those are too close together. */
  readonly lines: readonly Tick[];
}

const MONTH = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const SHORT = new Intl.DateTimeFormat('en', { month: 'short', timeZone: 'UTC' });
const monthStart = (day: string): string => `${day.slice(0, 7)}-01`;
const nextMonth = (day: string): string => monthStart(addDays(monthStart(day), 32));

/** A time axis over all these days, in whole months, with some room after the last. */
export function axisOf(days: readonly string[], zoom: Zoom): Axis {
  const sorted = [...days].sort();
  const from = monthStart(addDays(sorted[0], -7));
  const to = nextMonth(addDays(sorted.at(-1)!, 30));
  const perDay = ZOOMS[zoom];
  const at = (day: string) => daysBetween(from, day) * perDay;
  const months: Tick[] = [];
  for (let day = from; day < to; day = nextMonth(day)) months.push({ label: (zoom === 'quarters' ? SHORT : MONTH).format(Date.parse(day)), left: at(day), width: at(nextMonth(day)) - at(day) });
  const weeks: Tick[] = [];
  // Monday is the first day of the week.
  for (let day = addDays(from, (8 - new Date(from).getUTCDay()) % 7); day < to; day = addDays(day, 7)) weeks.push({ label: String(Number(day.slice(8))), left: at(day), width: 7 * perDay });
  return { from, to, perDay, width: at(to), months, lines: zoom === 'quarters' ? months : weeks };
}

/** A bar after it was pulled so many days: the whole bar, or one end of it. It never gets shorter than a day. */
export function pulled(bar: { readonly from: string; readonly to: string }, part: 'all' | 'from' | 'to', days: number): { readonly from: string; readonly to: string } {
  const length = daysBetween(bar.from, bar.to);
  if (part === 'from') return { from: addDays(bar.from, Math.min(days, length)), to: bar.to };
  if (part === 'to') return { from: bar.from, to: addDays(bar.to, Math.max(days, -length)) };
  return { from: addDays(bar.from, days), to: addDays(bar.to, days) };
}
