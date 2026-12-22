import type { LngLat } from './geo';
import type { MapFrame, MapInset } from './map-controller';

/**
 * Fitting a stored camera (a scene, a bookmark, a story step) into a map part of which is covered —
 * a text card on one edge, a floating bar on another — so that what the author framed reads the
 * same on any screen. Pure Web Mercator maths (MapLibre's 512 px tiles), no `maplibre-gl` import,
 * so it is testable with plain Vitest; the result goes to `MapLibreController.frameCamera`
 * together with the same inset.
 *
 * ```ts
 * const size = { width: host.clientWidth, height: host.clientHeight };
 * const inset = insetFor(size, [{ edge: 'left', size: card.offsetWidth }, { edge: 'bottom', size: 56 }], 24);
 * controller.frameCamera(fitCamera(stored, size, inset), { inset });
 * ```
 */

/** A camera as it is stored: centre and zoom, and the area it showed (which wins when set). */
export interface StoredCamera {
  readonly center: readonly number[];
  readonly zoom: number;
  readonly bearing?: number | null;
  readonly pitch?: number | null;
  /** `[[west, south], [east, north]]` (any two opposite corners). */
  readonly bounds?: readonly (readonly number[])[] | null;
}

/** A map's size in CSS px. */
export interface MapSize {
  readonly width: number;
  readonly height: number;
}

/** An edge of the map that something (a text card, a bar) covers, and how deep, in px. */
export interface MapCover {
  readonly edge: 'top' | 'bottom' | 'left' | 'right';
  readonly size: number;
}

const TILE = 512;
const MAX_ZOOM = 20;
/** By default never so much is covered that less than a quarter of the map is left to fit into. */
const FREE_SHARE = 0.25;
const NO_INSET: MapInset = { top: 0, right: 0, bottom: 0, left: 0 };

const mercatorX = (lon: number): number => (lon + 180) / 360;
const mercatorY = (lat: number): number => {
  const clamped = Math.max(-85.0511, Math.min(85.0511, lat));
  return 0.5 - Math.log(Math.tan(Math.PI / 4 + (clamped * Math.PI) / 360)) / (2 * Math.PI);
};
const lonOf = (x: number): number => x * 360 - 180;
const latOf = (y: number): number => (360 / Math.PI) * Math.atan(Math.exp((0.5 - y) * 2 * Math.PI)) - 90;

/**
 * The pixels to keep free around a fitted area: the deepest cover on each edge plus `margin`, and
 * never so much that less than `minFreeShare` (0.25) of the map is left in either direction —
 * on a phone a tall card then shares the room rather than leaving a sliver.
 */
export function insetFor(size: MapSize, covers: readonly MapCover[], margin = 0, minFreeShare = FREE_SHARE): MapInset {
  const deepest = (edge: MapCover['edge']): number => covers.filter((cover) => cover.edge === edge).reduce((most, cover) => Math.max(most, cover.size), 0);
  const room = (extent: number, a: number, b: number): [number, number] => {
    const total = a + b + 2 * margin;
    const allowed = extent * (1 - minFreeShare);
    if (total <= allowed || total <= 0) return [a + margin, b + margin];
    const scale = allowed / total;
    return [(a + margin) * scale, (b + margin) * scale];
  };
  const [top, bottom] = room(size.height, deepest('top'), deepest('bottom'));
  const [left, right] = room(size.width, deepest('left'), deepest('right'));
  return { top: Math.round(top), bottom: Math.round(bottom), left: Math.round(left), right: Math.round(right) };
}

/**
 * A stored camera fitted into a map of `size` whose `inset` is covered: the area it showed (its
 * bounds) is scaled to fill the free part, whatever the map's aspect ratio; a camera without bounds
 * keeps its centre and zoom. Pass the result to `frameCamera` with the same `inset`, which moves
 * the centre into the free part.
 */
export function fitCamera(camera: StoredCamera, size: MapSize, inset: MapInset = NO_INSET): MapFrame {
  const base = { bearing: camera.bearing ?? 0, pitch: camera.pitch ?? 0 };
  const center: LngLat = [camera.center[0], camera.center[1]];
  const bounds = camera.bounds;
  if (!bounds || bounds.length < 2) return { ...base, center, zoom: camera.zoom };
  const west = mercatorX(Math.min(bounds[0][0], bounds[1][0]));
  const east = mercatorX(Math.max(bounds[0][0], bounds[1][0]));
  const north = mercatorY(Math.max(bounds[0][1], bounds[1][1]));
  const south = mercatorY(Math.min(bounds[0][1], bounds[1][1]));
  const width = size.width - inset.left - inset.right;
  const height = size.height - inset.top - inset.bottom;
  const dx = east - west;
  const dy = south - north;
  if (width <= 0 || height <= 0 || dx <= 0 || dy <= 0) return { ...base, center, zoom: camera.zoom };
  const zoom = Math.min(MAX_ZOOM, Math.log2(Math.min(width / (TILE * dx), height / (TILE * dy))));
  return { ...base, center: [lonOf((west + east) / 2), latOf((north + south) / 2)], zoom };
}

/**
 * The area a map of `size` shows at `center`/`zoom` inside its free part (what `inset` leaves):
 * what to store when capturing a camera, so that `fitCamera` with the same inset gives the view back.
 */
export function visibleBounds(center: readonly number[], zoom: number, size: MapSize, inset: MapInset = NO_INSET): readonly [LngLat, LngLat] {
  const world = TILE * 2 ** zoom;
  // The free part's middle sits off the map's by half the difference of the insets.
  const cx = mercatorX(center[0]) + (inset.left - inset.right) / 2 / world;
  const cy = mercatorY(center[1]) + (inset.top - inset.bottom) / 2 / world;
  const hx = (size.width - inset.left - inset.right) / 2 / world;
  const hy = (size.height - inset.top - inset.bottom) / 2 / world;
  return [
    [lonOf(cx - hx), latOf(cy + hy)],
    [lonOf(cx + hx), latOf(cy - hy)],
  ];
}

/** The part of a box the maths needs (a `DOMRect`). */
export interface Box {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
}

/**
 * The inset that keeps a framed area clear of what floats over the map: each overlay counts on the
 * edge it is pinned to, as deep as it reaches into the map from there, plus `margin`. An overlay
 * that does not overlap the map (the desktop sidebar, which sits beside it) or is not drawn counts
 * for nothing.
 */
export function coverInsetOf(map: Box, covers: readonly { readonly edge: MapCover['edge']; readonly box: Box }[], margin = 48): MapInset {
  const size = { width: map.right - map.left, height: map.bottom - map.top };
  const depths = covers.flatMap(({ edge, box }): MapCover[] => {
    const overlaps = box.right > box.left && box.bottom > box.top && box.left < map.right && box.right > map.left && box.top < map.bottom && box.bottom > map.top;
    if (!overlaps) return [];
    const depth = { top: box.bottom - map.top, bottom: map.bottom - box.top, left: box.right - map.left, right: map.right - box.left }[edge];
    return [{ edge, size: Math.max(0, depth) }];
  });
  return insetFor(size, depths, margin);
}

