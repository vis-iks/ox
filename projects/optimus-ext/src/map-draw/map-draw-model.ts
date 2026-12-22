import { type LngLat, circleRing, geodesicDistance } from 'optimus-ext/geo';
import type { Feature, FeatureCollection, LineString, Point, Polygon } from 'geojson';

/** What a click on the map does: nothing, edits what is there, or draws one kind of shape. */
export type DrawMode = 'off' | 'select' | 'point' | 'line' | 'polygon' | 'circle' | 'rectangle';

/** The kinds of shape that can be drawn. */
export type DrawShape = Exclude<DrawMode, 'off' | 'select'>;

/** The properties every drawn feature has; a feature of your own may have more, they are kept. */
export interface DrawProperties {
  readonly shape: DrawShape;
  /** A circle: its centre. */
  readonly center?: LngLat;
  /** A circle: its radius, metres. */
  readonly radius?: number;
  /** Any CSS colour for this feature, tokens too; the layer's by default. */
  readonly color?: string;
  readonly [key: string]: unknown;
}

/** A drawn feature: GeoJSON with an `id`. A circle is a polygon that remembers its centre and radius, a rectangle one that keeps its corners square. */
export type DrawFeature = Feature<Point | LineString | Polygon, DrawProperties> & { readonly id: string };

/** The smallest number of points a finished shape has. */
export const LEAST_POINTS: Readonly<Record<DrawShape, number>> = { point: 1, line: 2, polygon: 3, circle: 2, rectangle: 2 };

/** Steps of a circle's ring. */
const CIRCLE_STEPS = 48;

/** The ids a list of features already uses: the next one is `draw-N` with N above all of them. */
export function freshId(features: readonly { readonly id?: string | number }[]): string {
  const used = features.map((feature) => /^draw-(\d+)$/.exec(String(feature.id))?.[1]).filter((n): n is string => !!n).map(Number);
  return `draw-${Math.max(0, ...used) + 1}`;
}

/** What a feature has besides what its shape sets: a colour, a name, anything of the page's own. */
function extrasOf(feature: DrawFeature): Partial<DrawProperties> {
  return Object.fromEntries(Object.entries(feature.properties).filter(([name]) => name !== 'shape' && name !== 'center' && name !== 'radius')) as Partial<DrawProperties>;
}

/** A circle of `radius` metres round `center`: a polygon that remembers both. */
function circleAt(id: string, center: LngLat, radius: number, extra: Partial<DrawProperties> = {}): DrawFeature {
  return { type: 'Feature', id, properties: { ...extra, shape: 'circle', center, radius }, geometry: { type: 'Polygon', coordinates: [circleRing(center, radius, CIRCLE_STEPS).map((p): [number, number] => [p[0], p[1]])] } };
}

/** A shape from its points: one for a point, the vertices of a line or an area, the centre then a point on the edge of a circle, two opposite corners of a rectangle. */
export function buildFeature(shape: DrawShape, id: string, points: readonly LngLat[], extra: Partial<DrawProperties> = {}): DrawFeature {
  const at = (p: LngLat): [number, number] => [p[0], p[1]];
  if (shape === 'point') return { type: 'Feature', id, properties: { ...extra, shape }, geometry: { type: 'Point', coordinates: at(points[0]) } };
  if (shape === 'line') return { type: 'Feature', id, properties: { ...extra, shape }, geometry: { type: 'LineString', coordinates: points.map(at) } };
  if (shape === 'polygon') return { type: 'Feature', id, properties: { ...extra, shape }, geometry: { type: 'Polygon', coordinates: [[...points.map(at), at(points[0])]] } };
  if (shape === 'circle') return circleAt(id, points[0], Math.round(geodesicDistance(points[0], points[1])), extra);
  const [a, b] = points;
  const corners: LngLat[] = [a, [b[0], a[1]], b, [a[0], b[1]], a];
  return { type: 'Feature', id, properties: { ...extra, shape }, geometry: { type: 'Polygon', coordinates: [corners.map(at)] } };
}

/** What kind of shape a feature is: its `shape`, or what its geometry is. */
export function shapeOf(feature: Feature): DrawShape {
  const shape = feature.properties?.['shape'];
  if (shape === 'point' || shape === 'line' || shape === 'polygon' || shape === 'circle' || shape === 'rectangle') return shape;
  return feature.geometry.type === 'Point' ? 'point' : feature.geometry.type === 'LineString' ? 'line' : 'polygon';
}

/** The vertices of a shape in order; a polygon's closing point is not repeated. */
export function verticesOf(feature: DrawFeature): readonly LngLat[] {
  const geometry = feature.geometry;
  if (geometry.type === 'Point') return [[geometry.coordinates[0], geometry.coordinates[1]]];
  if (geometry.type === 'LineString') return geometry.coordinates.map((p): LngLat => [p[0], p[1]]);
  return geometry.coordinates[0].slice(0, -1).map((p): LngLat => [p[0], p[1]]);
}

/** Whether a set of points is enough to finish a shape. */
export function complete(shape: DrawShape, points: readonly LngLat[]): boolean {
  return points.length >= LEAST_POINTS[shape];
}

/** Whether a shape finishes by itself at this many points (a point, a circle, a rectangle) and not by Enter or a double click. */
export function finishesAlone(shape: DrawShape, points: readonly LngLat[]): boolean {
  return (shape === 'point' || shape === 'circle' || shape === 'rectangle') && complete(shape, points);
}

/** A grip on a selected shape. */
export interface DrawHandle {
  /** Tells handles apart: `v2`, `m0`, `c`, `e`. */
  readonly key: string;
  /** A vertex to drag, the midpoint of a side (drag it to add a vertex), a circle's centre (moves it) or its edge (resizes it). */
  readonly kind: 'vertex' | 'midpoint' | 'center' | 'edge';
  /** The vertex, or the side that starts at this index. */
  readonly index: number;
  readonly at: LngLat;
}

/** The grips of a shape. */
export function handlesOf(feature: DrawFeature): readonly DrawHandle[] {
  const shape = shapeOf(feature);
  if (shape === 'circle') {
    const center = (feature.properties.center ?? verticesOf(feature)[0]) as LngLat;
    const radius = feature.properties.radius ?? 0;
    return [
      { key: 'c', kind: 'center', index: 0, at: center },
      { key: 'e', kind: 'edge', index: 0, at: circleRing(center, radius, 4)[1] },
    ];
  }
  const vertices = verticesOf(feature);
  const handles: DrawHandle[] = vertices.map((at, index) => ({ key: `v${index}`, kind: 'vertex', index, at }));
  if (shape === 'line' || shape === 'polygon') {
    const sides = shape === 'line' ? vertices.length - 1 : vertices.length;
    for (let index = 0; index < sides; index += 1) {
      const a = vertices[index];
      const b = vertices[(index + 1) % vertices.length];
      handles.push({ key: `m${index}`, kind: 'midpoint', index, at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] });
    }
  }
  return handles;
}

/** The shape with a grip dragged to `to`: a vertex moves, a midpoint becomes a vertex there, a rectangle keeps its square corners, a circle moves or resizes. */
export function dragHandle(feature: DrawFeature, handle: DrawHandle, to: LngLat): DrawFeature {
  const shape = shapeOf(feature);
  const keep = extrasOf(feature);
  if (shape === 'circle') {
    const center = (feature.properties.center ?? verticesOf(feature)[0]) as LngLat;
    const radius = feature.properties.radius ?? 0;
    if (handle.kind === 'center') return circleAt(feature.id, to, radius, keep);
    return buildFeature('circle', feature.id, [center, to], keep);
  }
  const vertices = [...verticesOf(feature)];
  if (handle.kind === 'midpoint') vertices.splice(handle.index + 1, 0, to);
  else if (shape === 'rectangle') {
    const opposite = vertices[(handle.index + 2) % 4];
    return buildFeature('rectangle', feature.id, [opposite, to], keep);
  } else vertices[handle.index] = to;
  return buildFeature(shape, feature.id, vertices, keep);
}

/** The shape without a vertex; `null` when it would have too few (delete the shape instead). A circle and a rectangle have no vertices to take. */
export function removeVertex(feature: DrawFeature, index: number): DrawFeature | null {
  const shape = shapeOf(feature);
  const vertices = verticesOf(feature);
  if ((shape !== 'line' && shape !== 'polygon') || vertices.length <= LEAST_POINTS[shape] || index < 0 || index >= vertices.length) return null;
  return buildFeature(shape, feature.id, vertices.filter((_, i) => i !== index), extrasOf(feature));
}

/** The shape moved by `by` degrees of longitude and latitude. */
export function translate(feature: DrawFeature, by: LngLat): DrawFeature {
  const shift = (p: readonly number[]): [number, number] => [p[0] + by[0], p[1] + by[1]];
  const g = feature.geometry;
  const geometry = g.type === 'Point' ? { ...g, coordinates: shift(g.coordinates) } : g.type === 'LineString' ? { ...g, coordinates: g.coordinates.map(shift) } : { ...g, coordinates: g.coordinates.map((ring) => ring.map(shift)) };
  const center = feature.properties.center;
  return { ...feature, geometry, properties: center ? { ...feature.properties, center: shift(center) } : feature.properties };
}

/** What is drawn for the features: each with `fid` (its id) and whether it is `selected`. */
export function renderFeatures(features: readonly DrawFeature[], selected: string | null): FeatureCollection {
  return { type: 'FeatureCollection', features: features.map((feature) => ({ type: 'Feature', geometry: feature.geometry, properties: { ...feature.properties, fid: feature.id, selected: feature.id === selected } })) };
}

/** The grips of the selected shape as points, `fid` naming the shape. */
export function renderHandles(feature: DrawFeature | null, active?: string | null): FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: feature ? handlesOf(feature).map((h) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [h.at[0], h.at[1]] }, properties: { key: h.key, kind: h.kind, index: h.index, fid: feature.id, active: h.key === active } })) : [],
  };
}

/** The shape in progress: its points as dots, and what it would be with the pointer's position as the next point. */
export function renderDraft(shape: DrawShape | null, points: readonly LngLat[], live: LngLat | null, id = 'draft'): FeatureCollection {
  if (!shape || !points.length) return { type: 'FeatureCollection', features: [] };
  const dots: Feature[] = points.map((p, index) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [p[0], p[1]] }, properties: { index } }));
  const next = live ? [...points, live] : points;
  const preview: Feature[] = [];
  if (shape === 'line' || shape === 'polygon') {
    if (next.length >= 2) preview.push(shape === 'polygon' && next.length >= 3 ? buildFeature('polygon', id, next) : buildFeature('line', id, next));
  } else if ((shape === 'circle' || shape === 'rectangle') && next.length >= 2) {
    preview.push(buildFeature(shape, id, [next[0], next[1]]));
  }
  return { type: 'FeatureCollection', features: [...preview.map((f) => ({ type: 'Feature' as const, geometry: f.geometry, properties: {} })), ...dots] };
}

// ── Undo and redo ──

/** Steps back and forward through the lists of features. */
export interface DrawHistory {
  readonly past: readonly (readonly DrawFeature[])[];
  readonly future: readonly (readonly DrawFeature[])[];
}
export const NO_DRAW_HISTORY: DrawHistory = { past: [], future: [] };
/** The most steps kept. */
export const MAX_DRAW_HISTORY = 100;

export const drawHistory = {
  /** `next` replaces `present`: one step on the undo stack, redo is gone. */
  commit(state: DrawHistory, present: readonly DrawFeature[], next: readonly DrawFeature[]): { readonly state: DrawHistory; readonly present: readonly DrawFeature[] } {
    return { state: { past: [...state.past, present].slice(-MAX_DRAW_HISTORY), future: [] }, present: next };
  },
  undo(state: DrawHistory, present: readonly DrawFeature[]): { readonly state: DrawHistory; readonly present: readonly DrawFeature[] } {
    const last = state.past.at(-1);
    return last ? { state: { past: state.past.slice(0, -1), future: [present, ...state.future] }, present: last } : { state, present };
  },
  redo(state: DrawHistory, present: readonly DrawFeature[]): { readonly state: DrawHistory; readonly present: readonly DrawFeature[] } {
    const [next, ...rest] = state.future;
    return next ? { state: { past: [...state.past, present], future: rest }, present: next } : { state, present };
  },
};

// ── Snapping ──

/** The places a new point can snap to: vertices, and the sides between them. */
export interface SnapTargets {
  readonly vertices: readonly LngLat[];
  readonly sides: readonly (readonly [LngLat, LngLat])[];
}

/** The vertices and sides of some GeoJSON (a feature collection, features or a geometry), skipping the feature `exclude`. */
export function snapTargetsOf(source: FeatureCollection | readonly Feature[] | null | undefined, exclude: string | null = null): SnapTargets {
  const vertices: LngLat[] = [];
  const sides: (readonly [LngLat, LngLat])[] = [];
  const features = !source ? [] : Array.isArray(source) ? (source as readonly Feature[]) : (source as FeatureCollection).features;
  const ring = (coordinates: readonly (readonly number[])[], closed: boolean): void => {
    const points = coordinates.map((p): LngLat => [p[0], p[1]]);
    const count = closed ? points.length - 1 : points.length;
    vertices.push(...points.slice(0, count));
    for (let i = 0; i + 1 < points.length; i += 1) sides.push([points[i], points[i + 1]]);
  };
  for (const feature of features) {
    if (exclude !== null && String(feature.id) === exclude) continue;
    const g = feature.geometry;
    if (g.type === 'Point') vertices.push([g.coordinates[0], g.coordinates[1]]);
    else if (g.type === 'MultiPoint') for (const p of g.coordinates) vertices.push([p[0], p[1]]);
    else if (g.type === 'LineString') ring(g.coordinates, false);
    else if (g.type === 'MultiLineString') for (const line of g.coordinates) ring(line, false);
    else if (g.type === 'Polygon') for (const r of g.coordinates) ring(r, true);
    else if (g.type === 'MultiPolygon') for (const polygon of g.coordinates) for (const r of polygon) ring(r, true);
  }
  return { vertices, sides };
}

/** Maps a position to screen pixels and back. */
export interface SnapProjection {
  project(at: LngLat): { readonly x: number; readonly y: number };
  unproject(point: { readonly x: number; readonly y: number }): LngLat;
}

/**
 * Where `at` snaps: to the nearest vertex within `radius` pixels, else to the nearest point on a
 * side within `radius`, else it stays. `snapped` says which.
 */
export function snapPoint(at: LngLat, targets: SnapTargets, projection: SnapProjection, radius: number): { readonly at: LngLat; readonly snapped: 'vertex' | 'side' | null } {
  if (radius <= 0) return { at, snapped: null };
  const here = projection.project(at);
  let best: { readonly at: LngLat; readonly distance: number } | null = null;
  for (const vertex of targets.vertices) {
    const p = projection.project(vertex);
    const distance = Math.hypot(p.x - here.x, p.y - here.y);
    if (distance <= radius && (!best || distance < best.distance)) best = { at: vertex, distance };
  }
  if (best) return { at: best.at, snapped: 'vertex' };
  for (const [a, b] of targets.sides) {
    const pa = projection.project(a);
    const pb = projection.project(b);
    const dx = pb.x - pa.x;
    const dy = pb.y - pa.y;
    const length = dx * dx + dy * dy;
    const t = length === 0 ? 0 : Math.min(1, Math.max(0, ((here.x - pa.x) * dx + (here.y - pa.y) * dy) / length));
    const near = { x: pa.x + t * dx, y: pa.y + t * dy };
    const distance = Math.hypot(near.x - here.x, near.y - here.y);
    if (distance <= radius && (!best || distance < best.distance)) best = { at: projection.unproject(near), distance };
  }
  return best ? { at: best.at, snapped: 'side' } : { at, snapped: null };
}
