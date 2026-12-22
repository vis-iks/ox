import { type MapBasemap, basemapStyle } from 'optimus-ext/maplibre';
import type { StyleSpecification } from 'maplibre-gl';

/**
 * One side of the compare: what it draws (a basemap: a style URL, tile URLs, raster settings or a
 * style object), or (`clear`, or no basemap) nothing, so what lies under the swipe shows through
 * (the page's own `ox-map`, with its layers).
 */
export interface SwipeSide {
  /** What this side is drawn on; leave it out for a clear side. */
  readonly basemap?: MapBasemap | null;
  /** Draws nothing on this side: the page's own map under the swipe shows through. */
  readonly clear?: boolean;
  /** Shown in the corner of the side, already translated. */
  readonly label?: string;
}

/** A side with nothing on it. */
export const CLEAR_SIDE: SwipeSide = { clear: true };

/** A style with no layers. */
const EMPTY_STYLE: StyleSpecification = { version: 8, sources: {}, layers: [] };

/** Whether a side draws nothing. */
export function isClear(side: SwipeSide): boolean {
  return !!side.clear || !side.basemap;
}

/** What MapLibre is given for a side: its basemap's style, or an empty one. */
export function sideStyle(side: SwipeSide): string | StyleSpecification {
  return isClear(side) ? EMPTY_STYLE : basemapStyle(side.basemap as MapBasemap);
}

/** Whether two sides draw the same (a label change alone does not reload the map). */
export function sameSide(a: SwipeSide, b: SwipeSide): boolean {
  return isClear(a) === isClear(b) && (isClear(a) || JSON.stringify(a.basemap) === JSON.stringify(b.basemap));
}

/** A divider position kept between 0 and 100 (% from the left). */
export function clampSplit(value: number): number {
  return Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 50;
}

/** Where the divider is for a pointer at `clientX` over a box: % from the left. */
export function splitAt(clientX: number, box: { readonly left: number; readonly width: number }): number {
  return box.width > 0 ? clampSplit(((clientX - box.left) / box.width) * 100) : 50;
}

/** The divider after a key: arrows step 2 (10 with Shift), Home and End go to the edges; `null` for any other key. */
export function splitAfterKey(key: string, shift: boolean, split: number): number | null {
  const step = shift ? 10 : 2;
  if (key === 'ArrowLeft' || key === 'ArrowDown') return clampSplit(split - step);
  if (key === 'ArrowRight' || key === 'ArrowUp') return clampSplit(split + step);
  if (key === 'Home') return 0;
  if (key === 'End') return 100;
  return null;
}
