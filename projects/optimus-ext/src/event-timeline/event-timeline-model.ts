import { type TimeWindow, clockStep, span } from 'optimus-ext/time-scale';

/**
 * Event-timeline logic as pure functions: stack overlapping events of a lane into rows, find
 * the next or previous event from a time, and the keyboard scrub step for a window.
 */

/** What the logic needs of an event: a lane and a place in time. */
export interface EventLike {
  readonly id: string;
  /** The `id` of the lane the event is drawn in. */
  readonly laneId: string;
  /** Epoch ms. */
  readonly start: number;
  /** A span ends; a marker has none. */
  readonly end?: number | null;
}

/**
 * Each event's row inside its lane (0 = top) and each lane's row count: an event goes in the
 * first row whose last event ended before it starts. `gap` keeps markers from touching (ms).
 */
export function stackRows(events: readonly EventLike[], gap = 0): { rows: Map<string, number>; counts: Map<string, number> } {
  const rows = new Map<string, number>();
  const ends = new Map<string, number[]>();
  const sorted = [...events].sort((a, b) => a.start - b.start || a.id.localeCompare(b.id));
  for (const event of sorted) {
    const laneEnds = ends.get(event.laneId) ?? [];
    const end = Math.max(event.end ?? event.start, event.start) + gap;
    let row = laneEnds.findIndex((last) => last < event.start);
    if (row === -1) {
      row = laneEnds.length;
      laneEnds.push(end);
    } else laneEnds[row] = end;
    ends.set(event.laneId, laneEnds);
    rows.set(event.id, row);
  }
  const counts = new Map([...ends].map(([lane, list]) => [lane, list.length]));
  return { rows, counts };
}

/** The first event starting after `t` (`direction` 1) or before it (-1), or `null`. */
export function adjacentEvent<T extends EventLike>(events: readonly T[], t: number, direction: 1 | -1): T | null {
  let best: T | null = null;
  for (const event of events) {
    if (direction === 1 ? event.start > t + 0.5 : event.start < t - 0.5) {
      if (!best || (direction === 1 ? event.start < best.start : event.start > best.start)) best = event;
    }
  }
  return best;
}

/** One arrow-key step of the scrubber: a round clock step near a hundredth of the window. */
export function scrubStep(window: TimeWindow): number {
  return clockStep(span(window), 100);
}
