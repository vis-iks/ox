import type { MapPlace } from 'optimus-ext/geo';

/** A heading and the suggestions under it. */
export interface SearchSection<T = unknown> {
  readonly key: 'recent' | 'results';
  /** The heading; `null` for a list of results that has no categories. */
  readonly heading: string | null;
  readonly places: readonly MapPlace<T>[];
}

/**
 * What the suggestion list shows. Below `minLength` characters it is the `recent` places under
 * their heading; from there on the `results`, a heading wherever the `category` changes (the results
 * are grouped by the caller: places, then addresses), none when no result has a category.
 */
export function searchSections<T>(input: {
  readonly results: readonly MapPlace<T>[];
  readonly recent: readonly MapPlace<T>[];
  readonly query: string;
  readonly minLength: number;
  readonly recentHeading: string;
}): readonly SearchSection<T>[] {
  if (input.query.trim().length < input.minLength) {
    return input.recent.length ? [{ key: 'recent', heading: input.recentHeading, places: input.recent }] : [];
  }
  const sections: { key: 'results'; heading: string | null; places: MapPlace<T>[] }[] = [];
  for (const place of input.results) {
    const heading = place.category ?? null;
    const last = sections.at(-1);
    if (last && last.heading === heading) last.places.push(place);
    else sections.push({ key: 'results', heading, places: [place] });
  }
  return sections;
}

/** The places of some sections in the order they are listed: the keyboard walks this list. */
export function flatPlaces<T>(sections: readonly SearchSection<T>[]): readonly MapPlace<T>[] {
  return sections.flatMap((section) => section.places);
}

/** The place after `current` going `step` places (wrapping), `-1` meaning none is active yet: a step down starts at the first, a step up at the last. */
export function stepActive(current: number, step: 1 | -1, count: number): number {
  if (count <= 0) return -1;
  if (current < 0) return step === 1 ? 0 : count - 1;
  return (current + step + count) % count;
}
