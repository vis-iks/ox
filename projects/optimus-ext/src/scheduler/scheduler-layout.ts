import { addDays, dateOf, daysBetween, minutesOfTime, timeOf } from './scheduler-dates';
import type { DateRange, LocalDate, LocalDateTime, TimelineSpan } from './scheduler-model';

/**
 * The timeline's geometry, pure: where a moment falls on a horizontal axis of hours, and how
 * bookings that overlap in one row stack into lanes. A day span shows all 24 hours; a week span
 * shows each day's working hours side by side, so the evenings don't take most of the width.
 *
 * Positions are in hours from the axis start, not pixels: the page multiplies them by its zoom
 * (one CSS custom property), so zooming moves nothing here.
 */

/** One stretch of the axis: a day, from `startMinute` to `endMinute` after its midnight. */
export interface AxisSegment {
  readonly day: LocalDate;
  readonly startMinute: number;
  readonly endMinute: number;
  /** Where it starts on the axis, in hours. */
  readonly x: number;
  readonly width: number;
}

export interface TimelineAxis {
  readonly segments: readonly AxisSegment[];
  /** Axis units (hours) per minute: 1/60. */
  readonly perMinute: number;
  readonly width: number;
}

/** The hours a week span shows of each day. */
export const WEEK_HOURS = { start: 7 * 60, end: 20 * 60 } as const;
/** The axis of a timeline: one segment per day of `range`, each the whole day (`day` span) or its working hours (`week` span). */
export function timelineAxis(span: TimelineSpan, range: DateRange): TimelineAxis {
  const perMinute = 1 / 60;
  const days = Array.from({ length: daysBetween(range.from, range.to) }, (_, i) => addDays(range.from, i));
  const [start, end] = span === 'day' ? [0, 24 * 60] : [WEEK_HOURS.start, WEEK_HOURS.end];
  const width = (end - start) * perMinute;
  const segments = days.map((day, i) => ({ day, startMinute: start, endMinute: end, x: i * width, width }));
  return { segments, perMinute, width: segments.length * width };
}

/**
 * The x of a moment: `null` when its day is not on the axis, or — unless `clamp` — when its time
 * falls outside the hours shown (a now-line at ten at night has no place on a working day).
 */
export function xOf(axis: TimelineAxis, moment: LocalDateTime, clamp = true): number | null {
  const segment = axis.segments.find((candidate) => candidate.day === dateOf(moment));
  if (!segment) return null;
  const raw = minutesOfTime(timeOf(moment));
  if (!clamp && (raw < segment.startMinute || raw > segment.endMinute)) return null;
  const minute = Math.min(Math.max(raw, segment.startMinute), segment.endMinute);
  return segment.x + (minute - segment.startMinute) * axis.perMinute;
}

/** The moment under an x on the axis, snapped down to `snapMinutes`. */
export function momentAt(axis: TimelineAxis, x: number, snapMinutes = 30): { readonly day: LocalDate; readonly minute: number } | null {
  const segment = axis.segments.find((candidate) => x >= candidate.x && x < candidate.x + candidate.width);
  if (!segment) return null;
  const raw = segment.startMinute + (x - segment.x) / axis.perMinute;
  const minute = Math.floor(raw / snapMinutes) * snapMinutes;
  return { day: segment.day, minute: Math.min(minute, segment.endMinute - snapMinutes) };
}

/** A timed item's bar on the axis; `null` when none of it is on screen (an evening in a week span). */
export function barOf(axis: TimelineAxis, start: LocalDateTime, end: LocalDateTime): { readonly x: number; readonly width: number } | null {
  // A bar stays within its own day: a booking past midnight is cut at the day's end.
  const segment = axis.segments.find((candidate) => candidate.day === dateOf(start));
  if (!segment) return null;
  const from = Math.max(minutesOfTime(timeOf(start)), segment.startMinute);
  const to = Math.min(dateOf(end) === segment.day ? minutesOfTime(timeOf(end)) : 24 * 60, segment.endMinute);
  if (to <= from) return null;
  return { x: segment.x + (from - segment.startMinute) * axis.perMinute, width: (to - from) * axis.perMinute };
}

export interface Laned<T> {
  readonly item: T;
  readonly x: number;
  readonly width: number;
  readonly lane: number;
}

/**
 * Stacks bars in one row: each takes the first lane whose last bar has ended, so bookings that
 * overlap sit above each other and the row grows by a lane — never on top of each other.
 */
export function stackLanes<T>(bars: readonly { readonly item: T; readonly x: number; readonly width: number }[]): {
  readonly bars: readonly Laned<T>[];
  readonly lanes: number;
} {
  const laneEnds: number[] = [];
  const placed = [...bars]
    .sort((a, b) => a.x - b.x || b.width - a.width)
    .map((bar) => {
      let lane = laneEnds.findIndex((laneEnd) => laneEnd <= bar.x + 1e-9);
      if (lane === -1) lane = laneEnds.length;
      laneEnds[lane] = bar.x + bar.width;
      return { ...bar, lane };
    });
  return { bars: placed, lanes: Math.max(1, laneEnds.length) };
}

/** Where one timed item sits in a day column: minutes from midnight, and its lane. */
export interface DayLayoutItem<T> {
  readonly item: T;
  readonly top: number;
  readonly bottom: number;
  /** 0-based lane among the items it overlaps, and how many lanes that group needs. */
  readonly lane: number;
  readonly lanes: number;
}

/**
 * Lays timed items out in one day column the way calendars do: items that overlap — directly or
 * through a chain — form a group; each takes the first free lane in its group, and every item in
 * the group is as wide as 1 / (the group's lane count). `minLength` keeps a 5-minute item from
 * collapsing to a line (it still counts for overlaps at its drawn size).
 */
export function layoutDay<T>(
  items: readonly T[],
  span: (item: T) => { readonly start: number; readonly end: number },
  minLength = 0,
): readonly DayLayoutItem<T>[] {
  const sorted = items
    .map((item) => {
      const { start, end } = span(item);
      return { item, top: start, bottom: Math.max(end, start + minLength) };
    })
    .sort((a, b) => a.top - b.top || b.bottom - a.bottom);

  const result: DayLayoutItem<T>[] = [];
  let group: { item: T; top: number; bottom: number; lane: number }[] = [];
  let groupEnd = -1;
  const flush = (): void => {
    const lanes = Math.max(1, ...group.map((entry) => entry.lane + 1));
    for (const entry of group) result.push({ ...entry, lanes });
    group = [];
  };
  for (const entry of sorted) {
    if (group.length > 0 && entry.top >= groupEnd) flush();
    const laneEnds: number[] = [];
    for (const placed of group) laneEnds[placed.lane] = Math.max(laneEnds[placed.lane] ?? -1, placed.bottom);
    let lane = laneEnds.findIndex((end) => end <= entry.top);
    if (lane === -1) lane = laneEnds.length;
    group.push({ ...entry, lane });
    groupEnd = Math.max(groupEnd, entry.bottom);
  }
  if (group.length > 0) flush();
  return result;
}
