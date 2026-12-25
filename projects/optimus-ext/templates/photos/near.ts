import type { Photo, Spot } from './model';

const rad = Math.PI / 180;
/** Kilometres between two points. */
export function distance(a: Pick<Spot, 'lat' | 'lng'>, b: Pick<Spot, 'lat' | 'lng'>): number {
  const [x, y] = [(b.lng - a.lng) * rad * Math.cos(((a.lat + b.lat) / 2) * rad), (b.lat - a.lat) * rad];
  return Math.hypot(x, y) * 6371;
}
export function nearest(spots: readonly Spot[], lng: number, lat: number): { readonly spot: Spot; readonly away: number } | null {
  return spots.reduce<{ readonly spot: Spot; readonly away: number } | null>((best, spot) => { const away = distance(spot, { lat, lng }); return best && best.away <= away ? best : { spot, away }; }, null);
}

/** Photos close together on the map, as one picture with a number. */
export interface Heap {
  readonly key: string;
  readonly lng: number;
  readonly lat: number;
  readonly photos: readonly Photo[];
  readonly spots: readonly string[];
}
/** Where a point is on a flat map of the world, in points at this zoom. */
const flat = ({ lng, lat }: Pick<Spot, 'lat' | 'lng'>, zoom: number): readonly [number, number] => {
  const size = 512 * 2 ** zoom;
  return [((lng + 180) / 360) * size, ((1 - Math.log(Math.tan(lat * rad) + 1 / Math.cos(lat * rad)) / Math.PI) / 2) * size];
};
/** Takes photos together that would cover each other at this zoom. The place with the most photos draws in the ones around it. */
export function heapsOf(photos: readonly Photo[], zoom: number, room = 76): readonly Heap[] {
  const spots = new Map<string, { spot: Spot; photos: Photo[] }>();
  for (const own of photos) {
    if (!own.spot) continue;
    const key = `${own.spot.lat.toFixed(4)} ${own.spot.lng.toFixed(4)}`;
    const known = spots.get(key);
    if (known) known.photos.push(own);
    else spots.set(key, { spot: own.spot, photos: [own] });
  }
  const heaps: { at: readonly [number, number]; key: string; spots: Spot[]; photos: Photo[] }[] = [];
  for (const [key, own] of [...spots].sort((a, b) => b[1].photos.length - a[1].photos.length)) {
    const at = flat(own.spot, zoom);
    const near = heaps.find((heap) => Math.hypot(heap.at[0] - at[0], heap.at[1] - at[1]) < room);
    if (near) { near.spots.push(own.spot); near.photos.push(...own.photos); } else heaps.push({ at, key, spots: [own.spot], photos: [...own.photos] });
  }
  return heaps.map(({ key, spots: own, photos: all }) => ({ key, lng: own[0].lng, lat: own[0].lat, photos: own.length > 1 ? all.sort((a, b) => b.at.getTime() - a.at.getTime()) : all, spots: [...new Set(own.map(({ name }) => name))] }));
}
