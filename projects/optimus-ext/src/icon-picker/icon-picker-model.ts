/** Tiles per row, fixed so the arrow keys move by exactly one row. */
export const ICON_PICKER_COLUMNS = 8;

/** Tiles drawn per page: the grid starts with this many and adds a page when scrolled (or arrowed) near its end. */
export const ICON_PICKER_PAGE = 96;

/** A set of icons the picker can offer. The picker knows no icon font: a set is names, and the app draws them (`oxIconPickerIcon`). */
export interface IconSet {
  /** Tells the sets apart: the value of the set switch. */
  readonly id: string;
  /** The set's name in the switch (already translated). */
  readonly label: string;
  /** The names of every icon of the set, in the order to browse them (alphabetically, say). Called when the set is first shown, so a big list stays out of the first download. */
  readonly loadNames: () => Promise<readonly string[]>;
  /** What is stored before a name: `game:` makes `game:crossed-swords`. Empty (the default) stores the name as it is; a value belongs to the set with the longest prefix it starts with. */
  readonly prefix?: string;
  /** What the grid offers before anything is typed, first; the other names follow in the order of `loadNames`. */
  readonly suggestions?: readonly string[];
  /** Names matching a query, best first; `searchIcons` by default. A set with keywords (`mail` finds `envelope`) brings its own. */
  readonly search?: (names: readonly string[], query: string) => readonly string[];
  /** The size an icon is drawn at in the grid, in pixels; 20 by default. */
  readonly tileSize?: number;
}

/** A value split into its set and the icon's name. */
export interface IconPickerRef {
  readonly set: IconSet;
  readonly name: string;
}

/** The value a pick of `name` in `set` stores. */
export function iconPickerValue(set: IconSet, name: string): string {
  return `${set.prefix ?? ''}${name}`;
}

/** The set a value belongs to and its name; `null` when no set claims it or the value is empty. */
export function parseIconPickerValue(sets: readonly IconSet[], value: string | null | undefined): IconPickerRef | null {
  if (!value) return null;
  const claimed = sets.filter((set) => value.startsWith(set.prefix ?? '')).sort((a, b) => (b.prefix ?? '').length - (a.prefix ?? '').length)[0];
  return claimed ? { set: claimed, name: value.slice((claimed.prefix ?? '').length) } : null;
}

/**
 * Icon names matching every word of `query` (`car wash` finds `local_car_wash`), best first: an
 * exact name, then names starting with the query, then the rest alphabetically. With `keywords`, a
 * word may also start one of an icon's keywords (`mail` finds `envelope`); those rank last. Pure,
 * so the ranking is testable without the component.
 */
export function searchIcons(names: readonly string[], query: string, keywords?: ReadonlyMap<string, readonly string[]>): readonly string[] {
  const words = query.trim().toLowerCase().split(/[\s_-]+/).filter(Boolean);
  if (words.length === 0) return [];
  const joined = words.join('_');
  const key = (name: string): string => name.replace(/-/g, '_');
  // Name matches first (exact, then prefix), then the rest; a keyword-only hit ranks last.
  const rank = (name: string): number => (key(name) === joined ? 0 : key(name).startsWith(joined) ? 1 : words.every((word) => name.includes(word)) ? 2 : 3);
  return names
    .filter((name) => words.every((word) => name.includes(word) || (keywords?.get(name)?.some((keyword) => keyword.startsWith(word)) ?? false)))
    .sort((left, right) => rank(left) - rank(right) || left.localeCompare(right));
}

/** The browse order with no query: the suggestions, then every other name in the order given. `names` is `null` while they load. */
export function browseIcons(suggested: readonly string[], names: readonly string[] | null): readonly string[] {
  if (!names) return suggested;
  const first = new Set(suggested);
  return [...suggested, ...names.filter((name) => !first.has(name))];
}

/**
 * Where an arrow key takes the highlighted tile from `index` among `count`: a tile or a row; `null`
 * for any other key. The first `split` tiles are a group of their own whose last row may be short,
 * and up and down keep their column from one group to the next.
 */
export function iconGridTarget(index: number, key: string, count: number, split = 0): number | null {
  if (count === 0) return null;
  const last = count - 1;
  const columns = ICON_PICKER_COLUMNS;
  if (key === 'ArrowRight') return Math.min(last, index + 1);
  if (key === 'ArrowLeft') return Math.max(0, index - 1);
  if (key !== 'ArrowDown' && key !== 'ArrowUp') return null;
  const groups = split > 0 && split < count ? [[0, split - 1], [split, last]] : [[0, last]];
  const at = groups.findIndex(([, end]) => index <= end);
  const [start, end] = groups[at];
  const column = (index - start) % columns;
  const rowStart = index - column;
  if (key === 'ArrowDown') {
    if (rowStart + columns <= end) return Math.min(end, index + columns);
    const next = groups[at + 1];
    return next ? Math.min(next[1], next[0] + column) : last;
  }
  if (rowStart > start) return index - columns;
  const previous = groups[at - 1];
  if (!previous) return 0;
  const [from, to] = previous;
  return Math.min(to, to - ((to - from) % columns) + column);
}
