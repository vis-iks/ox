import { addDays, addMonths, isLocalDate, startOfWeek, weekdayOf, type LocalDate } from './recurrence-dates';

export type { LocalDate } from './recurrence-dates';

/**
 * Repeat rules, pure and DST-safe (days are `yyyy-mm-dd` strings, see `dates.ts`): the model the
 * recurrence editor edits, the dates a rule produces, and its two portable spellings, an iCalendar
 * `RRULE` and a five-field cron expression. Weekdays are numbers, 0 = Monday … 6 = Sunday.
 */

export const REPEAT_FREQUENCIES = ['daily', 'weekly', 'monthly', 'yearly'] as const;
export type RepeatFrequency = (typeof REPEAT_FREQUENCIES)[number];

/** How a rule stops: never, after a number of occurrences (the first counts), or after a day. */
export type RepeatEnd =
  | { readonly kind: 'never' }
  | { readonly kind: 'count'; readonly count: number }
  | { readonly kind: 'until'; readonly until: LocalDate };

export interface RecurrenceRule {
  readonly freq: RepeatFrequency;
  /** Every `interval` days, weeks, months or years; at least 1. */
  readonly interval: number;
  /** Weekly only: the days of the week, sorted. Empty means the weekday of the start. */
  readonly weekdays: readonly number[];
  readonly end: RepeatEnd;
}

export const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6] as const;
export const WORK_WEEK: readonly number[] = [0, 1, 2, 3, 4];

/** A fresh rule: every 1 day, week, month or year (weekly by default), no chosen weekdays, never ending. */
export function defaultRule(freq: RepeatFrequency = 'weekly'): RecurrenceRule {
  return { freq, interval: 1, weekdays: [], end: { kind: 'never' } };
}

/** The rule with its numbers made sane: interval >= 1, weekdays unique and sorted, count >= 1. */
export function normalizeRule(rule: RecurrenceRule): RecurrenceRule {
  const interval = Math.max(1, Math.floor(Number(rule.interval)) || 1);
  const weekdays = rule.freq === 'weekly' ? [...new Set(rule.weekdays.filter((day) => day >= 0 && day <= 6))].sort((a, b) => a - b) : [];
  const end: RepeatEnd = rule.end.kind === 'count' ? { kind: 'count', count: Math.max(1, Math.floor(Number(rule.end.count)) || 1) } : rule.end;
  return { freq: rule.freq, interval, weekdays, end };
}

/** True for a weekly rule on Monday to Friday, every week: the "every weekday" preset. */
export function isEveryWeekday(rule: RecurrenceRule): boolean {
  return rule.freq === 'weekly' && rule.interval === 1 && rule.weekdays.length === 5 && WORK_WEEK.every((day) => rule.weekdays.includes(day));
}

const SAFETY = 5000;

/**
 * The days a rule falls on, from `start` (always the first, when the rule has a weekday that
 * matches it; a weekly rule starts on its first matching day on or after `start`). `from` skips the
 * earlier ones (they still count towards `count`); `limit` caps the list.
 */
export function occurrences(rule: RecurrenceRule, start: LocalDate, limit = 10, from: LocalDate = start): readonly LocalDate[] {
  const r = normalizeRule(rule);
  const out: LocalDate[] = [];
  let produced = 0;
  const maxCount = r.end.kind === 'count' ? r.end.count : Infinity;
  const until = r.end.kind === 'until' ? r.end.until : null;

  /** Takes a day; returns false when the rule is over or the list is full. */
  const take = (day: LocalDate): boolean => {
    if (until && day > until) return false;
    if (produced >= maxCount) return false;
    produced++;
    if (day >= from) out.push(day);
    return out.length < limit;
  };

  for (let step = 0; step < SAFETY; step++) {
    if (r.freq === 'daily') {
      if (!take(addDays(start, step * r.interval))) break;
    } else if (r.freq === 'weekly') {
      const days = r.weekdays.length ? r.weekdays : [weekdayOf(start)];
      const weekStart = addDays(startOfWeek(start), step * 7 * r.interval);
      let stop = false;
      for (const weekday of days) {
        const day = addDays(weekStart, weekday);
        if (day < start) continue;
        if (!take(day)) {
          stop = true;
          break;
        }
      }
      if (stop) break;
    } else {
      const months = r.freq === 'monthly' ? step * r.interval : step * r.interval * 12;
      if (!take(addMonths(start, months))) break;
    }
  }
  return out;
}

/** The last day of a finite rule, or null when it never ends. */
export function lastOccurrence(rule: RecurrenceRule, start: LocalDate): LocalDate | null {
  if (rule.end.kind === 'never') return null;
  const all = occurrences(rule, start, SAFETY);
  return all.length ? all[all.length - 1] : null;
}

const ICAL_DAYS = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'] as const;
const ICAL_FREQ: Readonly<Record<RepeatFrequency, string>> = { daily: 'DAILY', weekly: 'WEEKLY', monthly: 'MONTHLY', yearly: 'YEARLY' };

/** `FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,WE;COUNT=6`, the value of an iCalendar `RRULE`. */
export function toRRule(rule: RecurrenceRule): string {
  const r = normalizeRule(rule);
  const parts = [`FREQ=${ICAL_FREQ[r.freq]}`];
  if (r.interval > 1) parts.push(`INTERVAL=${r.interval}`);
  if (r.weekdays.length) parts.push(`BYDAY=${r.weekdays.map((day) => ICAL_DAYS[day]).join(',')}`);
  if (r.end.kind === 'count') parts.push(`COUNT=${r.end.count}`);
  if (r.end.kind === 'until') parts.push(`UNTIL=${r.end.until.replaceAll('-', '')}`);
  return parts.join(';');
}

/** The inverse of `toRRule`; null for anything this model cannot say (BYMONTHDAY, BYSETPOS, …). */
export function parseRRule(text: string): RecurrenceRule | null {
  const map = new Map<string, string>();
  for (const part of text.replace(/^RRULE:/i, '').split(';')) {
    const [key, value] = part.split('=');
    if (!key || value === undefined) return null;
    map.set(key.toUpperCase(), value.toUpperCase());
  }
  const freq = REPEAT_FREQUENCIES.find((candidate) => ICAL_FREQ[candidate] === map.get('FREQ'));
  if (!freq) return null;
  const supported = new Set(['FREQ', 'INTERVAL', 'BYDAY', 'COUNT', 'UNTIL']);
  if ([...map.keys()].some((key) => !supported.has(key))) return null;
  const interval = map.has('INTERVAL') ? Number(map.get('INTERVAL')) : 1;
  if (!Number.isInteger(interval) || interval < 1) return null;
  let weekdays: number[] = [];
  if (map.has('BYDAY')) {
    weekdays = (map.get('BYDAY') ?? '').split(',').map((day) => ICAL_DAYS.indexOf(day as (typeof ICAL_DAYS)[number]));
    if (freq !== 'weekly' || weekdays.some((day) => day < 0)) return null;
  }
  let end: RepeatEnd = { kind: 'never' };
  if (map.has('COUNT')) {
    const count = Number(map.get('COUNT'));
    if (!Number.isInteger(count) || count < 1) return null;
    end = { kind: 'count', count };
  } else if (map.has('UNTIL')) {
    const raw = (map.get('UNTIL') ?? '').slice(0, 8);
    const until = `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}`;
    if (!isLocalDate(until)) return null;
    end = { kind: 'until', until };
  }
  return normalizeRule({ freq, interval, weekdays, end });
}

const pad = (n: number): string => String(n).padStart(2, '0');

/**
 * A five-field cron expression (`minute hour day-of-month month day-of-week`) for a rule at a time.
 * Cron cannot count or stop, so only open-ended rules every 1 day/week/month/year have one; else null.
 * `start` supplies the day of the month (and month) for monthly and yearly rules.
 */
export function toCron(rule: RecurrenceRule, time: string, start: LocalDate): string | null {
  const r = normalizeRule(rule);
  const match = /^(\d{1,2}):(\d{2})$/.exec(time);
  if (!match || r.interval !== 1 || r.end.kind !== 'never') return null;
  const head = `${Number(match[2])} ${Number(match[1])}`;
  const day = Number(start.slice(8));
  const month = Number(start.slice(5, 7));
  switch (r.freq) {
    case 'daily':
      return `${head} * * *`;
    case 'weekly': {
      const days = (r.weekdays.length ? r.weekdays : [weekdayOf(start)]).map((weekday) => (weekday + 1) % 7);
      return `${head} * * ${days.join(',')}`;
    }
    case 'monthly':
      return `${head} ${day} * *`;
    case 'yearly':
      return `${head} ${day} ${month} *`;
  }
}

/** Reads a cron expression the editor can show: the rule and its `HH:MM`, or null (steps, names, …). */
export function parseCron(text: string): { rule: RecurrenceRule; time: string } | null {
  const fields = text.trim().split(/\s+/);
  if (fields.length !== 5) return null;
  const [minute, hour, dom, mon, dow] = fields;
  const num = (value: string, max: number, min = 0): number | null => (/^\d{1,2}$/.test(value) && Number(value) >= min && Number(value) <= max ? Number(value) : null);
  const m = num(minute, 59);
  const h = num(hour, 23);
  if (m === null || h === null) return null;
  const time = `${pad(h)}:${pad(m)}`;
  if (dom === '*' && mon === '*' && dow === '*') return { rule: defaultRule('daily'), time };
  if (dom === '*' && mon === '*') {
    const weekdays: number[] = [];
    for (const part of dow.split(',')) {
      const range = /^(\d)-(\d)$/.exec(part);
      const from = range ? Number(range[1]) : num(part, 7);
      const to = range ? Number(range[2]) : from;
      if (from === null || to === null || from > to || to > 7) return null;
      for (let d = from; d <= to; d++) weekdays.push((d + 6) % 7);
    }
    return { rule: normalizeRule({ ...defaultRule('weekly'), weekdays }), time };
  }
  if (dow !== '*' || num(dom, 31, 1) === null) return null;
  if (mon === '*') return { rule: defaultRule('monthly'), time };
  return num(mon, 12, 1) === null ? null : { rule: defaultRule('yearly'), time };
}
