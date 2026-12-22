/**
 * The one time-range model (`docs/history/BRIEF.md` §3 *Time*, §7 `TimeRange`): `from` and `to` are
 * either an absolute ISO instant or a relative expression against *now* —
 *
 * - `now`, `now-15m`, `now-1h`, `now-7d`, `now+30s` (units `s m h d w`)
 * - `now/d`: the start of today in the range's time zone (`now-1d/d`: the start of yesterday)
 *
 * — the same shape the URL carries (`?from=now-1h&to=now`), so a link keeps meaning *the last
 * hour* whenever it is opened, while a custom range stays two fixed instants. Pure functions: the
 * caller passes `now` (pages pass `DemoClock.now()`), nothing here reads a clock.
 */

export const TIME_RANGE_PRESETS = ['15m', '1h', '6h', '24h', '7d', 'today'] as const;
export type TimeRangePreset = (typeof TIME_RANGE_PRESETS)[number];

export interface TimeRange {
  /** `now-1h`, `now/d` or an ISO instant. */
  readonly from: string;
  /** `now` or an ISO instant. */
  readonly to: string;
  /** IANA zone the range is shown in and `/d` rounds in, e.g. `Europe/Amsterdam`. */
  readonly timezone: string;
  /** The preset it came from; absent for a custom range. */
  readonly preset?: TimeRangePreset;
}

/** A range resolved to epoch milliseconds, `from < to`. */
export interface ResolvedRange {
  readonly from: number;
  readonly to: number;
}

const UNIT_MS: Readonly<Record<string, number>> = { s: 1_000, m: 60_000, h: 3_600_000, d: 86_400_000, w: 604_800_000 };
const RELATIVE = /^now(?:([+-])(\d{1,6})([smhdw]))?(\/d)?$/;
const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/;

const PRESET_EXPRESSIONS: Readonly<Record<TimeRangePreset, readonly [string, string]>> = {
  '15m': ['now-15m', 'now'],
  '1h': ['now-1h', 'now'],
  '6h': ['now-6h', 'now'],
  '24h': ['now-24h', 'now'],
  '7d': ['now-7d', 'now'],
  today: ['now/d', 'now'],
};

/** True when `value` is the name of a quick range (`1h`, `today` …); narrows its type. */
export function isTimeRangePreset(value: unknown): value is TimeRangePreset {
  return typeof value === 'string' && (TIME_RANGE_PRESETS as readonly string[]).includes(value);
}

/** The range a preset stands for. */
export function presetRange(preset: TimeRangePreset, timezone: string): TimeRange {
  const [from, to] = PRESET_EXPRESSIONS[preset];
  return { from, to, timezone, preset };
}

/** The preset whose expressions these are, if any. */
export function presetOf(from: string, to: string): TimeRangePreset | undefined {
  return TIME_RANGE_PRESETS.find((preset) => PRESET_EXPRESSIONS[preset][0] === from && PRESET_EXPRESSIONS[preset][1] === to);
}

/** A range of two fixed instants. */
export function absoluteRange(from: number, to: number, timezone: string): TimeRange {
  return { from: new Date(from).toISOString(), to: new Date(to).toISOString(), timezone };
}

// --- Time zones ---------------------------------------------------------------------------------

const partFormats = new Map<string, Intl.DateTimeFormat>();

function partsFormat(timezone: string): Intl.DateTimeFormat {
  let format = partFormats.get(timezone);
  if (!format) {
    format = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    partFormats.set(timezone, format);
  }
  return format;
}

/** `true` when `Intl` knows the zone. */
export function isValidTimeZone(timezone: string): boolean {
  try {
    partsFormat(timezone);
    return true;
  } catch {
    return false;
  }
}

interface WallClock {
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly hour: number;
  readonly minute: number;
  readonly second: number;
}

function wallClockOf(ms: number, timezone: string): WallClock {
  const parts: Record<string, number> = {};
  for (const part of partsFormat(timezone).formatToParts(new Date(ms))) {
    if (part.type !== 'literal') parts[part.type] = Number(part.value);
  }
  return { year: parts['year'], month: parts['month'], day: parts['day'], hour: parts['hour'] % 24, minute: parts['minute'], second: parts['second'] };
}

/** How far the zone's wall clock is ahead of UTC at `ms`, in milliseconds (`+02:00` → 7 200 000). */
export function zoneOffset(ms: number, timezone: string): number {
  const wall = wallClockOf(ms, timezone);
  const asUtc = Date.UTC(wall.year, wall.month - 1, wall.day, wall.hour, wall.minute, wall.second);
  return asUtc - Math.floor(ms / 1000) * 1000;
}

/** `+02:00` for Amsterdam in summer, `+00:00` for UTC. */
export function formatOffset(ms: number, timezone: string): string {
  const minutes = Math.round(zoneOffset(ms, timezone) / 60_000);
  const sign = minutes < 0 ? '-' : '+';
  const abs = Math.abs(minutes);
  return `${sign}${String(Math.floor(abs / 60)).padStart(2, '0')}:${String(abs % 60).padStart(2, '0')}`;
}

/** The instant a wall-clock `yyyy-mm-dd` + `HH:MM` names in `timezone`; null when malformed. */
export function zonedInstant(date: string, time: string, timezone: string): number | null {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const t = /^(\d{1,2}):(\d{2})$/.exec(time);
  if (!d || !t) return null;
  const guess = Date.UTC(Number(d[1]), Number(d[2]) - 1, Number(d[3]), Number(t[1]), Number(t[2]));
  // Twice: the offset at the guess can differ from the offset at the answer across a DST change.
  let result = guess - zoneOffset(guess, timezone);
  result = guess - zoneOffset(result, timezone);
  return result;
}

/** The wall clock at `ms` in `timezone` as the date and time field values. */
export function zonedParts(ms: number, timezone: string): { readonly date: string; readonly time: string } {
  const wall = wallClockOf(ms, timezone);
  const pad = (n: number): string => String(n).padStart(2, '0');
  return { date: `${wall.year}-${pad(wall.month)}-${pad(wall.day)}`, time: `${pad(wall.hour)}:${pad(wall.minute)}` };
}

/** Midnight of the day `ms` falls on, in `timezone`. */
export function startOfDay(ms: number, timezone: string): number {
  const { date } = zonedParts(ms, timezone);
  return zonedInstant(date, '00:00', timezone) ?? ms;
}

// --- Expressions ----------------------------------------------------------------------------------

/** An expression (`now-1h`, `now/d`, an ISO instant) as epoch milliseconds; null when invalid. */
export function resolveExpression(expression: string, now: number, timezone: string): number | null {
  const relative = RELATIVE.exec(expression.trim());
  if (relative) {
    const [, sign, amount, unit, roundToDay] = relative;
    let ms = now;
    if (sign) ms += (sign === '-' ? -1 : 1) * Number(amount) * UNIT_MS[unit];
    return roundToDay ? startOfDay(ms, timezone) : ms;
  }
  if (!ISO_INSTANT.test(expression.trim())) return null;
  const ms = Date.parse(expression);
  return Number.isFinite(ms) ? ms : null;
}

/** The range as two instants, or null when either end is invalid or `from` is not before `to`. */
export function resolveRange(range: TimeRange, now: number): ResolvedRange | null {
  const from = resolveExpression(range.from, now, range.timezone);
  const to = resolveExpression(range.to, now, range.timezone);
  return from !== null && to !== null && from < to ? { from, to } : null;
}

/** `true` when either end moves with *now* (the range is *live*). */
export function isRelative(range: TimeRange): boolean {
  return RELATIVE.test(range.from) || RELATIVE.test(range.to);
}

// --- Display ------------------------------------------------------------------------------------

/**
 * `10 Oct 08:42 – 09:42` (one date when both ends share a day) or `9 Oct 23:00 – 10 Oct 01:00`,
 * on a 24-hour clock in the range's zone. Empty for an invalid range.
 */
export function formatRange(range: TimeRange, now: number, lang: string): string {
  const resolved = resolveRange(range, now);
  if (!resolved) return '';
  const day = new Intl.DateTimeFormat(lang, { timeZone: range.timezone, day: 'numeric', month: 'short' });
  const clock = new Intl.DateTimeFormat(lang, { timeZone: range.timezone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const fromDay = day.format(resolved.from);
  const toDay = day.format(resolved.to);
  const from = `${fromDay} ${clock.format(resolved.from)}`;
  const to = fromDay === toDay ? clock.format(resolved.to) : `${toDay} ${clock.format(resolved.to)}`;
  return `${from} – ${to}`;
}

// --- URL ----------------------------------------------------------------------------------------

/** The query parameters a range is shared as: `{ from: 'now-1h', to: 'now' }`. */
export function rangeToParams(range: TimeRange): { readonly from: string; readonly to: string } {
  return { from: range.from, to: range.to };
}

/**
 * A range from the URL's `from`/`to`, or `fallback` when they are missing or do not make a valid
 * range at `now` (a hand-edited link never leaves a page with no range).
 */
export function rangeFromParams(
  params: { readonly from?: string | null; readonly to?: string | null },
  fallback: TimeRange,
  now: number,
): TimeRange {
  const { from, to } = params;
  if (!from || !to) return fallback;
  const range: TimeRange = { from, to, timezone: fallback.timezone, preset: presetOf(from, to) };
  return resolveRange(range, now) ? range : fallback;
}
