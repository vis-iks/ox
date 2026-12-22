import { type LngLat, type MapCamera, formatDms, formatLngLat, scaleBar, scaleBarImperial } from 'optimus-ext/geo';

/** The buttons of `ox-map-controls`, in the order they are drawn. */
export const MAP_CONTROL_KEYS = ['zoomIn', 'zoomOut', 'compass', 'fit', 'locate', 'fullscreen'] as const;
export type MapControlKey = (typeof MAP_CONTROL_KEYS)[number];

/** How the scale is drawn: metres and kilometres, feet and miles, or one bar of each. */
export type ScaleUnits = 'metric' | 'imperial' | 'both';

/** How the readout writes a position: decimal degrees, degrees with minutes and seconds, or your own function. */
export type CoordinateFormat = 'decimal' | 'dms' | ((position: LngLat, camera: MapCamera | null) => string);

/** Zoom "my location" goes to when the map is further out. */
export const LOCATE_ZOOM = 15;

/** The bearing as a whole number of degrees from 0 to 359. */
export function bearingDegrees(bearing: number): number {
  return Math.round(((bearing % 360) + 360) % 360) % 360;
}

/** One bar of the scale, ready to draw. */
export interface ScaleBarView {
  readonly px: number;
  /** `500 m`, `2 km`, `200 ft`, `5 mi`. */
  readonly label: string;
}

/** A distance and its unit: `500 m`, `2 km` (a thousand and up), `200 ft`, `5 mi`. */
export function scaleLabel(value: number, unit: 'm' | 'km' | 'ft' | 'mi'): string {
  return `${value.toLocaleString('en-US')} ${unit}`;
}

/** The bars for a map at `metresPerPx`, each at most `maxPx` wide; empty when nothing sensible fits. */
export function scaleBars(metresPerPx: number, maxPx: number, units: ScaleUnits): readonly ScaleBarView[] {
  const bars: ScaleBarView[] = [];
  if (units !== 'imperial') {
    const { metres, px } = scaleBar(metresPerPx, maxPx);
    if (metres) bars.push({ px, label: metres >= 1000 ? scaleLabel(metres / 1000, 'km') : scaleLabel(metres, 'm') });
  }
  if (units !== 'metric') {
    const { value, unit, px } = scaleBarImperial(metresPerPx, maxPx);
    if (value) bars.push({ px, label: scaleLabel(value, unit) });
  }
  return bars;
}

/** A position written in `format`; `decimals` is for decimal degrees. */
export function coordinateText(position: LngLat, camera: MapCamera | null, format: CoordinateFormat, decimals: number): string {
  return typeof format === 'function' ? format(position, camera) : format === 'dms' ? formatDms(position) : formatLngLat(position, decimals);
}

/** The zoom "my location" goes to: `wanted`, unless the map is already closer. */
export function locateZoom(current: number | null, wanted: number): number {
  return Math.max(wanted, current ?? 0);
}
