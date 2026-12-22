import type { LngLat } from 'optimus-ext/geo';
import { type MapBasemap, isTileTemplate, tileUrls } from 'optimus-ext/maplibre';

/** One basemap the switch offers. */
export interface MapBasemapOption<T extends string = string> {
  readonly value: T;
  /** Already translated. */
  readonly label: string;
  /** What is drawn on the map when this one is chosen: a style URL, tile URL(s), a style object. `onChange` carries the option, so a page can also decide by `value`. */
  readonly basemap?: MapBasemap | null;
  /** A picture of it (a tile, an object URL). Without one, a tile basemap draws one of its own tiles and any other a plain swatch. */
  readonly thumbnail?: string | null;
  /** The thumbnail is a street map drawn in a muted tone (greyed, inverted when dark), so the switch does not shout. */
  readonly toned?: boolean;
}

/** How the choice is offered: `toggle` swaps to the other basemap in one press, `menu` is a list and `panel` a grid of thumbnails, both from a button showing the current one. `auto` is a toggle for two, a panel for more. */
export type BasemapSwitchLayout = 'auto' | 'toggle' | 'menu' | 'panel';

/** The layout `auto` and the option count come to; `none` when there is nothing to choose. */
export function resolveLayout(layout: BasemapSwitchLayout, count: number): 'none' | 'toggle' | 'menu' | 'panel' {
  if (count < 2) return 'none';
  return layout === 'auto' ? (count === 2 ? 'toggle' : 'panel') : layout;
}

/** What a press on the toggle goes to: the basemap used before if it is still offered, else the first other one. */
export function nextOption<T extends string>(options: readonly MapBasemapOption<T>[], current: T | null, previous: T | null): MapBasemapOption<T> | null {
  return options.find((option) => option.value === previous && option.value !== current) ?? options.find((option) => option.value !== current) ?? null;
}

/** The basemap of the option `value` names, `null` for none or an option without one. */
export function basemapOf<T extends string>(options: readonly MapBasemapOption<T>[], value: T | null): MapBasemap | null {
  return options.find((option) => option.value === value)?.basemap ?? null;
}

/** The URL of the tile at `zoom` that holds `at`, from a basemap that is tiles; `null` for a style (nothing to fetch without drawing it). */
export function tileThumbnail(basemap: MapBasemap | null | undefined, at: LngLat = [0, 30], zoom = 3): string | null {
  let template: string | undefined;
  let tms = false;
  if (typeof basemap === 'string') template = isTileTemplate(basemap) ? basemap : undefined;
  else if (Array.isArray(basemap)) template = (basemap as readonly string[])[0];
  else if (basemap && 'tiles' in basemap) {
    template = tileUrls(basemap.tiles)[0];
    tms = basemap.scheme === 'tms';
  }
  if (!template) return null;
  const n = 2 ** zoom;
  const latitude = (Math.max(-85.0511, Math.min(85.0511, at[1])) * Math.PI) / 180;
  const x = Math.min(n - 1, Math.max(0, Math.floor(((at[0] + 180) / 360) * n)));
  const row = Math.min(n - 1, Math.max(0, Math.floor(((1 - Math.log(Math.tan(latitude) + 1 / Math.cos(latitude)) / Math.PI) / 2) * n)));
  const url = template
    .replace('{z}', String(zoom))
    .replace('{x}', String(x))
    .replace('{y}', String(tms ? n - 1 - row : row))
    .replace('{-y}', String(n - 1 - row))
    .replace('{s}', 'a');
  return url.includes('{') ? null : url;
}
