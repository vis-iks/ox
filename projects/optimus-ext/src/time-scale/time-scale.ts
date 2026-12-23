/**
 * The model of the timelines (`ox-event-timeline`, `ox-span-waterfall`), as pure functions over epoch
 * milliseconds: map a time to an x position and back, zoom and pan a visible window, and pick readable
 * clock ticks (seconds to days). Days begin at midnight in the browser's local time.
 */

/** Milliseconds in a second. */
export const SECOND = 1000;
/** Milliseconds in a minute. */
export const MINUTE = 60 * SECOND;
/** Milliseconds in an hour. */
export const HOUR = 60 * MINUTE;
/** Milliseconds in a day (a calendar day can be 23 or 25 hours across a DST change). */
export const DAY = 24 * HOUR;
/** Milliseconds in seven days. */
export const WEEK = 7 * DAY;

/** A visible stretch of time, `from` < `to`, epoch ms. */
export interface TimeWindow {
  readonly from: number;
  readonly to: number;
}

/** How far a window may zoom. */
export interface WindowLimits {
  /** The shortest span the window may zoom in to. */
  readonly minSpan: number;
  /** The longest span the window may zoom out to. */
  readonly maxSpan: number;
}

/** The length of `window` in milliseconds. */
export function span(window: TimeWindow): number {
  return window.to - window.from;
}

/** The x (px) of time `t` on a track `width` px wide showing `window`. */
export function timeToX(t: number, window: TimeWindow, width: number): number {
  return ((t - window.from) / span(window)) * width;
}

/** The time at x (px) on a track `width` px wide showing `window`. */
export function xToTime(x: number, window: TimeWindow, width: number): number {
  return window.from + (x / Math.max(1, width)) * span(window);
}

/** `t` as a fraction of the window (0 at `from`, 1 at `to`), for percentage positions. */
export function fraction(t: number, window: TimeWindow): number {
  return (t - window.from) / span(window);
}

/** `t` held inside `window`. */
export function clampTime(t: number, window: TimeWindow): number {
  return Math.min(window.to, Math.max(window.from, t));
}

/** Zoom by `factor` (> 1 zooms in) keeping `anchor` at the same place, within `limits`. */
export function zoomWindow(window: TimeWindow, factor: number, anchor: number, limits: WindowLimits): TimeWindow {
  const next = Math.min(limits.maxSpan, Math.max(limits.minSpan, span(window) / factor));
  const ratio = (anchor - window.from) / span(window);
  const from = anchor - next * ratio;
  return { from, to: from + next };
}

/** `window` moved by `delta` milliseconds. */
export function panWindow(window: TimeWindow, delta: number): TimeWindow {
  return { from: window.from + delta, to: window.to + delta };
}

/** Pan the least needed so `t` is inside the window with `margin` (a fraction) to spare. */
export function revealTime(window: TimeWindow, t: number, margin = 0.05): TimeWindow {
  const pad = span(window) * margin;
  if (t < window.from + pad) return panWindow(window, t - (window.from + pad));
  if (t > window.to - pad) return panWindow(window, t - (window.to - pad));
  return window;
}

/** The window around all of `times`, padded by `padding` (a fraction of the span) each side. */
export function extentWindow(times: readonly number[], padding = 0.04, minSpan = MINUTE): TimeWindow {
  if (times.length === 0) return { from: 0, to: minSpan };
  const min = Math.min(...times);
  const max = Math.max(...times);
  const s = Math.max(minSpan, max - min);
  const centre = (min + max) / 2;
  const padded = s * (1 + 2 * padding);
  return { from: centre - padded / 2, to: centre + padded / 2 };
}

// --- Clock ticks ------------------------------------------------------------------------------

const CLOCK_STEPS = [
  1, 2, 5, 10, 20, 50, 100, 200, 500,
  SECOND, 2 * SECOND, 5 * SECOND, 10 * SECOND, 15 * SECOND, 30 * SECOND,
  MINUTE, 2 * MINUTE, 5 * MINUTE, 10 * MINUTE, 15 * MINUTE, 30 * MINUTE,
  HOUR, 2 * HOUR, 3 * HOUR, 6 * HOUR, 12 * HOUR, DAY, 2 * DAY, WEEK,
];

/** The smallest clock step that gives at most `maxTicks` ticks over `windowSpan`. */
export function clockStep(windowSpan: number, maxTicks: number): number {
  const wanted = windowSpan / Math.max(1, maxTicks);
  return CLOCK_STEPS.find((step) => step >= wanted) ?? CLOCK_STEPS[CLOCK_STEPS.length - 1];
}

/**
 * Tick times inside `window` at a round clock step, aligned to local midnight for hour steps and
 * up (so 6-hour ticks fall on 00, 06, 12, 18) and to the epoch below that.
 */
export function clockTicks(window: TimeWindow, maxTicks: number): { readonly step: number; readonly ticks: readonly number[] } {
  const step = clockStep(span(window), maxTicks);
  let first: number;
  if (step >= HOUR) {
    const midnight = new Date(window.from);
    midnight.setHours(0, 0, 0, 0);
    first = midnight.getTime() + Math.ceil((window.from - midnight.getTime()) / step) * step;
  } else {
    first = Math.ceil(window.from / step) * step;
  }
  const ticks: number[] = [];
  for (let t = first; t <= window.to && ticks.length < 1000; t += step) ticks.push(t);
  return { step, ticks };
}

/** Ticks relative to an origin (`0 ms`, `250 ms`, …) for a trace whose times are offsets. */
export function offsetTicks(total: number, maxTicks: number): { readonly step: number; readonly ticks: readonly number[] } {
  const step = clockStep(total, maxTicks);
  const ticks: number[] = [];
  for (let t = 0; t <= total && ticks.length < 1000; t += step) ticks.push(t);
  return { step, ticks };
}

/** A duration in the largest sensible unit: `850 ms`, `4.2 s`, `3m 05s`, `2h 10m`, `3d 4h`. */
export function formatDuration(ms: number): string {
  const abs = Math.abs(ms);
  if (abs < SECOND) return `${Math.round(ms)} ms`;
  if (abs < MINUTE) return `${(ms / SECOND).toFixed(abs < 10 * SECOND ? 1 : 0)} s`;
  if (abs < HOUR) {
    const m = Math.floor(abs / MINUTE);
    return `${m}m ${String(Math.round((abs % MINUTE) / SECOND)).padStart(2, '0')}s`;
  }
  if (abs < DAY) return `${Math.floor(abs / HOUR)}h ${String(Math.round((abs % HOUR) / MINUTE)).padStart(2, '0')}m`;
  return `${Math.floor(abs / DAY)}d ${Math.round((abs % DAY) / HOUR)}h`;
}
