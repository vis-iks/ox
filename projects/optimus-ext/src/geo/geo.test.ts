import { describe, expect, it } from 'vitest';
import {
  boxContains,
  boxOf,
  boxesIntersect,
  compassPoint,
  destinationPoint,
  distanceParts,
  formatDms,
  formatLngLat,
  haversineDistance,
  initialBearing,
  nearest,
  nearestOnPath,
  nearestOnSegment,
  pointInRing,
  segmentsIntersect,
  shapeTouchesRing,
  simplifyPath,
  pathLength,
  pointAlong,
  routeLegs,
  type LngLat,
} from './geo';

const ROTTERDAM: LngLat = [4.4777, 51.9055];
const AMSTERDAM: LngLat = [4.9041, 52.3676];

describe('geo', () => {
  it('measures great-circle distances (haversine)', () => {
    expect(haversineDistance(ROTTERDAM, ROTTERDAM)).toBe(0);
    // 0.4621° of latitude (51.39 km) and 0.4264° of longitude at 52° N (29.1 km): 59.05 km.
    expect(haversineDistance(ROTTERDAM, AMSTERDAM) / 1000).toBeCloseTo(59.05, 1);
    // One degree of latitude is about 111.2 km on the mean sphere.
    expect(haversineDistance([0, 0], [0, 1])).toBeCloseTo(111_195, -1);
    expect(haversineDistance(AMSTERDAM, ROTTERDAM)).toBeCloseTo(haversineDistance(ROTTERDAM, AMSTERDAM), 6);
  });

  it('gives initial bearings clockwise from north', () => {
    expect(initialBearing([0, 0], [0, 1])).toBeCloseTo(0, 6);
    expect(initialBearing([0, 0], [1, 0])).toBeCloseTo(90, 6);
    expect(initialBearing([0, 0], [0, -1])).toBeCloseTo(180, 6);
    expect(initialBearing([0, 0], [-1, 0])).toBeCloseTo(270, 6);
    expect(initialBearing(ROTTERDAM, AMSTERDAM)).toBeCloseTo(29.5, 0);
  });

  it('goes a distance along a bearing and back', () => {
    const there = destinationPoint(ROTTERDAM, 63, 4200);
    expect(haversineDistance(ROTTERDAM, there)).toBeCloseTo(4200, 3);
    expect(initialBearing(ROTTERDAM, there)).toBeCloseTo(63, 3);
  });

  it('sums path lengths and legs with cumulative distance', () => {
    const path: LngLat[] = [
      [0, 0],
      [0, 1],
      [1, 1],
    ];
    const legs = routeLegs(path);
    expect(legs).toHaveLength(2);
    expect(legs[0].bearing).toBeCloseTo(0, 6);
    expect(legs[1].bearing).toBeCloseTo(90, 0);
    expect(legs[1].cumulative).toBeCloseTo(pathLength(path), 6);
    expect(routeLegs([[0, 0]])).toEqual([]);
    expect(pathLength([])).toBe(0);
  });

  it('finds the point a distance along a path, clamped to its ends', () => {
    const path: LngLat[] = [
      [0, 0],
      [0, 1],
    ];
    const half = pointAlong(path, haversineDistance(path[0], path[1]) / 2);
    expect(half[1]).toBeCloseTo(0.5, 6);
    expect(pointAlong(path, -5)).toEqual(path[0]);
    expect(pointAlong(path, 1e9)).toEqual(path[1]);
  });

  it('names compass points and splits distances for display', () => {
    expect(compassPoint(0)).toBe('N');
    expect(compassPoint(44)).toBe('NE');
    expect(compassPoint(359)).toBe('N');
    expect(compassPoint(-90)).toBe('W');
    expect(distanceParts(640.4)).toEqual({ value: 640, unit: 'm' });
    expect(distanceParts(1234)).toEqual({ value: 1.23, unit: 'km' });
    expect(distanceParts(12_345)).toEqual({ value: 12.3, unit: 'km' });
  });

  it('works with boxes', () => {
    const box = boxOf([ROTTERDAM, AMSTERDAM]);
    expect(box).toEqual([
      [4.4777, 51.9055],
      [4.9041, 52.3676],
    ]);
    expect(boxOf([])).toBeNull();
    if (!box) return;
    expect(boxContains(box, [4.6, 52])).toBe(true);
    expect(boxContains(box, [5, 52])).toBe(false);
    expect(
      boxesIntersect(box, [
        [4.8, 52.3],
        [5.0, 52.5],
      ]),
    ).toBe(true);
    expect(
      boxesIntersect(box, [
        [5.0, 52.3],
        [5.1, 52.5],
      ]),
    ).toBe(false);
  });

  it('lists the nearest items, nearest first, without the origin itself', () => {
    const items = [
      { id: 'far', position: AMSTERDAM },
      { id: 'self', position: ROTTERDAM },
      { id: 'near', position: destinationPoint(ROTTERDAM, 90, 300) },
      { id: 'mid', position: destinationPoint(ROTTERDAM, 180, 2000) },
    ];
    const hits = nearest(ROTTERDAM, items, { excludeId: 'self', limit: 2 });
    expect(hits.map((hit) => hit.item.id)).toEqual(['near', 'mid']);
    expect(hits[0].bearing).toBeCloseTo(90, 1);
    expect(nearest(ROTTERDAM, items, { excludeId: 'self', maxDistance: 1000 }).map((hit) => hit.item.id)).toEqual(['near']);
  });

  it('formats coordinates', () => {
    expect(formatLngLat([4.4313, 51.8838])).toBe('51.88380° N, 4.43130° E');
    expect(formatLngLat([-0.5, -10.25], 2)).toBe('10.25° S, 0.50° W');
    expect(formatDms([4.4313, 51.8838])).toBe('51°53′01.7″ N 4°25′52.7″ E');
  });
});

describe('planar helpers', () => {
  const square: [number, number][] = [
    [0, 0],
    [10, 0],
    [10, 10],
    [0, 10],
  ];

  it('finds the nearest point on a segment, clamped to its ends', () => {
    expect(nearestOnSegment([5, 5], [0, 0], [10, 0])).toEqual({ point: [5, 0], t: 0.5, distance: 5 });
    expect(nearestOnSegment([-3, 4], [0, 0], [10, 0])).toEqual({ point: [0, 0], t: 0, distance: 5 });
    expect(nearestOnSegment([1, 1], [2, 2], [2, 2]).distance).toBeCloseTo(Math.SQRT2);
  });

  it('finds the nearest point on a path and the segment it is on', () => {
    expect(
      nearestOnPath([11, 5], [
        [0, 0],
        [10, 0],
        [10, 10],
      ]),
    ).toEqual({ point: [10, 5], segment: 1, distance: 1 });
    expect(nearestOnPath([0, 0], [[1, 1]])).toBeNull();
  });

  it('simplifies a path within a tolerance, keeping its ends', () => {
    const path: [number, number][] = [
      [0, 0],
      [1, 0.1],
      [2, -0.1],
      [3, 0],
      [3, 5],
    ];
    expect(simplifyPath(path, 0.5)).toEqual([
      [0, 0],
      [3, 0],
      [3, 5],
    ]);
    expect(simplifyPath(path, 0.01)).toHaveLength(5);
  });

  it('tests points against a ring and segments against each other', () => {
    expect(pointInRing([5, 5], square)).toBe(true);
    expect(pointInRing([15, 5], square)).toBe(false);
    expect(segmentsIntersect([0, 0], [10, 10], [0, 10], [10, 0])).toBe(true);
    expect(segmentsIntersect([0, 0], [1, 1], [2, 2], [3, 0])).toBe(false);
    expect(segmentsIntersect([0, 0], [2, 0], [1, 0], [1, 5])).toBe(true);
  });

  it('tells whether a shape touches a selection ring', () => {
    expect(shapeTouchesRing({ kind: 'point', points: [[5, 5]] }, square)).toBe(true);
    expect(shapeTouchesRing({ kind: 'point', points: [[15, 5]] }, square)).toBe(false);
    // A line crossing the box with no vertex inside it.
    expect(
      shapeTouchesRing(
        {
          kind: 'line',
          points: [
            [-5, 5],
            [15, 5],
          ],
        },
        square,
      ),
    ).toBe(true);
    expect(
      shapeTouchesRing(
        {
          kind: 'line',
          points: [
            [-5, 20],
            [15, 20],
          ],
        },
        square,
      ),
    ).toBe(false);
    // An area that holds the whole box.
    const big: [number, number][] = [
      [-50, -50],
      [50, -50],
      [50, 50],
      [-50, 50],
      [-50, -50],
    ];
    expect(shapeTouchesRing({ kind: 'area', points: big }, square)).toBe(true);
  });
});
