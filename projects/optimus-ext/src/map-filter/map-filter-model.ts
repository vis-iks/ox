import { type FacetGroup, type FacetSelection, facetSelectionSize, facetValues, matchesFacets } from 'optimus-ext/facets';
import { type LngLatBox, type MapPlace, placesInBox } from 'optimus-ext/geo';

/** A category chip. `count` is how many are in view; leave it out and the filter counts the places. */
export interface MapFilterCategory {
  readonly id: string;
  readonly label: string;
  /** An icon class (`pi pi-shop`). */
  readonly icon?: string;
  /** Any CSS colour, for the icon. */
  readonly color?: string;
  readonly count?: number;
}

/** A facet of the panel: which values a place has for it. */
export interface MapFilterFacet<T = unknown> {
  readonly key: string;
  /** Already translated. */
  readonly label: string;
  /** The place's value or values for this facet; `undefined` for none. */
  readonly value: (place: MapPlace<T>) => string | readonly string[] | undefined;
  /** A value in words, when it is an id. */
  readonly valueLabel?: (value: string) => string;
}

/** What to filter by: the ticked categories, the ticked facet values and, beyond those, a test of your own (a name search). */
export interface MapFilterState<T = unknown> {
  readonly categories: readonly string[];
  readonly facets: FacetSelection;
  readonly facetDefs?: readonly MapFilterFacet<T>[];
  /** Another rule a place must pass; it counts as one filter when `extraActive` is set. */
  readonly extra?: (place: MapPlace<T>) => boolean;
  readonly extraActive?: boolean;
}

/** What the map shows of a set of places. */
export interface InViewResult<T = unknown> {
  /** Everything in view, before any filter: the y of "Showing x of y". */
  readonly total: number;
  /** In view and passing every filter: the x. */
  readonly shown: number;
  /** The places counted by `shown`. */
  readonly places: readonly MapPlace<T>[];
  /** Per category id, how many are in view with every filter but the category's own. */
  readonly counts: Readonly<Record<string, number>>;
  /** How many filters are on: each ticked category and facet value, and the extra rule. */
  readonly filters: number;
}

function passes<T>(place: MapPlace<T>, state: MapFilterState<T>, except?: { readonly category?: boolean; readonly facet?: string }): boolean {
  if (!except?.category && state.categories.length && !(place.category !== undefined && state.categories.includes(place.category))) return false;
  const defs = state.facetDefs ?? [];
  const facets = except?.facet ? { ...state.facets, [except.facet]: [] } : state.facets;
  if (!matchesFacets(place, facets, (row, key) => defs.find((def) => def.key === key)?.value(row))) return false;
  return state.extra ? state.extra(place) : true;
}

/** How many filters are on in a state. */
export function filterCount(state: Pick<MapFilterState, 'categories' | 'facets' | 'extraActive'>): number {
  return state.categories.length + facetSelectionSize(state.facets) + (state.extraActive ? 1 : 0);
}

/**
 * What is in view and what passes the filter, for "Showing 12 of 80 in view": the places inside
 * `box` (all of them when it is `null`), how many pass, and per category how many would, so a chip
 * can say what it holds. Pure: run it on the places and the map's box.
 */
export function inView<T>(places: readonly MapPlace<T>[], box: LngLatBox | null, state: MapFilterState<T> = { categories: [], facets: {} }): InViewResult<T> {
  const seen = placesInBox(places, box);
  const shown = seen.filter((place) => passes(place, state));
  const counts: Record<string, number> = {};
  for (const place of seen) if (place.category !== undefined && passes(place, state, { category: true })) counts[place.category] = (counts[place.category] ?? 0) + 1;
  return { total: seen.length, shown: shown.length, places: shown, counts, filters: filterCount(state) };
}

/**
 * The groups for `ox-facets`: each facet's values counted over the places in view that pass every
 * filter but that facet (so ticking one does not zero its neighbours), a ticked value that no
 * place in view has kept with a count of 0.
 */
export function facetGroups<T>(places: readonly MapPlace<T>[], box: LngLatBox | null, state: MapFilterState<T>): readonly FacetGroup[] {
  const seen = placesInBox(places, box);
  return (state.facetDefs ?? []).map((def) => {
    const rows = seen.filter((place) => passes(place, state, { facet: def.key }));
    const values = facetValues(rows, (place) => def.value(place), def.valueLabel);
    const missing = (state.facets[def.key] ?? []).filter((value) => !values.some((each) => each.value === value));
    return {
      key: def.key,
      label: def.label,
      values: [...values, ...missing.map((value) => ({ value, label: def.valueLabel?.(value) ?? value, count: 0 }))],
    };
  });
}

/** The categories the places have, as chips: the most frequent first, the icon and colour of the first place that has one. */
export function categoriesOf(places: readonly MapPlace[]): readonly MapFilterCategory[] {
  const found = new Map<string, { count: number; icon?: string; color?: string }>();
  for (const place of places) {
    if (place.category === undefined) continue;
    const entry = found.get(place.category) ?? { count: 0 };
    entry.count += 1;
    entry.icon ??= place.icon;
    entry.color ??= place.color;
    found.set(place.category, entry);
  }
  return [...found]
    .sort((a, b) => b[1].count - a[1].count || a[0].localeCompare(b[0]))
    .map(([id, entry]) => ({ id, label: id, icon: entry.icon, color: entry.color }));
}

/** A chip with its numbers, for drawing. */
export interface MapFilterChip extends MapFilterCategory {
  readonly on: boolean;
  /** How many are in view; `null` when unknown. */
  readonly inView: number | null;
}

/** The chips in the order they are shown: the ticked first, then, with `byCount`, those with most in view, the rest as given. */
export function orderChips(chips: readonly MapFilterChip[], byCount: boolean): readonly MapFilterChip[] {
  const rank = (chip: MapFilterChip): number => (chip.on ? 0 : 1);
  return chips
    .map((chip, index) => ({ chip, index }))
    .sort((a, b) => rank(a.chip) - rank(b.chip) || (byCount ? (b.chip.inView ?? 0) - (a.chip.inView ?? 0) : 0) || a.index - b.index)
    .map((each) => each.chip);
}
