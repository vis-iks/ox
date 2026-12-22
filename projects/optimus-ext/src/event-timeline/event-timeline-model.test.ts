import { describe, expect, it } from 'vitest';
import { HOUR, SECOND } from 'optimus-ext/time-scale';
import { adjacentEvent, scrubStep, stackRows } from './event-timeline-model';

const events = [
  { id: 'a', laneId: 'x', start: 0, end: 100 },
  { id: 'b', laneId: 'x', start: 50, end: 150 },
  { id: 'c', laneId: 'x', start: 120 },
  { id: 'd', laneId: 'y', start: 10 },
];

describe('event model', () => {
  it('stacks overlapping events into rows per lane', () => {
    const { rows, counts } = stackRows(events);
    expect([rows.get('a'), rows.get('b'), rows.get('c'), rows.get('d')]).toEqual([0, 1, 0, 0]);
    expect(counts.get('x')).toBe(2);
    expect(counts.get('y')).toBe(1);
  });

  it('finds the next and previous event', () => {
    expect(adjacentEvent(events, 50, 1)?.id).toBe('c');
    expect(adjacentEvent(events, 50, -1)?.id).toBe('d');
    expect(adjacentEvent(events, 200, 1)).toBeNull();
  });

  it('steps the scrubber by a round step near a hundredth of the window', () => {
    expect(scrubStep({ from: 0, to: HOUR })).toBe(1 * 60 * SECOND);
  });
});
