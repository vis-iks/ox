import type { StyleSpecification } from 'maplibre-gl';

/** Raster tiles: one layer, from one server or several. */
export interface RasterTiles {
  /** A `{z}/{x}/{y}` URL template, or several of the same layer on different servers. */
  readonly tiles: string | readonly string[];
  readonly attribution?: string;
  /** CSS pixels of a tile's side; 256 by default. */
  readonly tileSize?: number;
  readonly minZoom?: number;
  /** The deepest zoom that has tiles; further in they are scaled up. */
  readonly maxZoom?: number;
  /** `tms` counts rows from the bottom. */
  readonly scheme?: 'xyz' | 'tms';
}

/**
 * What a map is drawn on: a style URL, a style object, raster tiles with their settings, or just
 * the tile URLs (one template, or an array of servers with the same tiles).
 */
export type MapBasemap = string | readonly string[] | RasterTiles | StyleSpecification;

/** `tiles` as MapLibre wants them: always an array. */
export function tileUrls(tiles: string | readonly string[]): string[] {
  return typeof tiles === 'string' ? [tiles] : [...tiles];
}

/** Whether a URL is a tile template (`{z}`, `{quadkey}`, `{bbox-epsg-3857}`) and not a style's. */
export function isTileTemplate(url: string): boolean {
  return /\{(z|quadkey|bbox-epsg-3857)\}/.test(url);
}

/** The MapLibre style of raster tiles: one source and one layer, both named `id`. */
export function rasterStyle(raster: RasterTiles, id = 'basemap'): StyleSpecification {
  return {
    version: 8,
    sources: {
      [id]: {
        type: 'raster',
        tiles: tileUrls(raster.tiles),
        tileSize: raster.tileSize ?? 256,
        ...(raster.attribution ? { attribution: raster.attribution } : {}),
        ...(raster.minZoom !== undefined ? { minzoom: raster.minZoom } : {}),
        ...(raster.maxZoom !== undefined ? { maxzoom: raster.maxZoom } : {}),
        ...(raster.scheme ? { scheme: raster.scheme } : {}),
      },
    },
    layers: [{ id, type: 'raster', source: id }],
  };
}

/** What `setStyle` gets for a basemap: a style URL as it is, everything else as a style object. */
export function basemapStyle(basemap: MapBasemap): string | StyleSpecification {
  if (typeof basemap === 'string') return isTileTemplate(basemap) ? rasterStyle({ tiles: basemap }) : basemap;
  if (Array.isArray(basemap)) return rasterStyle({ tiles: basemap as readonly string[] });
  return 'tiles' in basemap ? rasterStyle(basemap) : (basemap as StyleSpecification);
}

/**
 * Which layers and sources of a map's style are the basemap's (everything a vector style URL
 * brought), as opposed to the ones the page added on top. A layer's value is its own
 * `layout.visibility`, so hiding the basemap and showing it again keeps the layers the style itself
 * hides hidden.
 */
export interface BasemapParts {
  readonly layers: ReadonlyMap<string, 'visible' | 'none'>;
  readonly sources: ReadonlySet<string>;
}

export const NO_BASEMAP_PARTS: BasemapParts = { layers: new Map(), sources: new Set() };

/** The layers and sources a (vector) basemap style consists of. */
export function basemapPartsOf(style: StyleSpecification): BasemapParts {
  return {
    layers: new Map(style.layers.map((layer) => [layer.id, layer.layout?.visibility === 'none' ? 'none' : 'visible'] as const)),
    sources: new Set(Object.keys(style.sources)),
  };
}

/**
 * The style a map swaps to when it changes basemap (MapLibre's `setStyle(url, { transformStyle })`):
 * the new basemap's sources, layers, glyphs and sprite, with everything that was not the old
 * basemap's carried over on top, so the page's data layers and every other layer keep their order and their data. `under` names layers of the current style
 * that stay *below* the basemap (a plain ground, seen when the basemap is hidden or
 * fails). Terrain is the page's, so it is kept. A carried-over id the new basemap also uses loses
 * to the basemap's (MapLibre rejects a style with a repeated id): only a
 * page layer that shares a basemap layer's id is dropped, with the layers that drew from a dropped
 * source.
 */
export function swapBasemap(current: StyleSpecification | undefined, next: StyleSpecification, previous: BasemapParts, under: readonly string[] = []): StyleSpecification {
  if (!current) return next;
  const nextLayers = new Set(next.layers.map((layer) => layer.id));
  const sources = { ...next.sources };
  /** Page sources whose id the new basemap took. */
  const lost = new Set<string>();
  for (const [id, source] of Object.entries(current.sources)) {
    if (previous.sources.has(id)) continue;
    if (id in next.sources) lost.add(id);
    else sources[id] = source;
  }
  const carried = current.layers.filter((layer) => !previous.layers.has(layer.id) && !nextLayers.has(layer.id));
  const drawable = carried.filter((layer) => !('source' in layer) || typeof layer.source !== 'string' || (layer.source in sources && !lost.has(layer.source)));
  const below = drawable.filter((layer) => under.includes(layer.id));
  const above = drawable.filter((layer) => !under.includes(layer.id));
  return {
    ...next,
    sources,
    layers: [...below, ...next.layers, ...above],
    ...(current.terrain ? { terrain: current.terrain } : {}),
  };
}
