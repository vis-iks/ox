import { describe, expect, it } from 'vitest';
import { DEFAULT_ZOOM, anchoredScroll, clampZoom, gridHourRem, parseStoredZoom, timelineHourRem, wheelZoom, zoomKindOf } from './scheduler-zoom';

describe('scheduler zoom', () => {
  it('keeps levels inside the table and picks the zoom of a view', () => {
    expect(clampZoom(-3)).toBe(0);
    expect(clampZoom(9)).toBe(4);
    expect(gridHourRem(2)).toBe(3);
    expect(timelineHourRem(2, 'week')).toBe(3);
    expect(zoomKindOf('month')).toBeNull();
    expect(zoomKindOf('timeline')).toBe('timeline');
    expect(zoomKindOf('week')).toBe('grid');
  });

  it('keeps the moment under the anchor where it was', () => {
    expect(anchoredScroll(100, 50, 48, 96)).toBeCloseTo(((100 + 50) / 48) * 96 - 50);
    expect(anchoredScroll(0, 0, 0, 96)).toBe(0);
  });

  it('reads what a browser stored, and falls back to the default', () => {
    expect(parseStoredZoom('{"grid":4,"timeline":0}')).toEqual({ grid: 4, timeline: 0 });
    expect(parseStoredZoom('nonsense')).toEqual({ grid: DEFAULT_ZOOM, timeline: DEFAULT_ZOOM });
  });

  it('sums small wheel deltas into one step', () => {
    let state = wheelZoom(0, -20);
    expect(state).toEqual({ sum: -20, step: 0 });
    state = wheelZoom(state.sum, -50);
    expect(state).toEqual({ sum: 0, step: 1 });
    expect(wheelZoom(0, 120).step).toBe(-1);
  });
});
