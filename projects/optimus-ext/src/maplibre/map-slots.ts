import type { LayerSpecification, Map as MapLibreMap } from 'maplibre-gl';

/**
 * Where a layer sits on the map, bottom to top: under the basemap's labels
 * (rasters), areas, lines, markers, and what is selected or being
 * drawn on top. Areas stay under lines under markers whatever order the features were switched
 * on in, and after a reload or a basemap swap.
 */
export const MAP_SLOTS = ['below-labels', 'areas', 'lines', 'markers', 'selection'] as const;
export type MapSlot = (typeof MAP_SLOTS)[number];

/** A layer's place in its slot when it names none: lower is further down. */
export const DEFAULT_RANK = 100;

/** The metadata keys a slotted layer carries (MapLibre keeps `metadata` with the layer). */
const SLOT_KEY = 'ox:slot';
const RANK_KEY = 'ox:rank';
const MARKER_KEY = 'ox:slot-marker';

/** The invisible layer that marks the top of a slot. */
export function slotMarkerId(slot: MapSlot): string {
  return `ox-slot-${slot}`;
}

function metadataOf(layer: { readonly metadata?: unknown }): Readonly<Record<string, unknown>> {
  return layer.metadata && typeof layer.metadata === 'object' ? (layer.metadata as Record<string, unknown>) : {};
}

/** The slot a layer of the style sits in (a marker too), or `null`: the basemap's, or a layer added without one. */
export function slotOf(layer: { readonly metadata?: unknown }): MapSlot | null {
  const slot = metadataOf(layer)[SLOT_KEY];
  return (MAP_SLOTS as readonly unknown[]).includes(slot) ? (slot as MapSlot) : null;
}

function styleLayers(map: MapLibreMap): readonly LayerSpecification[] {
  return map.getStyle()?.layers ?? [];
}

/** The basemap's first label layer: what `below-labels` stays under. */
function firstLabel(layers: readonly LayerSpecification[]): LayerSpecification | undefined {
  return layers.find((layer) => layer.type === 'symbol' && !slotOf(layer));
}

/**
 * Adds the slots' markers that are missing: `below-labels` just under the basemap's first label
 * layer (on top when it has none), the others on top, in order. A basemap swap carries the
 * markers over on top of the new basemap, so `below-labels` (with its layers) goes back under the
 * labels. `addToSlot` and `drawOnMap` call it; may throw while the style loads.
 */
export function ensureSlots(map: MapLibreMap): void {
  for (const slot of MAP_SLOTS) {
    const id = slotMarkerId(slot);
    if (map.getLayer(id)) continue;
    const before = slot === 'below-labels' ? firstLabel(styleLayers(map))?.id : undefined;
    map.addLayer({ id, type: 'background', layout: { visibility: 'none' }, metadata: { [SLOT_KEY]: slot, [MARKER_KEY]: true } }, before);
  }
  const layers = styleLayers(map);
  const label = firstLabel(layers);
  const marker = layers.findIndex((layer) => layer.id === slotMarkerId('below-labels'));
  if (!label || marker < layers.indexOf(label)) return;
  for (const layer of layers.filter((one) => slotOf(one) === 'below-labels')) map.moveLayer(layer.id, label.id);
}

/**
 * Adds a layer in its slot: under the slot's marker, above the slot's layers with
 * a lower `rank` (default 100) and below those with a higher one; equal ranks go by layer id. A
 * feature with several layers in one slot ranks them in the order it wants them (`10`, `10.1`).
 */
export function addToSlot(map: MapLibreMap, slot: MapSlot, layer: LayerSpecification, options: { readonly rank?: number } = {}): void {
  ensureSlots(map);
  const rank = options.rank ?? DEFAULT_RANK;
  const before = styleLayers(map).find((other) => {
    const meta = metadataOf(other);
    if (meta[SLOT_KEY] !== slot) return false;
    if (meta[MARKER_KEY]) return true;
    const theirs = typeof meta[RANK_KEY] === 'number' ? meta[RANK_KEY] : DEFAULT_RANK;
    return theirs > rank || (theirs === rank && other.id > layer.id);
  });
  map.addLayer({ ...layer, metadata: { ...metadataOf(layer), [SLOT_KEY]: slot, [RANK_KEY]: rank } } as LayerSpecification, before?.id);
}
