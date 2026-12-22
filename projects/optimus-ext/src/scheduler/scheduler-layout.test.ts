import { describe, expect, it } from 'vitest';
import { barOf, layoutDay, momentAt, stackLanes, timelineAxis, xOf } from './scheduler-layout';

describe('layoutDay', () => {
  const span = (item: { start: number; end: number }) => item;

  it('puts overlapping items side by side and lets a later one reuse a free lane', () => {
    const placed = layoutDay([{ start: 540, end: 660 }, { start: 600, end: 720 }, { start: 700, end: 760 }], span);
    expect(placed.map((p) => [p.lane, p.lanes])).toEqual([[0, 2], [1, 2], [0, 2]]);
  });

  it('keeps separate groups at full width and counts a short item at its minimum length', () => {
    expect(layoutDay([{ start: 540, end: 600 }, { start: 660, end: 720 }], span).map((p) => p.lanes)).toEqual([1, 1]);
    // A five-minute item counts as twenty, so it shares the column with a neighbour that starts within them.
    expect(layoutDay([{ start: 540, end: 545 }, { start: 550, end: 600 }], span, 20).map((p) => p.lanes)).toEqual([2, 2]);
    expect(layoutDay([{ start: 540, end: 545 }, { start: 550, end: 600 }], span, 0).map((p) => p.lanes)).toEqual([1, 1]);
  });
});

describe('the timeline axis', () => {
  const range = { from: '2026-10-12', to: '2026-10-14' };

  it('shows whole days in a day span and working hours in a week span', () => {
    expect(timelineAxis('day', range).width).toBe(48);
    expect(timelineAxis('week', range).width).toBe(26);
  });

  it('places a moment, clipping to the shown hours unless asked not to', () => {
    const week = timelineAxis('week', range);
    expect(xOf(week, '2026-10-13T08:00')).toBe(13 + 1);
    expect(xOf(week, '2026-10-13T22:00', false)).toBeNull();
    expect(xOf(week, '2026-10-13T22:00')).toBe(26);
    expect(xOf(week, '2026-10-20T08:00')).toBeNull();
  });

  it('finds the moment under an x and the bar of a booking', () => {
    const day = timelineAxis('day', range);
    expect(momentAt(day, 9.7)).toEqual({ day: '2026-10-12', minute: 570 });
    expect(barOf(day, '2026-10-12T09:00', '2026-10-12T10:30')).toEqual({ x: 9, width: 1.5 });
    expect(barOf(timelineAxis('week', range), '2026-10-12T21:00', '2026-10-12T22:00')).toBeNull();
  });

  it('stacks overlapping bars in lanes', () => {
    const { bars, lanes } = stackLanes([{ item: 'a', x: 0, width: 2 }, { item: 'b', x: 1, width: 2 }, { item: 'c', x: 2, width: 1 }]);
    expect(lanes).toBe(2);
    expect(bars.map((bar) => [bar.item, bar.lane])).toEqual([['a', 0], ['b', 1], ['c', 0]]);
  });
});
