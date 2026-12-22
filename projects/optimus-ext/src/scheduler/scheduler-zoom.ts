import type { SchedulerView, TimelineSpan } from './scheduler-model';

/**
 * Zoom, pure: five levels of how much room an hour gets — tall in the time grids (Day, Work week,
 * Week, Rooms), wide in the Timeline. The middle level is the default. A timeline week shows its
 * working days at half the width a single day gets, so a week still fits a few screens.
 */
export const ZOOM_LEVELS = 5;
/** The level a view opens at. */
export const DEFAULT_ZOOM = 2;

/** An hour's height in the time grids, per level, in rem. */
export const GRID_HOUR_REM: readonly number[] = [1.5, 2.25, 3, 4.5, 6];
/** An hour's width in the timeline, per level, in rem. */
export const TIMELINE_HOUR_REM: readonly number[] = [3, 4.5, 6, 9, 12];

/** Which zoom a view uses; the month, year and agenda views have none. */
export type ZoomKind = 'grid' | 'timeline';

/** Which zoom `view` uses, `null` for the views that have none. */
export function zoomKindOf(view: SchedulerView): ZoomKind | null {
  if (view === 'timeline') return 'timeline';
  return view === 'month' || view === 'year' || view === 'agenda' ? null : 'grid';
}

/** `level` rounded and kept between the first and the last level. */
export function clampZoom(level: number): number {
  return Math.min(ZOOM_LEVELS - 1, Math.max(0, Math.round(level)));
}

/** An hour's height in the time grids, in rem, at `level`. */
export function gridHourRem(level: number): number {
  return GRID_HOUR_REM[clampZoom(level)];
}

/** An hour's width in the timeline, in rem, at `level` (half for a week span). */
export function timelineHourRem(level: number, span: TimelineSpan): number {
  const rem = TIMELINE_HOUR_REM[clampZoom(level)];
  return span === 'week' ? rem / 2 : rem;
}

/**
 * The scroll position that keeps the same moment under the anchor (the pointer, or the middle of
 * the pane) when an hour goes from `oldHourPx` to `newHourPx`. `lead` is what sits before the time
 * axis inside the scroller (the timeline's room column).
 */
export function anchoredScroll(scroll: number, anchor: number, oldHourPx: number, newHourPx: number, lead = 0): number {
  if (oldHourPx <= 0) return scroll;
  const hours = (scroll + anchor - lead) / oldHourPx;
  return Math.max(0, hours * newHourPx + lead - anchor);
}

/** The levels as remembered in this browser: `{ grid, timeline }`; anything unreadable is the default. */
export function parseStoredZoom(raw: string | null): { readonly grid: number; readonly timeline: number } {
  try {
    const parsed = JSON.parse(raw ?? '{}') as { grid?: unknown; timeline?: unknown };
    const level = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) ? clampZoom(value) : DEFAULT_ZOOM);
    return { grid: level(parsed.grid), timeline: level(parsed.timeline) };
  } catch {
    return { grid: DEFAULT_ZOOM, timeline: DEFAULT_ZOOM };
  }
}

/** The root font size in pixels, for turning the zoom's rem into the pixels a pointer is measured in. */
export function rootFontPx(): number {
  const size = typeof getComputedStyle === 'function' && typeof document !== 'undefined' ? parseFloat(getComputedStyle(document.documentElement).fontSize) : NaN;
  return Number.isFinite(size) && size > 0 ? size : 16;
}

/** A wheel notch is about 100; a trackpad sends many small deltas, so they are summed until they reach this. */
export const WHEEL_STEP = 60;

/**
 * Sums wheel deltas: `step` is `1` (zoom in) or `-1` (zoom out) once the sum reaches a notch, and
 * the sum starts again from zero; `0` until then.
 */
export function wheelZoom(sum: number, deltaY: number): { readonly sum: number; readonly step: 1 | -1 | 0 } {
  const next = sum + deltaY;
  if (Math.abs(next) < WHEEL_STEP) return { sum: next, step: 0 };
  return { sum: 0, step: next < 0 ? 1 : -1 };
}
