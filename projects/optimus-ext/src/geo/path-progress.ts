import { type LngLat, haversineDistance, initialBearing, intermediatePoint } from './geo';

/**
 * A path prepared for evaluation along it: cumulative great-circle lengths, so the position at any
 * progress is a binary search and an interpolation — what a marker following a route, a line
 * drawing itself on, or a camera flying along needs every frame. Pure: no clock, no DOM.
 */
export interface PathIndex {
  readonly points: readonly LngLat[];
  /** `cumulative[i]` is the metres from the start to `points[i]`. */
  readonly cumulative: readonly number[];
  /** Metres. */
  readonly total: number;
}

/** Where something travelling along a path is. */
export interface PathState {
  readonly position: LngLat;
  /** Degrees clockwise from north along the segment it is on (0 for a path without length). */
  readonly bearing: number;
}

/** Prepares a path for `pathStateAt` and `sliceAlong`: its cumulative great-circle lengths. */
export function indexPath(points: readonly LngLat[]): PathIndex {
  const cumulative = [0];
  for (let i = 1; i < points.length; i += 1) cumulative.push(cumulative[i - 1] + haversineDistance(points[i - 1], points[i]));
  return { points, cumulative, total: cumulative[cumulative.length - 1] ?? 0 };
}

/** Linear progress 0–1 of a playback time within a duration; clamped, so scrubbing past the end holds. */
export function progressAt(tMs: number, durationMs: number): number {
  if (durationMs <= 0) return 1;
  return Math.min(1, Math.max(0, tMs / durationMs));
}

/**
 * Where something is at progress `u` (0–1, clamped) along the path at constant speed, and which
 * way it heads; `null` for a path with no points. A pure function of `u`, so scrubbing back gives
 * the same state.
 */
export function pathStateAt(path: PathIndex, u: number): PathState | null {
  const { points, cumulative, total } = path;
  if (points.length === 0) return null;
  if (points.length === 1 || total === 0) return { position: points[0], bearing: 0 };
  const s = Math.min(1, Math.max(0, u)) * total;
  // The first vertex at or past `s`: the segment ending there holds the point.
  let low = 1;
  let high = points.length - 1;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (cumulative[mid] >= s) high = mid;
    else low = mid + 1;
  }
  const from = points[low - 1];
  const to = points[low];
  const length = cumulative[low] - cumulative[low - 1];
  const fraction = length === 0 ? 0 : (s - cumulative[low - 1]) / length;
  return { position: intermediatePoint(from, to, fraction), bearing: initialBearing(from, to) };
}

/** The path from its start to progress `u` (0–1): a line drawing itself on. */
export function sliceAlong(path: PathIndex, u: number): LngLat[] {
  const { points, cumulative, total } = path;
  if (points.length < 2 || u >= 1) return [...points];
  const s = Math.max(0, u) * total;
  const out: LngLat[] = [points[0]];
  for (let i = 1; i < points.length; i += 1) {
    if (cumulative[i] <= s) {
      out.push(points[i]);
      continue;
    }
    const length = cumulative[i] - cumulative[i - 1];
    out.push(intermediatePoint(points[i - 1], points[i], length === 0 ? 0 : (s - cumulative[i - 1]) / length));
    break;
  }
  return out;
}

/** The path from progress `u` (0–1) to its end: what is left, the part `sliceAlong` leaves. */
export function sliceFrom(path: PathIndex, u: number): LngLat[] {
  const { points, cumulative, total } = path;
  if (points.length < 2 || u <= 0) return [...points];
  if (u >= 1) return [points[points.length - 1]];
  const s = u * total;
  const first = cumulative.findIndex((length) => length > s);
  const at = pathStateAt(path, u)?.position ?? points[0];
  return [at, ...points.slice(first)];
}
