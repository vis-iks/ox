import { describe, expect, it } from 'vitest';
import {
  DAY,
  HOUR,
  MINUTE,
  SECOND,
  clockStep,
  clockTicks,
  extentWindow,
  formatDuration,
  offsetTicks,
  revealTime,
  timeToX,
  xToTime,
  zoomWindow,
} from './time-scale';

const w = { from: 1000, to: 2000 };

describe('time scale', () => {
  it('maps time to x and back', () => {
    expect(timeToX(1500, w, 200)).toBe(100);
    expect(xToTime(50, w, 200)).toBe(1250);
  });

  it('zooms about an anchor within limits and pans to reveal a time', () => {
    const zoomed = zoomWindow(w, 2, 1500, { minSpan: 100, maxSpan: 10_000 });
    expect(zoomed).toEqual({ from: 1250, to: 1750 });
    expect(zoomWindow(w, 100, 1000, { minSpan: 100, maxSpan: 10_000 })).toEqual({ from: 1000, to: 1100 });
    expect(revealTime(w, 1500)).toBe(w);
    expect(revealTime(w, 2500, 0)).toEqual({ from: 1500, to: 2500 });
  });

  it('pads an extent around times', () => {
    expect(extentWindow([0, 1000], 0.1, 1)).toEqual({ from: -100, to: 1100 });
  });

  it('picks round clock steps and aligned ticks', () => {
    expect(clockStep(10 * MINUTE, 10)).toBe(MINUTE);
    expect(clockStep(3 * SECOND, 6)).toBe(500);
    const midnight = new Date(2026, 0, 5).getTime();
    const { step, ticks } = clockTicks({ from: midnight + 1, to: midnight + DAY }, 4);
    expect(step).toBe(6 * HOUR);
    expect(ticks).toEqual([6, 12, 18, 24].map((h) => midnight + h * HOUR));
    expect(offsetTicks(1000, 4).ticks).toEqual([0, 500, 1000]);
  });

  it('formats durations', () => {
    expect(formatDuration(850)).toBe('850 ms');
    expect(formatDuration(4200)).toBe('4.2 s');
    expect(formatDuration(3 * MINUTE + 5 * SECOND)).toBe('3m 05s');
    expect(formatDuration(2 * HOUR + 10 * MINUTE)).toBe('2h 10m');
  });
});
