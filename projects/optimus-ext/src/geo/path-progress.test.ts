import { describe, expect, it } from 'vitest';
import { indexPath, pathStateAt, progressAt, sliceAlong, sliceFrom } from './path-progress';

const LINE = [
  [4.9, 52.37],
  [4.9, 52.38],
  [4.91, 52.38],
] as const;

describe('path progress', () => {
  const path = indexPath(LINE);

  it('starts at the first point and ends at the last', () => {
    const start = pathStateAt(path, 0)?.position;
    expect(start?.[0]).toBeCloseTo(4.9, 6);
    expect(start?.[1]).toBeCloseTo(52.37, 6);
    const end = pathStateAt(path, 1)?.position;
    expect(end?.[0]).toBeCloseTo(4.91, 6);
    expect(end?.[1]).toBeCloseTo(52.38, 6);
  });

  it('heads along the segment it is on: north, then east', () => {
    expect(pathStateAt(path, 0.1)?.bearing).toBeCloseTo(0, 3);
    expect(pathStateAt(path, 0.9)?.bearing).toBeGreaterThan(85);
    expect(pathStateAt(path, 0.9)?.bearing).toBeLessThan(95);
  });

  it('is a pure function of progress: scrubbing back gives the same state', () => {
    const first = pathStateAt(path, 0.4);
    pathStateAt(path, 0.9);
    expect(pathStateAt(path, 0.4)).toEqual(first);
  });

  it('clamps progress and handles degenerate paths', () => {
    expect(progressAt(-5, 8000)).toBe(0);
    expect(progressAt(9000, 8000)).toBe(1);
    expect(progressAt(4000, 8000)).toBe(0.5);
    expect(progressAt(10, 0)).toBe(1);
    expect(pathStateAt(indexPath([]), 0.5)).toBeNull();
    expect(pathStateAt(indexPath([LINE[0]]), 0.5)?.position).toEqual(LINE[0]);
  });

  it('slices the path up to the progress', () => {
    expect(sliceAlong(path, 1)).toEqual([...LINE]);
    expect(sliceAlong(path, 0.3)).toHaveLength(2);
    const most = sliceAlong(path, 0.8);
    expect(most).toHaveLength(3);
    expect(most[1]).toEqual(LINE[1]);
    expect(most[2][0]).toBeLessThan(4.91);
  });

  it('slices what is left from a progress on, meeting sliceAlong at the same point', () => {
    const half = pathStateAt(path, 0.5)?.position;
    expect(sliceFrom(path, 0)).toEqual([...LINE]);
    expect(sliceFrom(path, 1)).toEqual([LINE[2]]);
    const rest = sliceFrom(path, 0.5);
    expect(rest[0]).toEqual(half);
    expect(rest[rest.length - 1]).toEqual(LINE[2]);
    expect(sliceAlong(path, 0.5).pop()).toEqual(rest[0]);
  });
});
