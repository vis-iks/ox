/** The model of `ox-facets`: values with counts, the ticked values per facet, and the rule that turns them into a filter. Pure, no Angular. */

export interface FacetValue {
  readonly value: string;
  /** Shown instead of `value` (already translated, or a name for an id). */
  readonly label?: string;
  readonly count: number;
}

export interface FacetGroup {
  readonly key: string;
  /** Already translated. */
  readonly label: string;
  /** Its values with counts; leave it out for a facet that draws itself (`oxFacet`). */
  readonly values?: readonly FacetValue[];
  /** Names the `oxFacet` template that draws its body, so several facets share one; default its `key`. */
  readonly kind?: string;
  /** For a facet with its own body: whether it narrows now, so *Clear* shows (`onClear`). */
  readonly active?: boolean;
  /** `false`: no heading and no folding, the body is the whole facet (a switch with its own label). */
  readonly heading?: boolean;
}

/** The ticked values per facet key; a facet without any is not filtering. */
export type FacetSelection = Readonly<Partial<Record<string, readonly string[]>>>;

/** Counts each value of `value(row)` (arrays count every element), most frequent first. */
export function facetValues<T>(rows: readonly T[], value: (row: T) => unknown, label?: (value: string) => string): readonly FacetValue[] {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const raw = value(row);
    for (const each of Array.isArray(raw) ? raw : [raw]) {
      if (each === null || each === undefined || each === '') continue;
      const key = String(each);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  return [...counts]
    .map(([key, count]) => ({ value: key, count, label: label?.(key) }))
    .sort((a, b) => b.count - a.count || (a.label ?? a.value).localeCompare(b.label ?? b.value));
}

/** Whether a row passes every facet with a selection (OR within a facet, AND across facets). */
export function matchesFacets<T>(row: T, selection: FacetSelection, value: (row: T, key: string) => unknown): boolean {
  return Object.entries(selection).every(([key, chosen]) => {
    if (!chosen?.length) return true;
    const raw = value(row, key);
    return (Array.isArray(raw) ? raw : [raw]).some((each) => chosen.includes(String(each)));
  });
}

/** The selection with `value` of facet `key` ticked or unticked. */
export function toggleFacetValue(selection: FacetSelection, key: string, value: string, checked: boolean): FacetSelection {
  const current = selection[key] ?? [];
  const next = checked ? [...current.filter((each) => each !== value), value] : current.filter((each) => each !== value);
  return { ...selection, [key]: next };
}

/** How many values are ticked, over all facets. */
export function facetSelectionSize(selection: FacetSelection): number {
  return Object.values(selection).reduce((sum, values) => sum + (values?.length ?? 0), 0);
}

/**
 * The values of a facet to list: all when `expanded` or searched, otherwise the first `limit`, plus
 * any ticked value beyond them (a ticked value never hides). `hidden` is how many *Show more* adds.
 */
export function visibleFacetValues(
  facet: FacetGroup,
  options: { readonly limit: number; readonly search: string; readonly expanded: boolean; readonly chosen: readonly string[] },
): { readonly values: readonly FacetValue[]; readonly hidden: number } {
  const needle = options.search.trim().toLocaleLowerCase();
  const all = facet.values ?? [];
  const matching = needle ? all.filter((value) => (value.label ?? value.value).toLocaleLowerCase().includes(needle)) : all;
  if (options.expanded || needle) return { values: matching, hidden: 0 };
  const head = matching.slice(0, options.limit);
  const extra = matching.slice(options.limit).filter((value) => options.chosen.includes(value.value));
  return { values: [...head, ...extra], hidden: matching.length - head.length - extra.length };
}
