import type { LngLat, MapCamera } from 'optimus-ext/geo';
import type { MapGeoJSONFeature } from 'maplibre-gl';

/** A place on the map the user pointed at, and what is drawn there (topmost first). */
export interface MapPick {
  readonly position: LngLat;
  /** Pixels from the map's top left. */
  readonly point: { readonly x: number; readonly y: number };
  readonly features: readonly MapGeoJSONFeature[];
  readonly originalEvent: Event;
}

/** A camera to show: the centre and zoom, and the turn and tilt when they matter. */
export interface MapView {
  readonly center: LngLat;
  readonly zoom: number;
  readonly bearing?: number;
  readonly pitch?: number;
}

/** A camera rounded to what one can see (about a metre, a hundredth of a zoom level), to compare two or keep one in a URL. */
export function roundView(view: MapView | MapCamera): MapView {
  const round = (value: number, decimals: number): number => Math.round(value * 10 ** decimals) / 10 ** decimals;
  return {
    center: [round(view.center[0], 5), round(view.center[1], 5)],
    zoom: round(view.zoom, 2),
    bearing: round(view.bearing ?? 0, 1),
    pitch: round(view.pitch ?? 0, 1),
  };
}

/** Whether two cameras show the same. */
export function sameView(a: MapView | null, b: MapView | null): boolean {
  return a === b || (!!a && !!b && JSON.stringify(roundView(a)) === JSON.stringify(roundView(b)));
}

/** A touch held this long without moving is a right click, ms. */
export const LONG_PRESS_MS = 600;
