import { layoutDay, minutesOnDay, moved, overlapsDay, resized, snap, timeOfMinutes, inAllDayRow } from 'optimus-ext/scheduler';
import type { EventChange, LocalDate, SchedulerEvent } from 'optimus-ext/scheduler';

/** How long a short event counts as when laying out a column, in minutes. */
export const MIN_EVENT_MINUTES = 20;
/** Where the grid opens: half past seven, so the working day is in view. */
export const OPEN_AT_MINUTES = 7.5 * 60;
/** When the view shows today and it is later than the opening time, the grid opens this long before now. */
export const BEFORE_NOW_MINUTES = 90;
/** Below this many pixels an hour, the half-hour lines would crowd the grid: hour lines only. */
export const DENSE_HOUR_PX = 32;
/** A press that moves less than this many pixels is a click, not a drag. */
export const DRAG_THRESHOLD_PX = 4;
/** An event shorter than this many pixels is drawn on one line. */
export const COMPACT_PX = 36;
/** An event at least this many pixels tall also shows its place. */
export const TALL_PX = 60;
/** An event shorter than this many pixels shows its title only. */
export const TINY_PX = 22;
/** The least height a block is drawn at, in pixels. */
export const MIN_BLOCK_PX = 14;

/** One column of the grid: a day, or, in the resources view, a resource on the one day shown. */
export interface GridColumn {
  readonly key: string;
  readonly day: LocalDate;
  /** The resource the column is, or `null` for a day. */
  readonly resourceId: string | null;
}

/** The columns: one per day, or one per resource on the first day. */
export function gridColumns(days: readonly LocalDate[], resourceIds: readonly string[] | null): readonly GridColumn[] {
  if (resourceIds) {
    const day = days[0];
    return day ? resourceIds.map((id) => ({ key: id, day, resourceId: id })) : [];
  }
  return days.map((day) => ({ key: day, day, resourceId: null }));
}

/** An event placed in a column: where it starts and how long it is, in hours, and its lane among the events it overlaps. */
export interface PlacedBlock {
  readonly event: SchedulerEvent;
  /** Hours from midnight. */
  readonly start: number;
  /** Length in hours, at least the minimum length. */
  readonly length: number;
  /** 0-based lane, and how many lanes the group needs. */
  readonly lane: number;
  readonly lanes: number;
  /** Too short for the time beside the title: one line. */
  readonly compact: boolean;
  /** Tall enough for the place. */
  readonly tall: boolean;
  /** Too short for the time: the title alone. */
  readonly tiny: boolean;
  /** A backdrop (`SchedulerEvent.background`): full width, behind the rest. */
  readonly background: boolean;
  /** A backdrop's label moved down past the events drawn over its top, in pixels. */
  readonly inset: number | null;
}

/**
 * The timed events of one column laid out the way calendars do: overlapping ones share the column
 * side by side, backdrops are laid out among themselves and sit behind the rest. `resourceId`
 * keeps only what is booked on that resource.
 */
export function placeColumn(events: readonly SchedulerEvent[], day: LocalDate, resourceId: string | null, hourPx: number, minMinutes = MIN_EVENT_MINUTES): readonly PlacedBlock[] {
  const timed = events.filter((event) => !inAllDayRow(event) && overlapsDay(event.start, event.end, day) && (resourceId === null || event.roomId === resourceId));
  const span = (event: SchedulerEvent) => ({ start: minutesOnDay(event.start, day), end: minutesOnDay(event.end, day) });
  const backdrops = layoutDay(timed.filter((event) => event.background), span, minMinutes);
  const ahead = layoutDay(timed.filter((event) => !event.background), span, minMinutes);
  // Where each block ends as drawn, in px: a short one still takes the minimum height.
  const drawnBottom = ({ top, bottom }: { top: number; bottom: number }): number => (top / 60) * hourPx + Math.max(MIN_BLOCK_PX, ((bottom - top) / 60) * hourPx - 2);
  const insetOf = (top: number): number | null => {
    const topPx = (top / 60) * hourPx;
    const covered = Math.max(0, ...ahead.filter((other) => other.top <= top + 1 && drawnBottom(other) > topPx).map((other) => drawnBottom(other) - topPx));
    return covered > 0 ? Math.ceil(covered) : null;
  };
  return [...backdrops, ...ahead].map(({ item, top, bottom, lane, lanes }): PlacedBlock => {
    const heightPx = ((bottom - top) / 60) * hourPx;
    return {
      event: item,
      start: top / 60,
      length: (bottom - top) / 60,
      lane,
      lanes,
      compact: heightPx < COMPACT_PX,
      tall: heightPx >= TALL_PX,
      tiny: heightPx < TINY_PX,
      background: item.background === true,
      inset: item.background ? insetOf(top) : null,
    };
  });
}

/** The half hour under a pointer `offsetPx` below a column's top, as `HH:MM`. */
export function slotTime(offsetPx: number, hourPx: number): string {
  const halfHours = Math.max(0, Math.min(47, Math.floor((offsetPx / hourPx) * 2)));
  return timeOfMinutes(halfHours * 30);
}

/** The minute the grid opens at: the opening time, or an hour and a half before now when today is shown and it is later. */
export function openingMinute(days: readonly LocalDate[], today: LocalDate, now: number): number {
  const beforeNow = now - BEFORE_NOW_MINUTES;
  return days.includes(today) && beforeNow > OPEN_AT_MINUTES ? beforeNow : OPEN_AT_MINUTES;
}

/** What a drag does: move the event, or pull its end. */
export type GridDragMode = 'move' | 'resize';

/**
 * The change a drag makes: `deltaY` pixels is snapped to quarter hours; a move also goes `columns`
 * columns across, to another day, or (in the resources view, `resourceId`) to another resource.
 */
export function dragChange(event: SchedulerEvent, mode: GridDragMode, deltaY: number, hourPx: number, columns: number, resourceId: string | null | undefined): EventChange {
  const minutes = snap((deltaY / hourPx) * 60);
  if (mode === 'resize') return { id: event.id, ...resized(event, minutes), roomId: event.roomId };
  return { id: event.id, ...moved(event, minutes, resourceId === undefined ? columns : 0), roomId: resourceId === undefined ? event.roomId : (resourceId ?? event.roomId) };
}

/**
 * The change an Alt + arrow key makes to a focused event: up and down a quarter hour, left and
 * right a day (or, in the resources view, a resource: `neighbour` is the resource's id one step
 * that way); with Shift, up and down pull the end. `null` for any other key.
 */
export function keyChange(event: SchedulerEvent, key: string, shift: boolean, neighbour: (step: -1 | 1) => string | null | undefined): EventChange | null {
  const vertical = key === 'ArrowUp' ? -1 : key === 'ArrowDown' ? 1 : 0;
  const horizontal = key === 'ArrowLeft' ? -1 : key === 'ArrowRight' ? 1 : 0;
  if (!vertical && !horizontal) return null;
  const minutes = vertical * 15;
  if (shift) return vertical ? { id: event.id, ...resized(event, minutes), roomId: event.roomId } : null;
  const resourceId = horizontal ? neighbour(horizontal as -1 | 1) : undefined;
  if (horizontal && resourceId === undefined) return { id: event.id, ...moved(event, 0, horizontal), roomId: event.roomId };
  return { id: event.id, ...moved(event, minutes, 0), roomId: horizontal ? (resourceId ?? event.roomId) : event.roomId };
}

/** Whether a change leaves the event where it was. */
export function isSameChange(event: SchedulerEvent, change: EventChange): boolean {
  return change.start === event.start && change.end === event.end && (change.roomId ?? null) === (event.roomId ?? null);
}
