/** Open on these days of the week, from a time to a time. */
export interface OpeningSpan {
  /** The days, as `Date.getDay()` counts them: 0 is Sunday, 1 Monday; 7 is Sunday too. */
  readonly days: readonly number[];
  /** `09:00`. */
  readonly from: string;
  /** `17:00`; `24:00` is midnight, and a time before `from` is after it. */
  readonly to: string;
}

/** A day that is not like the others: closed, or open at other hours. */
export interface OpeningException {
  /** `2026-12-25`. */
  readonly date: string;
  /** The hours of that day; none, and it is closed. */
  readonly spans?: readonly { readonly from: string; readonly to: string }[];
  /** Why: `Christmas Day`. */
  readonly name?: string;
}

/** A stretch of a day in minutes after midnight; past midnight it goes on above 1440. */
export interface OpeningMinutes {
  readonly from: number;
  readonly to: number;
}

/** Whether a place is open at a moment, and when that changes. */
export interface OpeningState {
  readonly open: boolean;
  /** When it closes, or opens again; `null` when it never does. */
  readonly changes: Date | null;
  /** It closes, or opens, within the time that counts as soon. */
  readonly soon: boolean;
}

const DAY = 1440;
const minutesOf = (time: string): number => {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + (minutes || 0);
};
const dateOf = (day: Date): string => `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
const dayAfter = (day: Date, days: number): Date => new Date(day.getFullYear(), day.getMonth(), day.getDate() + days);

/** The hours of one day, in order; what goes on after midnight belongs to the day it began. */
export function openingSpansOn(hours: readonly OpeningSpan[], day: Date, exceptions: readonly OpeningException[] = []): readonly OpeningMinutes[] {
  const own = exceptions.find(({ date }) => date === dateOf(day));
  const spans = own ? (own.spans ?? []) : hours.filter(({ days }) => days.some((one) => one % 7 === day.getDay()));
  return spans
    .map(({ from, to }) => ({ from: minutesOf(from), to: minutesOf(to) }))
    .map(({ from, to }) => ({ from, to: to <= from ? to + DAY : to }))
    .sort((a, b) => a.from - b.from);
}

/** Whether it is open at a moment, and when that changes. `soon` is how many minutes before a change it says so. */
export function openingStateAt(hours: readonly OpeningSpan[], at: Date, exceptions: readonly OpeningException[] = [], soon = 60): OpeningState {
  const today = dayAfter(at, 0);
  const minute = at.getHours() * 60 + at.getMinutes();
  const moment = (day: Date, minutes: number): Date => new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minutes);
  // Everything from yesterday, which may go on after midnight, to a week ahead; spans that touch are one.
  const all: OpeningMinutes[] = [];
  for (let ahead = -1; ahead < 9; ahead++) {
    for (const { from, to } of openingSpansOn(hours, dayAfter(today, ahead), exceptions)) {
      const [start, end] = [from + ahead * DAY, to + ahead * DAY];
      const last = all.at(-1);
      if (last && start <= last.to) all[all.length - 1] = { from: last.from, to: Math.max(last.to, end) };
      else all.push({ from: start, to: end });
    }
  }
  const now = all.find(({ from, to }) => from <= minute && minute < to);
  if (now) return now.to - minute > 7 * DAY ? { open: true, changes: null, soon: false } : { open: true, changes: moment(today, now.to), soon: now.to - minute <= soon };
  const next = all.find(({ from }) => from > minute);
  return { open: false, changes: next ? moment(today, next.from) : null, soon: !!next && next.from - minute <= soon };
}

/** Whether it is open the whole time from one moment to another. */
export function isOpenDuring(hours: readonly OpeningSpan[], from: Date, to: Date, exceptions: readonly OpeningException[] = []): boolean {
  const { open, changes } = openingStateAt(hours, from, exceptions);
  return open && (!changes || changes >= to);
}
