import { barOf, dateOf, fromMinutes, snap, stackLanes, toMinutes, xOf } from 'optimus-ext/scheduler';
import type { EventChange, LocalDateTime, SchedulerEvent, SchedulerLink, SchedulerResource, TimelineAxis } from 'optimus-ext/scheduler';

/** One lane's height, in pixels. */
export const LANE_PX = 30;
/** The padding above and below a row's lanes, in pixels. */
export const ROW_PAD_PX = 4;
/** Where a day span opens: seven in the morning. */
export const OPEN_AT_MINUTES = 7 * 60;
/** The room column's width in rem when it cannot be measured. */
export const RESOURCE_COLUMN_REM = 11;
/** A bar at least this many pixels wide has an icon before its title. */
export const ICON_BAR_PX = 44;
/** A bar at least this many pixels wide also shows its time. */
export const TIME_BAR_PX = 150;
/** A press that moves less than this many pixels is a click, not a pull. */
export const PULL_THRESHOLD_PX = 4;

/** One booking drawn in a row. */
export interface TimelineBar {
  readonly event: SchedulerEvent;
  /** Hours from the axis start. */
  readonly x: number;
  /** Width in hours. */
  readonly width: number;
  /** Pixels from the row's top. */
  readonly top: number;
  /** Wide enough for an icon before the title. */
  readonly withIcon: boolean;
  /** Wide enough for the time too: the title always comes first. */
  readonly withTime: boolean;
  /** A bar that can be pulled. */
  readonly editable: boolean;
  /** Which edges can be pulled. */
  readonly grips: 'start' | 'end' | 'both' | null;
}

/** The piece of a link that crosses one row: the line runs from the row's middle, or through it. */
export interface TimelineLinkPiece {
  readonly id: string;
  /** Hours from the axis start. */
  readonly x: number;
  readonly fromMiddle: boolean;
  readonly toMiddle: boolean;
  readonly warn: boolean;
}

/** One resource's row: its bars and the pieces of the links that cross it. */
export interface TimelineRow {
  readonly resource: SchedulerResource;
  /** Pixels. */
  readonly height: number;
  readonly bars: readonly TimelineBar[];
  readonly links: readonly TimelineLinkPiece[];
}

/** What `timelineRows` needs besides the events. */
export interface TimelineRowsOptions {
  readonly axis: TimelineAxis;
  readonly resources: readonly SchedulerResource[];
  readonly links?: readonly SchedulerLink[];
  readonly hourPx: number;
  /** Bars can be pulled (a day span only). */
  readonly movable: boolean;
}

/**
 * The rows of a timeline: each resource's bookings at their time, stacked into lanes where they
 * overlap so the row grows instead of hiding one under another, with the link lines that cross it.
 */
export function timelineRows(events: readonly SchedulerEvent[], options: TimelineRowsOptions): readonly TimelineRow[] {
  const { axis, resources, hourPx, movable } = options;
  const rowIndex = new Map(resources.map((resource, i) => [resource.id, i]));
  return resources.map((resource, rowAt) => {
    const placed = events
      .filter((event) => !event.allDay && event.roomId === resource.id)
      .map((event) => {
        const bar = barOf(axis, event.start, event.end);
        return bar ? { item: event, ...bar } : null;
      })
      .filter((bar): bar is NonNullable<typeof bar> => bar !== null);
    const { bars, lanes } = stackLanes(placed);
    return {
      resource,
      height: lanes * LANE_PX + 2 * ROW_PAD_PX,
      bars: bars.map(
        (bar): TimelineBar => ({
          event: bar.item,
          x: bar.x,
          width: bar.width,
          top: ROW_PAD_PX + bar.lane * LANE_PX,
          withIcon: bar.width * hourPx >= ICON_BAR_PX,
          withTime: bar.width * hourPx >= TIME_BAR_PX,
          editable: movable && !bar.item.readOnly,
          grips: movable && !bar.item.readOnly ? (bar.item.resizable ?? null) : null,
        }),
      ),
      links: (options.links ?? []).flatMap((link): TimelineLinkPiece[] => {
        const from = rowIndex.get(link.fromId);
        const to = rowIndex.get(link.toId);
        const x = xOf(axis, link.at, false);
        if (from === undefined || to === undefined || from === to || x === null) return [];
        const [first, last] = from < to ? [from, to] : [to, from];
        if (rowAt < first || rowAt > last) return [];
        return [{ id: link.id, x, fromMiddle: rowAt === first, toMiddle: rowAt === last, warn: !!link.warn }];
      }),
    };
  });
}

/** What a pull does: move the bar, or pull its start or its end. */
export type PullKind = 'move' | 'start' | 'end';

/** A bar's new place. */
export interface Pulled {
  readonly start: LocalDateTime;
  readonly end: LocalDateTime;
}

/**
 * The new place of `event` after a pull of `deltaMinutes`: a move keeps its length and stays within
 * its day, a pulled edge never passes the other one (one `step` apart at least).
 */
export function pullChange(event: Pick<SchedulerEvent, 'start' | 'end'>, kind: PullKind, deltaMinutes: number, step: number): Pulled {
  const dayStart = toMinutes(`${dateOf(event.start)}T00:00`);
  const dayEnd = dayStart + 24 * 60;
  const start = toMinutes(event.start);
  const end = Math.min(toMinutes(event.end), dayEnd);
  if (kind === 'move') {
    const shift = Math.min(Math.max(deltaMinutes, dayStart - start), dayEnd - end);
    return { start: fromMinutes(start + shift), end: fromMinutes(end + shift) };
  }
  if (kind === 'start') return { start: fromMinutes(Math.min(Math.max(start + deltaMinutes, dayStart), end - step)), end: event.end };
  return { start: event.start, end: fromMinutes(Math.max(Math.min(end + deltaMinutes, dayEnd), start + step)) };
}

/** `pullChange` for a drag of `dx` pixels, snapped to `step` minutes. */
export function dragPull(event: Pick<SchedulerEvent, 'start' | 'end'>, kind: PullKind, dx: number, hourPx: number, step: number): Pulled {
  return pullChange(event, kind, snap((dx / hourPx) * 60, step), step);
}

/**
 * The change an Alt + arrow key makes to a focused bar: left and right move it one `step`, with
 * Shift they pull its end. `null` for any other key, a bar that may not move that way, or no change.
 */
export function timelineKeyChange(event: SchedulerEvent, key: string, shift: boolean, step: number): Pulled | null {
  if (key !== 'ArrowLeft' && key !== 'ArrowRight') return null;
  const kind: PullKind = shift ? 'end' : 'move';
  if (kind === 'move' && event.movable === false) return null;
  if (kind === 'end' && event.resizable !== 'end' && event.resizable !== 'both') return null;
  const to = pullChange(event, kind, (key === 'ArrowLeft' ? -1 : 1) * step, step);
  return to.start === event.start && to.end === event.end ? null : to;
}

/** The change a pulled bar makes, as the event change a page saves. */
export function pulledChange(event: Pick<SchedulerEvent, 'id' | 'roomId'>, to: Pulled): EventChange {
  return { id: event.id, ...to, roomId: event.roomId };
}
