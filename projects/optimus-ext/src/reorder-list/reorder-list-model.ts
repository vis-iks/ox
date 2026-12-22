/** Reordering a list, as pure functions: the parent applies a `ReorderMove` with `applyReorder`. */

export interface ReorderMove {
  readonly id: string;
  readonly fromIndex: number;
  readonly toIndex: number;
}

/** A copy of `list` with the item at `from` moved to `to` (both clamped). */
export function moveIndex<T>(list: readonly T[], from: number, to: number): T[] {
  const out = [...list];
  if (from < 0 || from >= out.length) return out;
  const target = Math.max(0, Math.min(out.length - 1, to));
  const [item] = out.splice(from, 1);
  out.splice(target, 0, item);
  return out;
}

/** Apply a move to items with ids; unknown ids leave the list as it was. */
export function applyReorder<T extends { readonly id: string }>(list: readonly T[], move: ReorderMove): T[] {
  const from = list.findIndex((item) => item.id === move.id);
  return from < 0 ? [...list] : moveIndex(list, from, move.toIndex);
}

/** The move that undoes `move`. */
export function invertReorder(move: ReorderMove): ReorderMove {
  return { id: move.id, fromIndex: move.toIndex, toIndex: move.fromIndex };
}

/** The keyboard move of item `index` in a list of `count`: Alt+Up/Down one place, Alt+Home/End to the ends. */
export function keyboardTarget(key: string, index: number, count: number): number | null {
  let to: number;
  switch (key) {
    case 'ArrowUp':
      to = index - 1;
      break;
    case 'ArrowDown':
      to = index + 1;
      break;
    case 'Home':
      to = 0;
      break;
    case 'End':
      to = count - 1;
      break;
    default:
      return null;
  }
  return to < 0 || to >= count || to === index ? null : to;
}
