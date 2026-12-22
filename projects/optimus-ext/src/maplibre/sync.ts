import type { GeoJSONSource, LayerSpecification, Map as MapLibreMap, RasterTileSource, SourceSpecification } from 'maplibre-gl';
import { type MapSlot, addToSlot } from './map-slots';

/** What each map's sources were last given, to leave an unchanged one alone (setting GeoJSON data draws it all again). */
const given = new WeakMap<MapLibreMap, Map<string, SourceSpecification>>();

/**
 * Puts a source on the map, or updates it: new GeoJSON data or tile URLs are swapped in place, any
 * other change makes it anew (its layers first leave, so add those after it with `syncLayer`).
 */
export function syncSource(map: MapLibreMap, id: string, source: SourceSpecification): void {
  const known = given.get(map) ?? new Map<string, SourceSpecification>();
  given.set(map, known);
  const before = known.get(id);
  known.set(id, source);
  const live = map.getSource(id);
  if (!live || !before) {
    if (!live) map.addSource(id, source);
    else if (source.type === 'geojson') void (live as GeoJSONSource).setData(source.data);
    return;
  }
  const rest = (spec: SourceSpecification): string => JSON.stringify({ ...spec, data: null, tiles: null });
  if (rest(before) !== rest(source)) {
    for (const layer of map.getStyle().layers) if ('source' in layer && layer.source === id) map.removeLayer(layer.id);
    map.removeSource(id);
    map.addSource(id, source);
  } else if (source.type === 'geojson') {
    if ((before as typeof source).data !== source.data) void (live as GeoJSONSource).setData(source.data);
  } else if ('tiles' in source && source.tiles && JSON.stringify((before as typeof source).tiles) !== JSON.stringify(source.tiles)) {
    (live as RasterTileSource).setTiles(source.tiles);
  }
}

/** Puts a layer in its slot (`MAP_SLOTS`), or updates its paint, layout and filter in place. */
export function syncLayer(map: MapLibreMap, layer: LayerSpecification, slot: MapSlot, rank?: number): void {
  if (!map.getLayer(layer.id)) {
    addToSlot(map, slot, layer, { rank });
    return;
  }
  type Paint = Parameters<MapLibreMap['getPaintProperty']>[1];
  type Layout = Parameters<MapLibreMap['getLayoutProperty']>[1];
  const changed = (next: object | undefined, now: (name: string) => unknown): [string, unknown][] =>
    Object.entries(next ?? {}).filter(([name, value]) => JSON.stringify(now(name)) !== JSON.stringify(value));
  for (const [name, value] of changed(layer.paint, (name) => map.getPaintProperty(layer.id, name as Paint))) map.setPaintProperty(layer.id, name as Paint, value as never);
  for (const [name, value] of changed(layer.layout, (name) => map.getLayoutProperty(layer.id, name as Layout))) map.setLayoutProperty(layer.id, name as Layout, value as never);
  if ('filter' in layer && JSON.stringify(map.getFilter(layer.id)) !== JSON.stringify(layer.filter)) map.setFilter(layer.id, layer.filter);
}

/** Takes layers, then sources, off the map; one that is not there is skipped. */
export function removeDrawing(map: MapLibreMap, layers: readonly string[], sources: readonly string[] = []): void {
  for (const id of layers) if (map.getLayer(id)) map.removeLayer(id);
  for (const id of sources) {
    if (map.getSource(id)) map.removeSource(id);
    given.get(map)?.delete(id);
  }
}

let next = 0;
/** An id no other drawing on the page has: `ox-route-3`. */
export function drawingId(kind: string): string {
  next += 1;
  return `ox-${kind}-${next}`;
}
