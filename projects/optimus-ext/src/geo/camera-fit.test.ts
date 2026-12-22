import { describe, expect, it } from 'vitest';
import { fitCamera, insetFor, visibleBounds } from './camera-fit';

const NONE = { top: 0, right: 0, bottom: 0, left: 0 };

describe('camera fit', () => {
  it('keeps centre and zoom for a camera without bounds', () => {
    const frame = fitCamera({ center: [4.5, 52], zoom: 11 }, { width: 800, height: 600 }, NONE);
    expect(frame.center).toEqual([4.5, 52]);
    expect(frame.zoom).toBe(11);
  });

  it('round-trips the bounds a map captured', () => {
    const size = { width: 1000, height: 600 };
    const bounds = visibleBounds([4.5, 52], 10, size);
    const frame = fitCamera({ center: [4.5, 52], zoom: 10, bounds }, size, NONE);
    expect(frame.zoom).toBeCloseTo(10, 5);
    expect(frame.center[0]).toBeCloseTo(4.5, 5);
    expect(frame.center[1]).toBeCloseTo(52, 5);
  });

  it('zooms out for a smaller map so both far-apart points stay in view', () => {
    const bounds = [[4.3, 52.0], [4.5, 52.2]];
    const wide = fitCamera({ center: [4.4, 52.1], zoom: 12, bounds }, { width: 1400, height: 800 }, NONE);
    const small = fitCamera({ center: [4.4, 52.1], zoom: 12, bounds }, { width: 600, height: 400 }, NONE);
    expect(small.zoom).toBeLessThan(wide.zoom);
    const seen = visibleBounds(small.center, small.zoom, { width: 600, height: 400 });
    expect(seen[0][0]).toBeLessThanOrEqual(4.3 + 1e-9);
    expect(seen[1][0]).toBeGreaterThanOrEqual(4.5 - 1e-9);
    expect(seen[0][1]).toBeLessThanOrEqual(52.0 + 1e-9);
    expect(seen[1][1]).toBeGreaterThanOrEqual(52.2 - 1e-9);
  });

  it('fits into what the inset leaves free', () => {
    const bounds = [[4.3, 52.0], [4.5, 52.2]];
    const size = { width: 1000, height: 800 };
    const open = fitCamera({ center: [4.4, 52.1], zoom: 12, bounds }, size, NONE);
    const covered = fitCamera({ center: [4.4, 52.1], zoom: 12, bounds }, size, { ...NONE, top: 300 });
    expect(covered.zoom).toBeLessThan(open.zoom);
  });

  it('round-trips through the free part when a card covers the map', () => {
    const size = { width: 1000, height: 700 };
    const inset = { top: 200, right: 30, bottom: 30, left: 90 };
    const bounds = visibleBounds([4.5, 52], 9.5, size, inset);
    const frame = fitCamera({ center: [4.5, 52], zoom: 9.5, bounds }, size, inset);
    expect(frame.zoom).toBeCloseTo(9.5, 5);
    // The frame's centre is the bounds' middle; frameCamera's inset offset then moves it into the free part.
    expect(frame.center[0]).toBeCloseTo((bounds[0][0] + bounds[1][0]) / 2, 5);
  });

  it('measures the inset from the covers, plus a margin, and never takes the whole map', () => {
    const size = { width: 1000, height: 800 };
    expect(insetFor(size, [{ edge: 'top', size: 100 }], 24)).toEqual({ top: 124, bottom: 24, left: 24, right: 24 });
    const huge = insetFor(size, [{ edge: 'top', size: 900 }], 24);
    expect(huge.top + huge.bottom).toBeLessThanOrEqual(800 * 0.75 + 1);
  });
});

describe('insetFor', () => {
  it('takes the deepest cover per edge and honours another free share', () => {
    const size = { width: 1000, height: 800 };
    expect(insetFor(size, [{ edge: 'left', size: 100 }, { edge: 'left', size: 300 }])).toEqual({ top: 0, bottom: 0, left: 300, right: 0 });
    const half = insetFor(size, [{ edge: 'left', size: 900 }], 0, 0.5);
    expect(half.left).toBe(500);
  });
});
