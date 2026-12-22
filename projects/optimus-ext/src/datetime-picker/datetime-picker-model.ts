import { dateOf, isLocalDate, type LocalDate, type LocalDateTime } from 'optimus-ext/scheduler';

/** `yyyy-mm-ddTHH:mm` with a real day and a 24-hour time, nothing else. */
const SHAPE = /^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):([0-5]\d)$/;

/** The time the first pick of a day gets when the field is empty. */
export const DEFAULT_PICKER_TIME = '09:00';

/** Two digits. */
export const pad2 = (n: number): string => String(n).padStart(2, '0');

/** Whether `value` is a real day with a 24-hour time, `yyyy-mm-ddTHH:mm`. */
export function isLocalDateTime(value: string | null | undefined): value is LocalDateTime {
  const match = SHAPE.exec(value ?? '');
  return match !== null && isLocalDate(match[1]);
}

/** The value kept when it is a valid `yyyy-mm-ddTHH:mm`, else null. */
export function parseDateTime(value: string | null | undefined): LocalDateTime | null {
  return isLocalDateTime(value) ? value : null;
}

/** `min`/`max` are inclusive; either may be null (or malformed, which counts as none). */
export function withinBounds(value: LocalDateTime, min: string | null, max: string | null): boolean {
  const low = parseDateTime(min);
  const high = parseDateTime(max);
  return (!low || value >= low) && (!high || value <= high);
}

/** The value moved to the nearest allowed moment. */
export function clampDateTime(value: LocalDateTime, min: string | null, max: string | null): LocalDateTime {
  const low = parseDateTime(min);
  const high = parseDateTime(max);
  if (low && value < low) return low;
  if (high && value > high) return high;
  return value;
}

/** Whether no moment of `day` is allowed: it is before `min`'s day or after `max`'s. */
export function dayBlocked(day: LocalDate, min: string | null, max: string | null): boolean {
  const low = parseDateTime(min);
  const high = parseDateTime(max);
  return (low !== null && day < dateOf(low)) || (high !== null && day > dateOf(high));
}

/** One entry of the hour or minute list. */
export interface TimeOption {
  /** The hour (0 to 23) or minute (0 to 59). */
  readonly value: number;
  /** Two digits. */
  readonly text: string;
  /** It is the one in the value. */
  readonly on: boolean;
  /** No allowed moment has it. */
  readonly blocked: boolean;
  /** It takes the list's one tab stop. */
  readonly tab: boolean;
}

/** The hour part of a value; the default time's when there is none. */
export function hourOf(value: LocalDateTime | null): number {
  return Number((value ?? `T${DEFAULT_PICKER_TIME}`).slice(-5, -3));
}

/** The minute part of a value; the default time's when there is none. */
export function minuteOf(value: LocalDateTime | null): number {
  return Number((value ?? `T${DEFAULT_PICKER_TIME}`).slice(-2));
}

/** Hours 0 to 23 on the value's day (`today` when empty), greyed out when no moment of that hour is allowed. */
export function hourOptions(value: LocalDateTime | null, today: LocalDate, min: string | null, max: string | null): readonly TimeOption[] {
  const date = dateOf(value ?? `${today}T00:00`);
  const current = hourOf(value);
  return Array.from({ length: 24 }, (_, hour) => ({
    value: hour,
    text: pad2(hour),
    on: value !== null && hour === current,
    blocked: !withinBounds(`${date}T${pad2(hour)}:59`, min, null) || !withinBounds(`${date}T${pad2(hour)}:00`, null, max),
    tab: hour === current,
  }));
}

/** The minutes every `step` (1 to 30), and the value's own minute even when it is off the grid. */
export function minuteOptions(value: LocalDateTime | null, today: LocalDate, min: string | null, max: string | null, step: number): readonly TimeOption[] {
  const date = dateOf(value ?? `${today}T00:00`);
  const size = Math.max(1, Math.min(30, Math.floor(step) || 1));
  const current = minuteOf(value);
  const list = new Set<number>();
  for (let minute = 0; minute < 60; minute += size) list.add(minute);
  if (value) list.add(current);
  return [...list]
    .sort((a, b) => a - b)
    .map((minute) => ({
      value: minute,
      text: pad2(minute),
      on: value !== null && minute === current,
      blocked: !withinBounds(`${date}T${pad2(hourOf(value))}:${pad2(minute)}`, min, max),
      tab: minute === current,
    }));
}

/** Where Up, Down, Home and End take the pick in a list: the nearest allowed neighbour; `undefined` for any other key or when nothing is allowed. */
export function listTarget(options: readonly TimeOption[], current: number, key: string): number | undefined {
  const values = options.filter((option) => !option.blocked).map((option) => option.value);
  if (!values.length) return undefined;
  const index = values.indexOf(current);
  switch (key) {
    case 'ArrowDown':
      return values[Math.min(values.length - 1, index + 1)];
    case 'ArrowUp':
      return values[Math.max(0, index <= 0 ? 0 : index - 1)];
    case 'Home':
      return values[0];
    case 'End':
      return values[values.length - 1];
    default:
      return undefined;
  }
}
