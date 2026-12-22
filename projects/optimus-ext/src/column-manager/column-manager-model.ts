import { moveIndex } from 'optimus-ext/reorder-list';

/** One column in the manager: shown or hidden, `locked` when it may not be hidden. */
export interface ColumnManagerItem {
  readonly id: string;
  /** The column's name, in the reader's language. */
  readonly label: string;
  readonly visible: boolean;
  /** Cannot be hidden (the checkbox is disabled); it can still be moved. */
  readonly locked?: boolean;
}

/** What changed, with the whole list as it is now. */
export type ColumnManagerChange =
  | { readonly kind: 'toggle'; readonly id: string; readonly visible: boolean; readonly columns: readonly ColumnManagerItem[] }
  | { readonly kind: 'move'; readonly id: string; readonly fromIndex: number; readonly toIndex: number; readonly columns: readonly ColumnManagerItem[] };

/** How many columns are shown. */
export function visibleCount(columns: readonly ColumnManagerItem[]): number {
  return columns.filter((column) => column.visible).length;
}

/** Whether the viewer may hide `column`: not when it is locked, and never the last one shown. */
export function canHide(columns: readonly ColumnManagerItem[], column: ColumnManagerItem): boolean {
  return !column.locked && !(column.visible && visibleCount(columns) === 1);
}

/** A copy of `columns` with `id` shown or hidden; unknown ids leave it as it was. */
export function toggleColumn(columns: readonly ColumnManagerItem[], id: string, visible: boolean): ColumnManagerItem[] {
  return columns.map((column) => (column.id === id ? { ...column, visible } : column));
}

/** A copy of `columns` with `id` moved to place `toIndex` (clamped); unknown ids leave it as it was. */
export function moveColumnItem(columns: readonly ColumnManagerItem[], id: string, toIndex: number): ColumnManagerItem[] {
  const from = columns.findIndex((column) => column.id === id);
  return from < 0 ? [...columns] : moveIndex(columns, from, toIndex);
}
