/**
 * The model of `ox-kanban`, pure functions with no Angular: cards per column, applying a move,
 * work-in-progress limit state and the keyboard moves (Ctrl+Arrow). The board emits a `KanbanMove`;
 * the parent applies it with `applyKanbanMove` (or its own store command). A card type with more
 * fields (a priority, a due date) extends `KanbanCard`; every function here keeps it.
 */

export interface KanbanColumn {
  readonly id: string;
  /** Already translated, or data (a status name). */
  readonly title: string;
  /** Work-in-progress limit; none when absent. */
  readonly wipLimit?: number | null;
}

export interface KanbanCard {
  readonly id: string;
  readonly columnId: string;
  readonly title: string;
  /** A key or short reference shown above the title (`TRK-1042`). */
  readonly key?: string | null;
  readonly assignee?: string | null;
  readonly tags?: readonly string[];
}

export interface KanbanMove {
  readonly cardId: string;
  readonly fromColumn: string;
  readonly toColumn: string;
  readonly fromIndex: number;
  /** The index in the target column after the move. */
  readonly toIndex: number;
}

/** Where a column stands against its limit: no limit, under it, exactly at it, over it. */
export type WipState = 'none' | 'ok' | 'at' | 'over';

/** The state of a column holding `count` cards against its `limit` (none when absent or not above 0). */
export function wipState(count: number, limit: number | null | undefined): WipState {
  if (limit === null || limit === undefined || limit <= 0) return 'none';
  if (count > limit) return 'over';
  return count === limit ? 'at' : 'ok';
}

/** The cards of each column, in board order. */
export function cardsByColumn<C extends KanbanCard>(columns: readonly KanbanColumn[], cards: readonly C[]): Map<string, C[]> {
  const map = new Map<string, C[]>(columns.map((column) => [column.id, []]));
  for (const card of cards) map.get(card.columnId)?.push(card);
  return map;
}

/** A copy of `cards` with the move applied: the card changes column and lands at `toIndex` in it. */
export function applyKanbanMove<C extends KanbanCard>(cards: readonly C[], move: KanbanMove): C[] {
  const card = cards.find((c) => c.id === move.cardId);
  if (!card) return [...cards];
  const rest = cards.filter((c) => c.id !== move.cardId);
  const moved = { ...card, columnId: move.toColumn };
  const target = rest.filter((c) => c.columnId === move.toColumn);
  if (target.length === 0) return [...rest, moved];
  const index = Math.max(0, Math.min(target.length, move.toIndex));
  if (index === target.length) {
    const last = rest.indexOf(target[target.length - 1]);
    return [...rest.slice(0, last + 1), moved, ...rest.slice(last + 1)];
  }
  const before = rest.indexOf(target[index]);
  return [...rest.slice(0, before), moved, ...rest.slice(before)];
}

/** Which way a keyboard move goes. */
export type KanbanDirection = 'left' | 'right' | 'up' | 'down';

/**
 * The move Ctrl+Arrow makes: up/down one place in the column, left/right to the neighbouring
 * column at the same height (clamped). `null` at an edge.
 */
export function keyboardMove(columns: readonly KanbanColumn[], cards: readonly KanbanCard[], cardId: string, direction: KanbanDirection): KanbanMove | null {
  const card = cards.find((c) => c.id === cardId);
  if (!card) return null;
  const byColumn = cardsByColumn(columns, cards);
  const column = byColumn.get(card.columnId) ?? [];
  const fromIndex = column.findIndex((c) => c.id === cardId);
  const columnIndex = columns.findIndex((c) => c.id === card.columnId);
  if (direction === 'up' || direction === 'down') {
    const toIndex = fromIndex + (direction === 'up' ? -1 : 1);
    if (toIndex < 0 || toIndex >= column.length) return null;
    return { cardId, fromColumn: card.columnId, toColumn: card.columnId, fromIndex, toIndex };
  }
  const target = columns[columnIndex + (direction === 'left' ? -1 : 1)];
  if (!target) return null;
  const toIndex = Math.min(fromIndex, (byColumn.get(target.id) ?? []).length);
  return { cardId, fromColumn: card.columnId, toColumn: target.id, fromIndex, toIndex };
}

/** The move to the end of `toColumn` (the *Move to…* menu). */
export function moveToColumn(columns: readonly KanbanColumn[], cards: readonly KanbanCard[], cardId: string, toColumn: string): KanbanMove | null {
  const card = cards.find((c) => c.id === cardId);
  if (!card || card.columnId === toColumn) return null;
  const byColumn = cardsByColumn(columns, cards);
  const fromIndex = (byColumn.get(card.columnId) ?? []).findIndex((c) => c.id === cardId);
  return { cardId, fromColumn: card.columnId, toColumn, fromIndex, toIndex: (byColumn.get(toColumn) ?? []).length };
}

/** Up to two capital letters for a name (`Robin Vermeulen` is `RV`), for the default card's avatar. */
export function kanbanInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? [words[0], words[words.length - 1]] : words.slice(0, 1);
  return letters.map((word) => word.charAt(0)).join('').toUpperCase();
}
