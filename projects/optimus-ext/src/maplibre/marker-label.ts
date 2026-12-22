import { resolveCssColor } from './theme-colors';
import type { ExpressionSpecification, Map as MapLibreMap, SymbolLayerSpecification } from 'maplibre-gl';

/** A label's longest name; a longer one is cut to this many characters, the last an ellipsis. */
export const LABEL_MAX_CHARS = 24;

/**
 * The marker's name as its label: in `lang` where the tiles have one (the basemap's `name:nl`),
 * else its `name`; cut to `LABEL_MAX_CHARS` with an ellipsis, empty without a name.
 */
export function labelName(lang: string | null = null): ExpressionSpecification {
  const name: ExpressionSpecification = ['to-string', ['coalesce', ...(lang ? [['get', `name:${lang}`]] : []), ['get', 'name'], '']];
  return ['case', ['>', ['length', name], LABEL_MAX_CHARS], ['concat', ['slice', name, 0, LABEL_MAX_CHARS - 1], '…'], name];
}

/** The font when the style letters nothing in a font of its own: the common one of vector basemaps. */
const DEFAULT_FONT = ['Noto Sans Regular'];

/** A style layer as `map.getStyle().layers` lists it, as far as its lettering goes. */
interface StyleLayer {
  readonly id: string;
  readonly type: string;
  readonly 'source-layer'?: unknown;
  readonly layout?: unknown;
}

/**
 * The map's label font: the one the basemap letters its own POIs in (its `poi` layer), else its
 * first lettering, else Noto Sans. A font of the basemap's, since its glyphs are the only ones the
 * map can draw.
 */
export function labelFont(layers: readonly StyleLayer[]): string[] {
  const fonts = layers.filter((layer) => layer.type === 'symbol').map((layer) => ({ poi: layer['source-layer'] === 'poi', font: fontOf(layer) }));
  return (fonts.find((each) => each.poi && each.font) ?? fonts.find((each) => each.font))?.font ?? DEFAULT_FONT;
}

/** A layer's `text-font` when it is a plain font stack (not an expression). */
function fontOf(layer: StyleLayer): string[] | null {
  const font = (layer.layout as { readonly 'text-font'?: unknown } | undefined)?.['text-font'];
  return Array.isArray(font) && font.length > 0 && font.every((name) => typeof name === 'string') ? [...font] : null;
}

/** How the map letters a marker's name: its font, and the theme's colours resolved (light or dark). */
export interface LabelLook {
  readonly font: readonly string[];
  readonly color: string;
  readonly halo: string;
}

/**
 * The look now: the basemap's label font, the theme's text colour ringed in its ground colour,
 * as the map's own halo labels are. Read again when the theme flips.
 */
export function labelLook(element: HTMLElement, map: MapLibreMap): LabelLook {
  let layers: readonly StyleLayer[] = [];
  try {
    layers = map.getStyle()?.layers ?? [];
  } catch {
    // No style yet: the default font.
  }
  return {
    font: labelFont(layers),
    color: resolveCssColor(element, 'var(--p-text-color)'),
    halo: resolveCssColor(element, 'var(--p-content-background)'),
  };
}

/** Under the icon: the marker images are 40 px with a 24 px disc in the middle. */
const TEXT_SIZE = 12;
const TEXT_OFFSET: [number, number] = [0, 1.1];
/** The halo: a soft ring, (CSS px). */
const HALO_WIDTH = 1.5;
const HALO_BLUR = 0.5;

/**
 * A marker's name under its icon, for a symbol layer of marker images. `overlap` is the
 * marker's own `icon-allow-overlap`: the label overlaps where the marker does, and elsewhere it is
 * placed with its marker or not at all (neither is optional), so a label never shows alone.
 */
export function markerLabel(
  look: LabelLook,
  overlap: boolean | ExpressionSpecification,
  lang: string | null = null,
): { readonly layout: NonNullable<SymbolLayerSpecification['layout']>; readonly paint: NonNullable<SymbolLayerSpecification['paint']> } {
  return {
    layout: {
      'text-field': labelName(lang),
      'text-font': [...look.font],
      'text-size': TEXT_SIZE,
      'text-anchor': 'top',
      'text-offset': TEXT_OFFSET,
      'text-allow-overlap': overlap,
      'text-ignore-placement': overlap,
      'text-optional': false,
    },
    paint: { 'text-color': look.color, 'text-halo-color': look.halo, 'text-halo-width': HALO_WIDTH, 'text-halo-blur': HALO_BLUR },
  };
}

/** A drawn layer's names in `look` (the theme flipped): its font and colours, in place. */
export function restyleLabel(map: MapLibreMap, layer: string, look: LabelLook): void {
  map.setLayoutProperty(layer, 'text-font', [...look.font]);
  map.setPaintProperty(layer, 'text-color', look.color);
  map.setPaintProperty(layer, 'text-halo-color', look.halo);
}
