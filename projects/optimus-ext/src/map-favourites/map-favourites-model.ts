import type { LngLat, MapPlace } from 'optimus-ext/geo';

/** A list places are saved in. */
export interface FavouriteList {
  readonly id: string;
  readonly name: string;
  /** Any CSS colour or token (`var(--p-red-500)`). */
  readonly color?: string;
  /** An icon class (`pi pi-heart`). */
  readonly icon?: string;
}

/** A saved place: a place and the ids of the lists it is in. */
export type FavouriteItem<T = unknown> = MapPlace<T> & { readonly lists: readonly string[] };

/** A saved view: a camera with a name. */
export interface FavouriteView {
  readonly id: string;
  readonly name: string;
  readonly camera: { readonly center: LngLat; readonly zoom: number; readonly bearing?: number; readonly pitch?: number };
}

/** What was removed, for the undo bar and the output that offers the undo. */
export interface FavouriteChange {
  readonly kind: 'place' | 'list' | 'view';
  readonly id: string;
  readonly name: string;
}

/** A place was put in or taken out of a list (`saved` is the new state). */
export interface FavouriteToggle<T = unknown> {
  readonly place: MapPlace<T>;
  readonly listId: string;
  readonly saved: boolean;
}

/** The colours a new list picks from: Optimus's palette, so they follow the theme's dark mode. */
export const FAVOURITE_COLORS: readonly string[] = ['var(--p-red-500)', 'var(--p-orange-500)', 'var(--p-yellow-500)', 'var(--p-green-500)', 'var(--p-blue-500)', 'var(--p-purple-500)'];
/** The icons a new list picks from. */
export const FAVOURITE_ICONS: readonly string[] = ['pi pi-star', 'pi pi-heart', 'pi pi-bookmark', 'pi pi-home', 'pi pi-briefcase', 'pi pi-flag'];

/** The saved places in a list (all of them for `null`). */
export function placesInList<T>(items: readonly FavouriteItem<T>[], listId: string | null): readonly FavouriteItem<T>[] {
  return listId === null ? items : items.filter((item) => item.lists.includes(listId));
}

/** How many places each list holds. */
export function listCounts(items: readonly FavouriteItem[], lists: readonly FavouriteList[]): Readonly<Record<string, number>> {
  return Object.fromEntries(lists.map((list) => [list.id, items.filter((item) => item.lists.includes(list.id)).length]));
}

/** The lists a place is saved in. */
export function savedIn(items: readonly FavouriteItem[], placeId: string): readonly string[] {
  return items.find((item) => item.id === placeId)?.lists ?? [];
}

/** The next colour and icon for a new list: those the fewest lists use, in order. */
export function nextListLook(lists: readonly FavouriteList[]): { readonly color: string; readonly icon: string } {
  const least = (palette: readonly string[], used: (list: FavouriteList) => string | undefined): string =>
    palette.map((value, index) => ({ value, index, uses: lists.filter((list) => used(list) === value).length })).sort((a, b) => a.uses - b.uses || a.index - b.index)[0].value;
  return { color: least(FAVOURITE_COLORS, (list) => list.color), icon: least(FAVOURITE_ICONS, (list) => list.icon) };
}

/** A view in a few words: "Zoom 12.3 · 52.370, 4.895". */
export function viewSummary(view: FavouriteView): string {
  const { center, zoom } = view.camera;
  return `Zoom ${Math.round(zoom * 10) / 10} · ${center[1].toFixed(3)}, ${center[0].toFixed(3)}`;
}
