import type { Signal, WritableSignal } from '@angular/core';
import { type LngLat, lineLength, pointAlong, ringArea } from 'optimus-ext/geo';
import type { Feature, FeatureCollection, Geometry } from 'geojson';

/** What is measured: the length of a line, or the area (and perimeter) a ring of points encloses. */
export type MeasureKind = 'line' | 'area';

/** The drawing: its kind and the clicked points, in order. */
export interface MeasureValue {
  readonly kind: MeasureKind;
  readonly points: readonly LngLat[];
}

export const EMPTY_MEASURE: MeasureValue = { kind: 'line', points: [] };

/** How many points each kind needs before it measures anything. */
export const LEAST_POINTS: Readonly<Record<MeasureKind, number>> = { line: 2, area: 3 };
/** The most points one drawing takes. */
export const MAX_POINTS = 1000;
/** How many steps undo keeps. */
export const MAX_HISTORY = 200;

/** A point rounded to 1e-6° (about 10 cm): what is kept and compared. */
export function roundPoint(at: LngLat): LngLat {
  return [Math.round(at[0] * 1e6) / 1e6, Math.round(at[1] * 1e6) / 1e6];
}

/** The value with one more point (at most `MAX_POINTS`). */
export function addPoint(value: MeasureValue, at: LngLat): MeasureValue {
  return value.points.length >= MAX_POINTS ? value : { ...value, points: [...value.points, roundPoint(at)] };
}

/** The value with the point at `index` moved. */
export function movePoint(value: MeasureValue, index: number, at: LngLat): MeasureValue {
  return index < 0 || index >= value.points.length ? value : { ...value, points: value.points.map((point, i) => (i === index ? roundPoint(at) : point)) };
}

/** The value without its point at `index`. */
export function removePoint(value: MeasureValue, index: number): MeasureValue {
  return index < 0 || index >= value.points.length ? value : { ...value, points: value.points.filter((_, i) => i !== index) };
}

/** The value with another kind (the points stay). */
export function withKind(value: MeasureValue, kind: MeasureKind): MeasureValue {
  return value.kind === kind ? value : { ...value, kind };
}

/** Whether there are enough points to measure. */
export function measurable(value: MeasureValue): boolean {
  return value.points.length >= LEAST_POINTS[value.kind];
}

/** The points of an area as a ring: back to the first. */
export function closed(points: readonly LngLat[]): readonly LngLat[] {
  return points.length ? [...points, points[0]] : points;
}

/** The past and the future of a drawing: every change is one step back, a change after an undo drops what was undone. */
export interface MeasureHistory {
  readonly past: readonly MeasureValue[];
  readonly future: readonly MeasureValue[];
}

export const NO_HISTORY: MeasureHistory = { past: [], future: [] };

export const measureHistory = {
  /** `present` becomes the past, `next` the present. */
  commit: (state: MeasureHistory, present: MeasureValue, next: MeasureValue): { readonly state: MeasureHistory; readonly present: MeasureValue } =>
    next === present ? { state, present } : { state: { past: [...state.past, present].slice(-MAX_HISTORY), future: [] }, present: next },
  undo: (state: MeasureHistory, present: MeasureValue): { readonly state: MeasureHistory; readonly present: MeasureValue } =>
    state.past.length ? { state: { past: state.past.slice(0, -1), future: [present, ...state.future] }, present: state.past[state.past.length - 1] } : { state, present },
  redo: (state: MeasureHistory, present: MeasureValue): { readonly state: MeasureHistory; readonly present: MeasureValue } =>
    state.future.length ? { state: { past: [...state.past, present], future: state.future.slice(1) }, present: state.future[0] } : { state, present },
};

/** One leg of the drawing: from point `from` to point `to` (0-based), its length in metres and its line. */
export interface MeasureLeg {
  readonly from: number;
  readonly to: number;
  readonly length: number;
  readonly line: readonly LngLat[];
}

/** A line's length (an area's perimeter) and an area's size, metres and m². */
export interface MeasureTotals {
  readonly length: number;
  /** `null` for a line. */
  readonly area: number | null;
}

/** Planar distance², good enough to find the nearest vertex at city scale. */
function near(a: LngLat, b: LngLat): number {
  const k = Math.cos(((a[1] + b[1]) / 2) * (Math.PI / 180));
  return ((a[0] - b[0]) * k) ** 2 + (a[1] - b[1]) ** 2;
}

/** Where each clicked point lies on a snapped line: its nearest vertex, in order; the ends are the line's ends. */
function cuts(points: readonly LngLat[], line: readonly LngLat[]): number[] {
  const out = [0];
  for (let index = 1; index < points.length - 1; index += 1) {
    const from = out[out.length - 1];
    // Leave a vertex for every point still to come.
    const last = line.length - 1 - (points.length - 1 - index);
    let best = from;
    for (let j = from; j <= last; j += 1) if (near(line[j], points[index]) < near(line[best], points[index])) best = j;
    out.push(best);
  }
  out.push(line.length - 1);
  return out;
}

/**
 * The length of every leg: between consecutive points, and for an area of three or more the closing
 * leg back to the first. With `line` (the points snapped to roads elsewhere) a line is cut at the
 * vertex nearest each point, so its legs follow the roads and add up to its length.
 */
export function measureLegs(value: MeasureValue, line: readonly LngLat[] | null = null): readonly MeasureLeg[] {
  const points = value.points;
  if (points.length < 2) return [];
  if (value.kind === 'line' && line && line.length >= 2) {
    const at = cuts(points, line);
    return at.slice(1).map((end, index) => {
      const part = line.slice(at[index], end + 1);
      return { from: index, to: index + 1, length: lineLength(part), line: part };
    });
  }
  const pairs = points.slice(1).map((point, index) => ({ from: index, to: index + 1, line: [points[index], point] as readonly LngLat[] }));
  if (value.kind === 'area' && points.length >= 3) pairs.push({ from: points.length - 1, to: 0, line: [points[points.length - 1], points[0]] });
  return pairs.map((pair) => ({ ...pair, length: lineLength(pair.line) }));
}

/** What the drawing measures: the snapped line when there is one, else the straight segments; an area also its size. */
export function measureTotals(value: MeasureValue, line: readonly LngLat[] | null = null): MeasureTotals {
  if (value.kind === 'area') return { length: lineLength(closed(value.points)), area: value.points.length >= 3 ? ringArea(value.points) : 0 };
  return { length: lineLength(line && line.length >= 2 ? line : value.points), area: null };
}

/** What the drawing came to, as `onFinish` reports it. */
export interface MeasureResult {
  readonly value: MeasureValue;
  readonly length: number;
  /** m², `null` for a line. */
  readonly area: number | null;
  readonly legs: readonly MeasureLeg[];
}

/** MapLibre's metres per CSS pixel at zoom 0 on the equator (512 px tiles). */
const METRES_PER_PX_Z0 = (2 * Math.PI * 6_378_137) / 512;
/** A leg shorter than this on screen has no label (it would cover the leg). */
export const LEG_LABEL_MIN_PX = 60;

/** The zoom from which a leg of `metres` at `lat` is `LEG_LABEL_MIN_PX` long on screen. */
export function labelMinZoom(metres: number, lat: number): number {
  if (metres <= 0) return 99;
  return Math.log2((LEG_LABEL_MIN_PX * METRES_PER_PX_Z0 * Math.cos((lat * Math.PI) / 180)) / metres);
}

function feature(geometry: Geometry, role: string, extra: Record<string, unknown> = {}): Feature {
  return { type: 'Feature', geometry, properties: { role, ...extra } };
}

/**
 * The legs on the map: each leg's line (`hot` while its row in the panel is hovered) and a label at
 * its middle with its length, shown from the zoom where the leg is long enough (`minzoom`).
 */
export function legFeatures(legs: readonly MeasureLeg[], hover: number | null, label: (metres: number) => string): FeatureCollection {
  const features: Feature[] = [];
  legs.forEach((leg, index) => {
    features.push(feature({ type: 'LineString', coordinates: leg.line.map((p) => [p[0], p[1]]) }, 'leg', { leg: index, hot: index === hover }));
    const middle = pointAlong(leg.line, leg.length / 2);
    features.push(feature({ type: 'Point', coordinates: [middle[0], middle[1]] }, 'leg-label', { leg: index, label: label(leg.length), minzoom: labelMinZoom(leg.length, middle[1]) }));
  });
  return { type: 'FeatureCollection', features };
}

/**
 * The drawing as features: an area's fill, the measured line (snapped or straight), the straight
 * segments as a dashed guide while a snapped line is shown, the live segment from the last point to
 * the pointer (`next`), and the points.
 */
export function drawFeatures(value: MeasureValue, line: readonly LngLat[] | null, next: LngLat | null): FeatureCollection {
  const features: Feature[] = [];
  const coords = value.points.map((point) => [point[0], point[1]]);
  const snapped = value.kind === 'line' && line && line.length >= 2 ? line : null;
  if (value.kind === 'area') {
    const ring = next ? [...coords, [next[0], next[1]]] : coords;
    if (ring.length >= 3) features.push(feature({ type: 'Polygon', coordinates: [[...ring, ring[0]]] }, 'fill'));
    if (coords.length >= 3) features.push(feature({ type: 'LineString', coordinates: [...coords, coords[0]] }, 'line'));
    else if (coords.length === 2) features.push(feature({ type: 'LineString', coordinates: coords }, 'line'));
  } else if (value.points.length >= 2) {
    if (snapped) features.push(feature({ type: 'LineString', coordinates: coords }, 'guide'));
    features.push(feature({ type: 'LineString', coordinates: (snapped ?? value.points).map((point) => [point[0], point[1]]) }, 'line'));
  }
  if (next && value.points.length) {
    const last = value.points[value.points.length - 1];
    features.push(feature({ type: 'LineString', coordinates: [[last[0], last[1]], [next[0], next[1]]] }, 'guide'));
    if (value.kind === 'area' && value.points.length >= 2) features.push(feature({ type: 'LineString', coordinates: [[next[0], next[1]], coords[0]] }, 'guide'));
  }
  value.points.forEach((point, index) => features.push(feature({ type: 'Point', coordinates: [point[0], point[1]] }, 'vertex', { index, first: index === 0 })));
  return { type: 'FeatureCollection', features };
}

/**
 * What a panel needs of a measure: `OxMapMeasure` is one. The panel reads the signals and calls
 * the methods, so it works with another implementation too.
 */
export interface MeasureControl {
  readonly value: Signal<MeasureValue>;
  readonly legs: Signal<readonly MeasureLeg[]>;
  readonly totals: Signal<MeasureTotals>;
  readonly canUndo: Signal<boolean>;
  readonly canRedo: Signal<boolean>;
  /** A double click, double tap or Enter finished the drawing: clicks no longer extend it. */
  readonly finished: Signal<boolean>;
  /** The leg a list is pointing at, highlighted on the map. */
  readonly hover: WritableSignal<number | null>;
  undo(): void;
  redo(): void;
  /** Takes every point away (one step on the undo stack); `false` when there was none. */
  clear(): boolean;
  finish(): void;
  removePoint(index: number): void;
  setKind(kind: MeasureKind): void;
}
