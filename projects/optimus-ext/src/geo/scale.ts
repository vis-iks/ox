/** Earth's circumference at the equator, metres (Web Mercator). */
const EQUATOR_M = 40_075_016.686;
/** MapLibre's tiles are 512 px at zoom 0. */
const TILE_PX = 512;

/** The longest round distance (1, 2 or 5 × 10ⁿ metres) that fits in `maxPx` at `metresPerPx`. */
export function scaleBar(metresPerPx: number, maxPx: number): { readonly metres: number; readonly px: number } {
  const max = metresPerPx * maxPx;
  if (!(max > 0) || !Number.isFinite(max)) return { metres: 0, px: 0 };
  const power = 10 ** Math.floor(Math.log10(max));
  const step = [5, 2, 1].find((n) => n * power <= max) ?? 1;
  const metres = step * power;
  return { metres, px: Math.round(metres / metresPerPx) };
}

/** Metres one CSS pixel covers at `zoom` and latitude `lat` (Web Mercator, 512 px tiles). */
export function metresPerPixel(zoom: number, lat: number): number {
  return (EQUATOR_M * Math.cos((lat * Math.PI) / 180)) / (TILE_PX * 2 ** zoom);
}

const FEET_PER_METRE = 3.280839895;
const FEET_PER_MILE = 5280;

/** A scale bar in feet or miles. */
export interface ImperialBar {
  /** The distance the bar stands for, in `unit`. */
  readonly value: number;
  readonly unit: 'ft' | 'mi';
  /** The bar's length, CSS px. */
  readonly px: number;
}

/** The longest round distance (1, 2 or 5 × 10ⁿ feet, or miles from a mile up) that fits in `maxPx` at `metresPerPx`. */
export function scaleBarImperial(metresPerPx: number, maxPx: number): ImperialBar {
  const max = metresPerPx * maxPx * FEET_PER_METRE;
  if (!(max > 0) || !Number.isFinite(max)) return { value: 0, unit: 'ft', px: 0 };
  const unit = max >= FEET_PER_MILE ? 'mi' : 'ft';
  const room = unit === 'mi' ? max / FEET_PER_MILE : max;
  const power = 10 ** Math.floor(Math.log10(room));
  const value = (([5, 2, 1].find((n) => n * power <= room) ?? 1) * power);
  const feet = unit === 'mi' ? value * FEET_PER_MILE : value;
  return { value, unit, px: Math.round(feet / FEET_PER_METRE / metresPerPx) };
}
