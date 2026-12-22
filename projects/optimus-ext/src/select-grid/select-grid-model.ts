/** The model of `ox-select-grid`: columns, keyboard movement and selection by click and key. Pure, no Angular. */

/** What the grid knows about one cell. */
export interface SelectGridItem {
  /** Identifies the item in `selectedIds`, `currentId` and `onOpen`. */
  readonly id: string;
  /** The item's spoken name, already translated: what a screen reader hears on the option. */
  readonly label: string;
  /** The visible name under the thumbnail; the `label` when left out. */
  readonly title?: string;
  /** A line under the title, muted. */
  readonly caption?: string;
  /** The thumbnail's address; the default look draws it once the tile is near the viewport. */
  readonly src?: string;
  /** Anything the app wants back in a template or in `onOpen`. */
  readonly data?: unknown;
}

/** Where a selection stands: the ids in order, the selected ones, the anchor of a range, and how many columns there are. */
export interface SelectGridState {
  readonly ids: readonly string[];
  readonly selected: readonly string[];
  /** The index a Shift range starts from. */
  readonly anchor: number;
  readonly columns: number;
}

/** What a click or a key changes. A field that is left out stays as it is. */
export interface SelectGridChange {
  readonly selected?: readonly string[];
  readonly anchor?: number;
  /** The index that takes the focus. */
  readonly active?: number;
  /** The index to open (Enter). */
  readonly open?: number;
}

/** How many columns of tiles at least `minTileWidth` wide fit in `width` px with `gap` between them; at least 1. */
export function gridColumns(width: number, minTileWidth: number, gap: number): number {
  return Math.max(1, Math.floor((width + gap) / (minTileWidth + gap)));
}

/**
 * Keyboard movement in a grid of `count` cells laid out `columns` wide, row by row: the arrows,
 * Home and End (Ctrl+Home/End for the very first and last). Returns the new index, or `null` when
 * the key is not a movement key. Movement stops at the edges rather than wrapping.
 */
export function moveInGrid(index: number, key: string, columns: number, count: number, ctrl = false): number | null {
  if (count <= 0) return null;
  const cols = Math.max(1, columns);
  const current = Math.min(Math.max(index, 0), count - 1);
  const rowStart = current - (current % cols);
  switch (key) {
    case 'ArrowRight':
      return Math.min(current + 1, count - 1);
    case 'ArrowLeft':
      return Math.max(current - 1, 0);
    case 'ArrowDown':
      return current + cols < count ? current + cols : current;
    case 'ArrowUp':
      return current - cols >= 0 ? current - cols : current;
    case 'Home':
      return ctrl ? 0 : rowStart;
    case 'End':
      return ctrl ? count - 1 : Math.min(rowStart + cols - 1, count - 1);
    default:
      return null;
  }
}

/** The ids between two indexes of `ids`, both included, for a Shift-click range. */
export function rangeBetween(ids: readonly string[], a: number, b: number): string[] {
  const [from, to] = a <= b ? [a, b] : [b, a];
  return ids.slice(Math.max(from, 0), to + 1);
}

/** `selected` with `id` added, or taken out when it is in. */
export function toggleId(selected: readonly string[], id: string): readonly string[] {
  return selected.includes(id) ? selected.filter((other) => other !== id) : [...selected, id];
}

/** What a click on the cell at `index` changes: Shift selects the range from the anchor, Ctrl or ⌘ toggles, a plain click selects just that one. */
export function clickChange(state: SelectGridState, index: number, shift: boolean, ctrl: boolean): SelectGridChange {
  if (shift) return { active: index, selected: rangeBetween(state.ids, state.anchor, index) };
  return { active: index, anchor: index, selected: ctrl ? toggleId(state.selected, state.ids[index]) : [state.ids[index]] };
}

/**
 * What a key on the cell at `index` changes, or `null` when it is no key of the grid (leave the
 * event alone then): Space toggles (Shift: the range), Enter opens, Escape clears a selection,
 * Ctrl or ⌘ with A selects all, and the movement keys of `moveInGrid` move the focus.
 */
export function keyChange(state: SelectGridState, index: number, key: string, shift: boolean, ctrl: boolean): SelectGridChange | null {
  if (key === ' ') return shift ? { selected: rangeBetween(state.ids, state.anchor, index) } : { anchor: index, selected: toggleId(state.selected, state.ids[index]) };
  if (key === 'Enter') return { open: index };
  if (key === 'Escape' && state.selected.length > 0) return { selected: [] };
  if (ctrl && key.toLowerCase() === 'a') return { selected: state.ids };
  const target = moveInGrid(index, key, state.columns, state.ids.length, ctrl);
  return target === null ? null : { active: target };
}
