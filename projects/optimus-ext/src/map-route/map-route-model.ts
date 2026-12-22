import type { Feature, FeatureCollection, LineString, Point } from 'geojson';
import {
  type LngLat,
  type XY,
  indexPath,
  nearestOnSegment,
  pathLength,
  sliceAlong,
  sliceFrom,
} from 'optimus-ext/geo';
import { markerImageId } from 'optimus-ext/maplibre';
import type { ExpressionSpecification, FilterSpecification, LayerSpecification } from 'maplibre-gl';

/** One way from A to B. */
export interface MapRouteItem<T = unknown> {
  /** What a click and the selection report. Unique. */
  readonly id: string;
  /** The line, `[longitude, latitude]` points in the order it is driven. */
  readonly path: readonly LngLat[];
  /** Its name in the list in the page (`Fastest`); `Route 2` without. */
  readonly label?: string;
  /** Any CSS colour, tokens too, for this route when it is the chosen one. */
  readonly color?: string;
  /** Yours: comes back with the route in every output. */
  readonly data?: T;
}

/** A place on the way. */
export interface MapRouteStop<T = unknown> {
  /** What a click and a move report. Unique. */
  readonly id: string;
  readonly position: LngLat;
  /** Its name in the list in the page. */
  readonly label?: string;
  /** An icon name the registry knows (`registerMarkerGlyph`), shown instead of its number. */
  readonly icon?: string;
  /** Any CSS colour, tokens too; the route's by default. */
  readonly color?: string;
  readonly data?: T;
}

/** The stretch of the chosen route between two stops. */
export interface MapRouteLeg {
  /** 0 for the stretch from the first stop to the second. */
  readonly index: number;
  readonly from: MapRouteStop;
  readonly to: MapRouteStop;
  /** Metres along the road. */
  readonly distance: number;
  readonly path: readonly LngLat[];
}

/** The chosen route: the colour of the theme's primary, or the `oxmaproute.line.color` token. */
export const ROUTE_COLOR = 'var(--p-oxmaproute-line-color, var(--p-primary-color))';
/** The routes not chosen. */
export const ALTERNATIVE_COLOR = 'var(--p-oxmaproute-alternative-color, var(--p-surface-400))';
/** The edge under every route, which keeps the line apart from the roads of the basemap. */
export const CASING_COLOR = 'var(--p-oxmaproute-casing-color, var(--p-content-background))';

/** How `progress` is counted: a share of the whole route, or metres along it. */
export type MapRouteProgressUnit = 'fraction' | 'metres';

/** The share (0–1) of `path` that `progress` is, `0` for none. Metres are along the road. */
export function progressFraction(path: readonly LngLat[], progress: number | null, unit: MapRouteProgressUnit): number {
  if (!progress || progress <= 0 || path.length < 2) return 0;
  const share = unit === 'metres' ? progress / (indexPath(path).total || Infinity) : progress;
  return Math.min(1, Math.max(0, share));
}

/** The route cut at `progress`: what is done and what is left; `done` is `null` before the start. */
export function splitRoute(path: readonly LngLat[], progress: number | null, unit: MapRouteProgressUnit): { readonly done: LngLat[] | null; readonly rest: LngLat[] } {
  const share = progressFraction(path, progress, unit);
  if (share <= 0) return { done: null, rest: [...path] };
  const indexed = indexPath(path);
  return { done: sliceAlong(indexed, share), rest: sliceFrom(indexed, share) };
}

/** Where on the path each position is: the nearest point, never behind the one before, so a road that passes a spot twice is cut in order. */
export function locateStops(path: readonly LngLat[], positions: readonly LngLat[]): readonly { readonly segment: number; readonly point: LngLat }[] {
  if (path.length < 2) return [];
  const k = Math.cos((path[0][1] * Math.PI) / 180);
  const flat = path.map((p): XY => [p[0] * k, p[1]]);
  let from = 0;
  return positions.map((position) => {
    const p: XY = [position[0] * k, position[1]];
    let best = { segment: from, point: flat[from], distance: Infinity };
    for (let i = from; i < flat.length - 1; i += 1) {
      const hit = nearestOnSegment(p, flat[i], flat[i + 1]);
      if (hit.distance < best.distance) best = { segment: i, point: hit.point, distance: hit.distance };
    }
    from = best.segment;
    return { segment: best.segment, point: [best.point[0] / k, best.point[1]] as LngLat };
  });
}

/** The legs of a route: the stretch of the path between each two stops, in order. */
export function legSlices(path: readonly LngLat[], stops: readonly MapRouteStop[]): readonly MapRouteLeg[] {
  if (stops.length < 2) return [];
  const where = locateStops(path, stops.map((stop) => stop.position));
  if (where.length < stops.length) return [];
  return stops.slice(1).map((to, i) => {
    const a = where[i];
    const b = where[i + 1];
    const slice: LngLat[] = [a.point, ...path.slice(a.segment + 1, b.segment + 1), b.point];
    return { index: i, from: stops[i], to, distance: pathLength(slice), path: slice };
  });
}

/** How the features are coloured: a CSS colour becomes one the canvas reads. */
export interface RouteLook {
  readonly resolve: (css: string) => string;
}

/** The features of the line source: every route (`route`, for the edge and the alternatives), and for the chosen one its `done` and `rest` parts and its `leg`s. */
export function routeFeatures(
  routes: readonly MapRouteItem[],
  selectedId: string | null,
  options: { readonly progress: number | null; readonly unit: MapRouteProgressUnit; readonly legs: readonly MapRouteLeg[]; readonly look: RouteLook },
): FeatureCollection<LineString> {
  const features: Feature<LineString>[] = [];
  const line = (coordinates: readonly LngLat[], properties: Record<string, unknown>): void => {
    if (coordinates.length >= 2) features.push({ type: 'Feature', properties, geometry: { type: 'LineString', coordinates: coordinates.map((p) => [p[0], p[1]]) } });
  };
  const color = (route: MapRouteItem): string => options.look.resolve(route.color ?? ROUTE_COLOR);
  for (const route of routes) {
    const selected = route.id === selectedId;
    line(route.path, { kind: 'route', routeId: route.id, selected, color: color(route) });
    if (!selected) continue;
    const { done, rest } = splitRoute(route.path, options.progress, options.unit);
    if (done) line(done, { kind: 'done', routeId: route.id, selected, color: color(route) });
    line(rest, { kind: 'rest', routeId: route.id, selected, color: color(route) });
  }
  for (const leg of options.legs) line(leg.path, { kind: 'leg', index: leg.index, color: options.look.resolve(routes.find((route) => route.id === selectedId)?.color ?? ROUTE_COLOR) });
  return { type: 'FeatureCollection', features };
}

/** The features of the stops' source: each carries its `id`, its place in the trip and the `image` it asks the map for. */
export function stopFeatures(stops: readonly MapRouteStop[], options: { readonly numbered: boolean; readonly color: string; readonly look: RouteLook }): FeatureCollection<Point, { id: string; index: number; image: string }> {
  const ink = options.look.resolve('#ffffff');
  return {
    type: 'FeatureCollection',
    features: stops.map((stop, index) => ({
      type: 'Feature',
      properties: {
        id: stop.id,
        index,
        image: markerImageId({
          shape: 'disc',
          icon: stop.icon ?? '',
          text: options.numbered ? String(index + 1) : '',
          fill: options.look.resolve(stop.color ?? options.color),
          stroke: ink,
          ink,
          halo: false,
        }),
      },
      geometry: { type: 'Point', coordinates: [stop.position[0], stop.position[1]] },
    })),
  };
}

/** What `routeLayers` draws with: colours already resolved. */
export interface RouteLayerOptions {
  readonly alternative: string;
  readonly casing: string;
  /** The arrow's image id, `null` for no arrows. */
  readonly arrow: string | null;
  /** The leg under the pointer. */
  readonly hoveredLeg: number | null;
  /** How pale the done part is, 0 to 1. */
  readonly doneOpacity: number;
}

const WIDTH = ['interpolate', ['linear'], ['zoom'], 8, 3, 14, 6, 18, 10] as unknown as ExpressionSpecification;
const CASING_WIDTH = ['interpolate', ['linear'], ['zoom'], 8, 6, 14, 10, 18, 15] as unknown as ExpressionSpecification;
const HIGHLIGHT_WIDTH = ['interpolate', ['linear'], ['zoom'], 8, 8, 14, 13, 18, 20] as unknown as ExpressionSpecification;

/** A filter on the kind of feature (and on more). */
function kind(name: string, ...more: unknown[]): FilterSpecification {
  return ['all', ['==', ['get', 'kind'], name], ...more] as unknown as FilterSpecification;
}

const own = ['coalesce', ['get', 'color'], '#000'] as unknown as ExpressionSpecification;

/** The ids of the layers `routeLayers` makes, bottom to top. */
export function routeLayerIds(id: string): readonly string[] {
  return [`${id}-casing`, `${id}-alt`, `${id}-leg`, `${id}-rest`, `${id}-done`, `${id}-arrows`, `${id}-leg-hit`];
}

/** The layers of the routes: an edge under all, the alternatives, the hovered leg, the chosen route's rest and done parts, the arrows, an invisible wide line for hovering the legs. */
export function routeLayers(id: string, options: RouteLayerOptions): readonly LayerSpecification[] {
  const layout = { 'line-cap': 'round', 'line-join': 'round' } as const;
  const layers: LayerSpecification[] = [
    { id: `${id}-casing`, type: 'line', source: id, filter: kind('route'), layout, paint: { 'line-color': options.casing, 'line-width': CASING_WIDTH, 'line-opacity': 0.9 } },
    { id: `${id}-alt`, type: 'line', source: id, filter: kind('route', ['!', ['get', 'selected']]), layout, paint: { 'line-color': options.alternative, 'line-width': WIDTH, 'line-opacity': 0.9 } },
    { id: `${id}-leg`, type: 'line', source: id, filter: kind('leg', ['==', ['get', 'index'], options.hoveredLeg ?? -1]), layout, paint: { 'line-color': own, 'line-width': HIGHLIGHT_WIDTH, 'line-opacity': 0.35 } },
    { id: `${id}-rest`, type: 'line', source: id, filter: kind('rest'), layout, paint: { 'line-color': own, 'line-width': WIDTH } },
    { id: `${id}-done`, type: 'line', source: id, filter: kind('done'), layout, paint: { 'line-color': own, 'line-width': WIDTH, 'line-opacity': options.doneOpacity } },
  ];
  layers.push({
    id: `${id}-arrows`,
    type: 'symbol',
    source: id,
    filter: kind('route', ['get', 'selected']),
    layout: {
      visibility: options.arrow ? 'visible' : 'none',
      'symbol-placement': 'line',
      'symbol-spacing': 90,
      'icon-image': options.arrow ?? '',
      'icon-rotation-alignment': 'map',
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
    },
  });
  layers.push({ id: `${id}-leg-hit`, type: 'line', source: id, filter: kind('leg'), layout, paint: { 'line-color': '#000', 'line-width': 16, 'line-opacity': 0 } });
  return layers;
}

/** The stops' layer: every stop, the icon or number on a disc, over the line. */
export function stopLayer(id: string): LayerSpecification {
  return {
    id: `${id}-stops`,
    type: 'symbol',
    source: `${id}-stops`,
    layout: { 'icon-image': ['get', 'image'], 'icon-allow-overlap': true, 'icon-ignore-placement': true },
  } as LayerSpecification;
}
