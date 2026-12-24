import type { MapData } from 'optimus-ext/map-layers';
import type { MapLayerEntry } from 'optimus-ext/map-layer-list';
import { findWays } from './router';
import { STREETS } from './streets';

export type LayerId = 'traffic' | 'transit' | 'cycling' | 'labels';
export const LAYERS: readonly (MapLayerEntry & { readonly id: LayerId })[] = [
  { id: 'labels', label: 'Places', symbol: 'icon', icon: 'pi-map-marker', color: 'var(--p-primary-color)' },
  { id: 'traffic', label: 'Traffic', symbol: 'line', color: 'var(--p-orange-500)', visible: false },
  { id: 'transit', label: 'Trams', symbol: 'line', color: 'var(--p-sky-600)', visible: false },
  { id: 'cycling', label: 'Cycling', symbol: 'line', color: 'var(--p-green-600)', visible: false },
];

/** Lines of their own colour and width as one layer. */
export const linesOf = (list: readonly { readonly id?: string; readonly path: readonly (readonly [number, number])[]; readonly color: string; readonly width: number }[]): MapData => ({
  type: 'FeatureCollection',
  features: list.map(({ id, path, color, width }, index) => ({ type: 'Feature', id: id ?? index, properties: { color, width }, geometry: { type: 'LineString', coordinates: path.map((at) => [...at]) } })),
});

/** How the cars get on, from the hour of the day. Your traffic service goes here. */
export function trafficAt(hour: number): MapData {
  const rush = [7, 8, 9, 16, 17, 18].includes(hour) ? 0.45 : hour > 9 && hour < 20 ? 0.25 : 0.08;
  return linesOf(STREETS.filter((street) => street.kind < 3).map((street, index) => {
    const busy = ((index * 37 + hour * 11) % 100) / 100;
    return { path: street.path, width: street.kind === 1 ? 5 : 3, color: busy < rush * 0.45 ? 'var(--p-red-500)' : busy < rush ? 'var(--p-orange-400)' : 'var(--p-green-500)' };
  }));
}

const TRAMS: readonly { readonly color: string; readonly stops: readonly (readonly [number, number])[] }[] = [
  { color: 'var(--p-sky-600)', stops: [[4.8996, 52.3782], [4.8893, 52.3688], [4.8803, 52.3642], [4.857, 52.3515]] },
  { color: 'var(--p-pink-600)', stops: [[4.8996, 52.3782], [4.893, 52.367], [4.8934, 52.3541], [4.8963, 52.349]] },
  { color: 'var(--p-violet-600)', stops: [[4.858, 52.372], [4.876, 52.3725], [4.889, 52.3735], [4.8996, 52.3782]] },
  { color: 'var(--p-amber-600)', stops: [[4.8803, 52.3642], [4.8985, 52.3599], [4.9172, 52.3618], [4.93, 52.3625]] },
];
export const trams = (): MapData => linesOf(TRAMS.map(({ color, stops }) => ({ color, width: 4, path: findWays(stops, 'transit', {}, 1)[0]?.path ?? stops })));
export const cycling = (): MapData => linesOf(STREETS.filter((street) => street.kind > 1).map((street) => ({ path: street.path, width: street.kind === 2 ? 2 : 3, color: street.kind === 4 ? 'var(--p-green-700)' : 'var(--p-green-500)' })));
