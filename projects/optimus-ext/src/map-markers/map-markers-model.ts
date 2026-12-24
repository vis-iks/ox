import type { FeatureCollection, Point } from 'geojson';
import type { LngLat } from 'optimus-ext/geo';
import { type MarkerImageSpec, markerImageId, markerRadius } from 'optimus-ext/maplibre';
import type { ExpressionSpecification, FilterSpecification, GeoJSONSourceSpecification, LayerSpecification } from 'maplibre-gl';

/** How serious a place is: it picks the colour when the item has none of its own. */
export type MapSeverity = 'info' | 'success' | 'warn' | 'danger' | 'secondary';

/** One place on the map. */
export interface MapMarkerItem<T = unknown> {
  /** What a click, the selection and the list report. Unique. */
  readonly id: string;
  /** `[longitude, latitude]`. */
  readonly position: LngLat;
  /** The name: shown under the marker and in the list. */
  readonly label?: string;
  /** An icon name the registry knows (`pi-heart`; `registerMarkerGlyph` adds more); a plain dot without. */
  readonly icon?: string;
  /** Any CSS colour, tokens too. Wins over `severity`. */
  readonly color?: string;
  /** Picks the colour from `severityColors`. */
  readonly severity?: MapSeverity;
  /** Yours: comes back with the item in every output. */
  readonly data?: T;
}

/** The colours of the severities: token variables with the primitive as their fallback, so they follow the preset and still work without it. */
export const SEVERITY_COLORS: Readonly<Record<MapSeverity, string>> = {
  info: 'var(--p-oxmapmarkers-severity-info-color, var(--p-sky-500))',
  success: 'var(--p-oxmapmarkers-severity-success-color, var(--p-green-500))',
  warn: 'var(--p-oxmapmarkers-severity-warn-color, var(--p-amber-500))',
  danger: 'var(--p-oxmapmarkers-severity-danger-color, var(--p-red-500))',
  secondary: 'var(--p-oxmapmarkers-severity-secondary-color, var(--p-surface-500))',
};

/** The colour of an item when it has none: the theme's primary. */
export const MARKER_COLOR = 'var(--p-primary-color)';
/** The ring of the selected or hovered marker. */
export const MARKER_RING = 'var(--p-oxmapmarkers-ring-color, var(--p-primary-color))';

/** An item's colour as CSS: its own, its severity's, else the default. */
export function markerColorOf(item: Pick<MapMarkerItem, 'color' | 'severity'>, severityColors: Readonly<Partial<Record<MapSeverity, string>>> = SEVERITY_COLORS): string {
  return item.color ?? (item.severity ? (severityColors[item.severity] ?? SEVERITY_COLORS[item.severity]) : MARKER_COLOR);
}

/** What `markerFeatures` needs to draw: the shape, and how a CSS colour becomes one a canvas reads. */
export interface MarkerLook {
  readonly shape: 'disc' | 'pin';
  /** Resolves a CSS colour (`resolveCssColor` inside the element). */
  readonly resolve: (css: string) => string;
  readonly severityColors?: Readonly<Partial<Record<MapSeverity, string>>>;
}

/** The image an item is drawn with. */
export function markerSpecOf(item: MapMarkerItem, look: MarkerLook): MarkerImageSpec {
  return { shape: look.shape, icon: item.icon ?? '', text: '', fill: look.resolve(markerColorOf(item, look.severityColors)), stroke: look.resolve('#ffffff'), ink: look.resolve('#ffffff'), halo: false };
}

/** The GeoJSON the markers are drawn from: each point carries its `id`, its `name` and the `image` it asks the map for. */
export function markerFeatures(items: readonly MapMarkerItem[], look: MarkerLook): FeatureCollection<Point, { id: string; name: string; image: string }> {
  // Colours repeat, and resolving one asks the browser.
  const images = new Map<string, string>();
  return {
    type: 'FeatureCollection',
    features: items.map((item) => {
      const key = `${markerColorOf(item, look.severityColors)}|${item.icon ?? ''}`;
      let image = images.get(key);
      if (!image) {
        image = markerImageId(markerSpecOf(item, look));
        images.set(key, image);
      }
      return { type: 'Feature', properties: { id: item.id, name: item.label ?? '', image }, geometry: { type: 'Point', coordinates: [item.position[0], item.position[1]] } };
    }),
  };
}

/** The source: clustered or not. A cluster is a bubble of the points closer than `radius` pixels, up to `maxZoom`. */
export function markerSource(data: FeatureCollection, options: { readonly cluster: boolean; readonly radius: number; readonly maxZoom: number }): GeoJSONSourceSpecification {
  return { type: 'geojson', data, ...(options.cluster ? { cluster: true, clusterRadius: options.radius, clusterMaxZoom: options.maxZoom } : {}) };
}

/** What `markerLayers` draws with. */
export interface MarkerLayerOptions {
  readonly shape: 'disc' | 'pin';
  readonly fill: string;
  readonly stroke: string;
  readonly ink: string;
  readonly ring: string;
  /** Layout and paint of the names under the markers (`markerLabel`), `null` for none, as when the basemap has no `glyphs`. */
  readonly label: Pick<SymbolLayerLike, 'layout' | 'paint'> | null;
  readonly cluster: boolean;
  readonly selected: string | null;
  readonly hovered: string | null;
}

interface SymbolLayerLike {
  readonly layout: Record<string, unknown>;
  readonly paint: Record<string, unknown>;
}

/** The marker whose id `selected` is, as a filter: nothing for `null`. */
export function ringFilter(selected: string | null, hovered: string | null): FilterSpecification {
  const ids = [selected, hovered].filter((id): id is string => id !== null);
  return ['in', ['get', 'id'], ['literal', ids]] as unknown as FilterSpecification;
}

/** The selected marker, for the layer that draws it once more over its neighbours. */
export function selectedFilter(selected: string | null): FilterSpecification {
  return ['==', ['get', 'id'], selected ?? ''] as unknown as FilterSpecification;
}

/** The ring's width: the selected marker's is the strongest. */
export function ringWidth(selected: string | null): ExpressionSpecification {
  return ['case', ['==', ['get', 'id'], selected ?? ''], 3, 2] as unknown as ExpressionSpecification;
}

/** The layers of the markers: a ring under the selected and hovered one, the clusters, the markers with their names, and the selected one again on top. */
export function markerLayers(id: string, options: MarkerLayerOptions): readonly LayerSpecification[] {
  const pin = options.shape === 'pin';
  const clusterImage = ['concat', 'ox-marker|cluster||', ['to-string', ['get', 'point_count']], `|${options.fill}|${options.stroke}|${options.ink}|`] as unknown as ExpressionSpecification;
  const layers: LayerSpecification[] = [
    {
      id: `${id}-ring`,
      type: 'circle',
      source: id,
      filter: ringFilter(options.selected, options.hovered),
      paint: {
        'circle-radius': pin ? 17 : markerRadius({ shape: 'disc', text: '' }) + 5,
        'circle-color': 'rgba(0, 0, 0, 0)',
        'circle-stroke-width': ringWidth(options.selected),
        'circle-stroke-color': options.ring,
        // A pin's head is above its point.
        ...(pin ? { 'circle-translate': [0, -18] } : {}),
      },
    },
  ];
  if (options.cluster) {
    layers.push({
      id: `${id}-clusters`,
      type: 'symbol',
      source: id,
      filter: ['has', 'point_count'],
      layout: { 'icon-image': clusterImage, 'icon-allow-overlap': true, 'icon-ignore-placement': true },
    });
  }
  const points: LayerSpecification = {
    id: `${id}-points`,
    type: 'symbol',
    source: id,
    filter: ['!', ['has', 'point_count']],
    layout: {
      'icon-image': ['get', 'image'],
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
      ...(pin ? { 'icon-anchor': 'bottom' } : {}),
      ...(options.label?.layout ?? { 'text-field': '' }),
    } as never,
    paint: (options.label?.paint ?? {}) as never,
  };
  layers.push(points, { ...points, id: `${id}-selected`, filter: selectedFilter(options.selected) });
  return layers;
}

/** The ids of the layers `markerLayers` makes. */
export function markerLayerIds(id: string): readonly string[] {
  return [`${id}-ring`, `${id}-clusters`, `${id}-points`, `${id}-selected`];
}
