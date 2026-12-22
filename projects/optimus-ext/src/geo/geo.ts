/**
 * Plain spherical geometry for the map widgets: distances, bearings, points along a path, what
 * lies inside a view. WGS84 `[longitude, latitude]` in degrees, distances in metres, bearings in
 * degrees clockwise from true north. No MapLibre import, so it is testable with plain Vitest.
 */

export type LngLat = readonly [number, number];

/** `[[west, south], [east, north]]`, as `boundsOf` in `fit-bounds.ts` returns it. */
export type LngLatBox = readonly [LngLat, LngLat];

/** Mean Earth radius (IUGG), metres. */
export const EARTH_RADIUS_M = 6_371_008.8;

const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;

/** Great-circle distance between two points, metres (haversine). */
export function haversineDistance(a: LngLat, b: LngLat): number {
  const φ1 = a[1] * RAD;
  const φ2 = b[1] * RAD;
  const dφ = (b[1] - a[1]) * RAD;
  const dλ = (b[0] - a[0]) * RAD;
  const h = Math.sin(dφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(dλ / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** `angle` folded into [0, 360). */
export function normalizeBearing(angle: number): number {
  const folded = angle % 360;
  return folded < 0 ? folded + 360 : folded;
}

/** Initial bearing (forward azimuth) from `a` towards `b`, degrees in [0, 360). */
export function initialBearing(a: LngLat, b: LngLat): number {
  const φ1 = a[1] * RAD;
  const φ2 = b[1] * RAD;
  const dλ = (b[0] - a[0]) * RAD;
  const y = Math.sin(dλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(dλ);
  return normalizeBearing(Math.atan2(y, x) * DEG);
}

/** The point `distance` metres from `origin` along `bearing`. */
export function destinationPoint(origin: LngLat, bearing: number, distance: number): LngLat {
  const δ = distance / EARTH_RADIUS_M;
  const θ = bearing * RAD;
  const φ1 = origin[1] * RAD;
  const λ1 = origin[0] * RAD;
  const φ2 = Math.asin(Math.sin(φ1) * Math.cos(δ) + Math.cos(φ1) * Math.sin(δ) * Math.cos(θ));
  const λ2 = λ1 + Math.atan2(Math.sin(θ) * Math.sin(δ) * Math.cos(φ1), Math.cos(δ) - Math.sin(φ1) * Math.sin(φ2));
  return [((λ2 * DEG + 540) % 360) - 180, φ2 * DEG];
}

/** The point a `fraction` (0–1) of the way from `a` to `b` along the great circle. */
export function intermediatePoint(a: LngLat, b: LngLat, fraction: number): LngLat {
  const distance = haversineDistance(a, b);
  if (distance === 0) return a;
  return destinationPoint(a, initialBearing(a, b), distance * fraction);
}

/** Length of a polyline, metres. */
export function pathLength(points: readonly LngLat[]): number {
  let total = 0;
  for (let index = 1; index < points.length; index += 1) total += haversineDistance(points[index - 1], points[index]);
  return total;
}

/** One stretch of a route between two consecutive waypoints. */
export interface RouteLeg {
  readonly index: number;
  readonly from: LngLat;
  readonly to: LngLat;
  /** Metres. */
  readonly distance: number;
  /** Initial bearing, degrees clockwise from north. */
  readonly bearing: number;
  /** Metres from the start to the end of this leg. */
  readonly cumulative: number;
}

/** The legs between consecutive points: each one's distance and bearing, and the distance so far. */
export function routeLegs(points: readonly LngLat[]): readonly RouteLeg[] {
  const legs: RouteLeg[] = [];
  let cumulative = 0;
  for (let index = 1; index < points.length; index += 1) {
    const from = points[index - 1];
    const to = points[index];
    const distance = haversineDistance(from, to);
    cumulative += distance;
    legs.push({ index: index - 1, from, to, distance, bearing: initialBearing(from, to), cumulative });
  }
  return legs;
}

/** The point `distance` metres along a polyline (clamped to its ends). */
export function pointAlong(points: readonly LngLat[], distance: number): LngLat {
  if (points.length === 0) throw new Error('pointAlong() on an empty path');
  if (distance <= 0) return points[0];
  let walked = 0;
  for (let index = 1; index < points.length; index += 1) {
    const leg = haversineDistance(points[index - 1], points[index]);
    if (walked + leg >= distance) return intermediatePoint(points[index - 1], points[index], leg === 0 ? 0 : (distance - walked) / leg);
    walked += leg;
  }
  return points[points.length - 1];
}

export const COMPASS_POINTS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;
export type CompassPoint = (typeof COMPASS_POINTS)[number];

/** The nearest of the eight compass points to `bearing`. */
export function compassPoint(bearing: number): CompassPoint {
  return COMPASS_POINTS[Math.round(normalizeBearing(bearing) / 45) % 8];
}

/** A distance as a number and a unit for display: metres below 1 km, km with one or two decimals above. */
export function distanceParts(metres: number): { readonly value: number; readonly unit: 'm' | 'km' } {
  if (metres < 1000) return { value: Math.round(metres), unit: 'm' };
  const km = metres / 1000;
  return { value: km < 10 ? Math.round(km * 100) / 100 : Math.round(km * 10) / 10, unit: 'km' };
}

/** Whether two boxes overlap (edges touching counts). Does not handle the antimeridian. */
export function boxesIntersect(a: LngLatBox, b: LngLatBox): boolean {
  return a[0][0] <= b[1][0] && b[0][0] <= a[1][0] && a[0][1] <= b[1][1] && b[0][1] <= a[1][1];
}

/** A geographic box in a viewport that may cross the date line or show a repeated world. */
export function boxIntersectsViewport(box: LngLatBox, viewport: LngLatBox): boolean {
  if (box[0][1] > viewport[1][1] || viewport[0][1] > box[1][1]) return false;
  const west = viewport[0][0];
  const east = viewport[1][0] < west ? viewport[1][0] + 360 : viewport[1][0];
  if (east - west >= 360) return true;
  const shift = Math.round((west - box[0][0]) / 360);
  return [shift - 1, shift, shift + 1].some(copy => box[0][0] + copy * 360 <= east && box[1][0] + copy * 360 >= west);
}

/** Whether `point` lies in `box`, edges included. */
export function boxContains(box: LngLatBox, point: LngLat): boolean {
  return point[0] >= box[0][0] && point[0] <= box[1][0] && point[1] >= box[0][1] && point[1] <= box[1][1];
}

/** The bounding box of some positions, or `null` for none. */
export function boxOf(points: readonly LngLat[]): LngLatBox | null {
  if (points.length === 0) return null;
  let west = Infinity;
  let south = Infinity;
  let east = -Infinity;
  let north = -Infinity;
  for (const [lng, lat] of points) {
    west = Math.min(west, lng);
    east = Math.max(east, lng);
    south = Math.min(south, lat);
    north = Math.max(north, lat);
  }
  return [
    [west, south],
    [east, north],
  ];
}

/** Something with a position and an id, for `nearest`. */
export interface Positioned {
  readonly id: string;
  readonly position: LngLat;
}

export interface NearbyHit<T extends Positioned> {
  readonly item: T;
  readonly distance: number;
  readonly bearing: number;
}

/**
 * The `limit` items closest to `origin` (the item at `origin` itself, by `excludeId`, left out),
 * within `maxDistance` metres, nearest first; ties by id so the order is stable.
 */
export function nearest<T extends Positioned>(
  origin: LngLat,
  items: readonly T[],
  options: { readonly limit?: number; readonly maxDistance?: number; readonly excludeId?: string } = {},
): readonly NearbyHit<T>[] {
  const { limit = 5, maxDistance = Infinity, excludeId } = options;
  return items
    .filter((item) => item.id !== excludeId)
    .map((item) => ({ item, distance: haversineDistance(origin, item.position), bearing: initialBearing(origin, item.position) }))
    .filter((hit) => hit.distance <= maxDistance)
    .sort((a, b) => a.distance - b.distance || a.item.id.localeCompare(b.item.id))
    .slice(0, limit);
}

/** `51.88380° N, 4.43130° E`-style decimal degrees, five decimals (about a metre). */
export function formatLngLat(point: LngLat, decimals = 5): string {
  const [lng, lat] = point;
  return `${Math.abs(lat).toFixed(decimals)}° ${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lng).toFixed(decimals)}° ${lng >= 0 ? 'E' : 'W'}`;
}

/** Degrees, minutes, seconds: `51°53′01.7″ N 4°25′52.7″ E`. */
export function formatDms(point: LngLat): string {
  const part = (value: number, positive: string, negative: string): string => {
    const absolute = Math.abs(value);
    let degrees = Math.floor(absolute);
    let minutes = Math.floor((absolute - degrees) * 60);
    let seconds = Math.round(((absolute - degrees) * 60 - minutes) * 600) / 10;
    if (seconds >= 60) {
      seconds = 0;
      minutes += 1;
    }
    if (minutes >= 60) {
      minutes = 0;
      degrees += 1;
    }
    return `${degrees}°${String(minutes).padStart(2, '0')}′${seconds.toFixed(1).padStart(4, '0')}″ ${value >= 0 ? positive : negative}`;
  };
  return `${part(point[1], 'N', 'S')} ${part(point[0], 'E', 'W')}`;
}

// ── Planar helpers (screen pixels, or degrees over a small area) ─────────────────────────────

/** A point in a flat plane: canvas pixels `[x, y]`, or `[lng, lat]` treated as flat. */
export type XY = readonly [number, number];

/** The nearest point to `p` on the segment `a`–`b`, how far along it (`t`, 0–1) and how far away. */
export function nearestOnSegment(p: XY, a: XY, b: XY): { readonly point: XY; readonly t: number; readonly distance: number } {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / lengthSquared));
  const point: XY = [a[0] + t * dx, a[1] + t * dy];
  return { point, t, distance: Math.hypot(p[0] - point[0], p[1] - point[1]) };
}

/**
 * The nearest point to `p` on a polyline (for a ring, pass it closed: first point repeated last),
 * with the index of the segment it lies on; `null` for fewer than two points.
 */
export function nearestOnPath(p: XY, path: readonly XY[]): { readonly point: XY; readonly segment: number; readonly distance: number } | null {
  let best: { point: XY; segment: number; distance: number } | null = null;
  for (let index = 1; index < path.length; index += 1) {
    const hit = nearestOnSegment(p, path[index - 1], path[index]);
    if (!best || hit.distance < best.distance) best = { point: hit.point, segment: index - 1, distance: hit.distance };
  }
  return best;
}

/** Douglas–Peucker: the points of `path` that keep it within `tolerance` of the original (ends kept). */
export function simplifyPath<T extends XY>(path: readonly T[], tolerance: number): readonly T[] {
  if (path.length <= 2) return path;
  const keep = new Uint8Array(path.length);
  keep[0] = 1;
  keep[path.length - 1] = 1;
  const stack: [number, number][] = [[0, path.length - 1]];
  let span = stack.pop();
  while (span) {
    const [first, last] = span;
    let farthest = -1;
    let farthestDistance = tolerance;
    for (let index = first + 1; index < last; index += 1) {
      const distance = nearestOnSegment(path[index], path[first], path[last]).distance;
      if (distance > farthestDistance) {
        farthest = index;
        farthestDistance = distance;
      }
    }
    if (farthest >= 0) {
      keep[farthest] = 1;
      stack.push([first, farthest], [farthest, last]);
    }
    span = stack.pop();
  }
  return path.filter((_, index) => keep[index] === 1);
}

/** Whether `p` lies inside the polygon ring (even–odd rule; the ring closed or open). */
export function pointInRing(p: XY, ring: readonly XY[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Whether the segments `a`–`b` and `c`–`d` cross or touch. */
export function segmentsIntersect(a: XY, b: XY, c: XY, d: XY): boolean {
  const cross = (o: XY, p: XY, q: XY): number => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);
  const within = (o: XY, p: XY, q: XY): boolean =>
    Math.min(o[0], p[0]) <= q[0] && q[0] <= Math.max(o[0], p[0]) && Math.min(o[1], p[1]) <= q[1] && q[1] <= Math.max(o[1], p[1]);
  const d1 = cross(c, d, a);
  const d2 = cross(c, d, b);
  const d3 = cross(a, b, c);
  const d4 = cross(a, b, d);
  if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return true;
  return (d1 === 0 && within(c, d, a)) || (d2 === 0 && within(c, d, b)) || (d3 === 0 && within(a, b, c)) || (d4 === 0 && within(a, b, d));
}

/** A shape in a plane, for `shapeTouchesRing`: a point, a polyline, or an area's outer ring. */
export interface PlanarShape {
  readonly kind: 'point' | 'line' | 'area';
  readonly points: readonly XY[];
}

/**
 * Whether a shape touches a selection `ring` (a box or a lasso): a point inside it; a line with a
 * vertex inside or a segment crossing its edge; an area that does either, or holds the whole ring.
 */
export function shapeTouchesRing(shape: PlanarShape, ring: readonly XY[]): boolean {
  if (ring.length < 3 || shape.points.length === 0) return false;
  if (shape.points.some((point) => pointInRing(point, ring))) return true;
  if (shape.kind === 'point') return false;
  const first = ring[0];
  const last = ring[ring.length - 1];
  const closed: readonly XY[] = first[0] === last[0] && first[1] === last[1] ? ring : [...ring, first];
  for (let i = 1; i < shape.points.length; i += 1) {
    for (let j = 1; j < closed.length; j += 1) if (segmentsIntersect(shape.points[i - 1], shape.points[i], closed[j - 1], closed[j])) return true;
  }
  return shape.kind === 'area' && pointInRing(first, shape.points);
}

/** A circle of `radius` metres round `centre` as a closed ring of `steps` points (a GPS fix's accuracy, a geofence). */
export function circleRing(centre: LngLat, radius: number, steps = 24): LngLat[] {
  const ring: LngLat[] = [];
  for (let i = 0; i < steps; i += 1) ring.push(destinationPoint(centre, (i * 360) / steps, radius));
  ring.push(ring[0]);
  return ring;
}
