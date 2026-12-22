import { type LngLat, type LngLatBox, type MapPlace, placesInBox, sortPlaces, withDistance } from 'optimus-ext/geo';

/** How the list is ordered. */
export type PlaceListSort = 'distance' | 'name';

/** What the list shows of some places. */
export interface PlaceListRows<T = unknown> {
  /** The places listed, in order. */
  readonly rows: readonly MapPlace<T>[];
  /** How many places there are before "only in view". */
  readonly total: number;
}

/**
 * The places of a list: the ones in `box` when `onlyInView` is on and there is a box, each with
 * its distance from `from` (its own when it has one), in the order asked. `total` is everything,
 * so the list can say "12 of 80".
 */
export function placeRows<T>(
  places: readonly MapPlace<T>[],
  options: { readonly box: LngLatBox | null; readonly onlyInView: boolean; readonly from: LngLat | null; readonly sort: PlaceListSort; readonly locale?: string },
): PlaceListRows<T> {
  const measured = withDistance(places, options.from);
  const visible = options.onlyInView ? placesInBox(measured, options.box) : measured;
  return { rows: sortPlaces(visible, options.sort, options.locale), total: places.length };
}

/** The row the keyboard goes to from row `at` of `count` for a key: Up and Down (not wrapping), Home and End; `null` for any other key. */
export function focusIndex(key: string, at: number, count: number): number | null {
  if (count <= 0) return null;
  switch (key) {
    case 'ArrowDown':
      return Math.min(count - 1, at + 1);
    case 'ArrowUp':
      return Math.max(0, at - 1);
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    default:
      return null;
  }
}
