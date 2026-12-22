import type { ReorderMove } from 'optimus-ext/reorder-list';

/**
 * The model of `ox-checklist`, pure functions with no Angular: subtasks, progress and due state.
 * An item type with more fields (a priority, an assignee) extends `ChecklistItem`; every function
 * here keeps it.
 */

/** One entry of a checklist. */
export interface ChecklistItem {
  readonly id: string;
  readonly text: string;
  readonly done: boolean;
  /** A calendar day, `YYYY-MM-DD`. */
  readonly due?: string | null;
  /** The item this is a subtask of (one level deep); none for a top-level item. */
  readonly parentId?: string | null;
}

/** An item to add: its text, and the item it is a subtask of (`null` for the top level). */
export interface ChecklistAdd {
  readonly text: string;
  readonly parentId: string | null;
}

/** An item's text changed (renamed in place). */
export interface ChecklistRename {
  readonly id: string;
  readonly text: string;
}

/** An item ticked or unticked. */
export interface ChecklistToggle {
  readonly id: string;
  readonly done: boolean;
}

/** A reorder among the siblings under `parentId` (`null`: the top level). */
export interface ChecklistReorder extends ReorderMove {
  readonly parentId: string | null;
}

/** How far a checklist is. */
export interface ChecklistProgress {
  readonly done: number;
  readonly total: number;
  /** 0–100, rounded. */
  readonly percent: number;
}

/** Where a due date stands against today. */
export type DueState = 'overdue' | 'today' | 'upcoming';

/** The items under `parentId`, in order (`null`: the top level). */
export function childrenOf<T extends ChecklistItem>(items: readonly T[], parentId: string | null): T[] {
  return items.filter((item) => (item.parentId ?? null) === parentId);
}

/** Done and total over every item, subtasks included. */
export function checklistProgress(items: readonly ChecklistItem[]): ChecklistProgress {
  const done = items.filter((item) => item.done).length;
  return { done, total: items.length, percent: items.length === 0 ? 0 : Math.round((done / items.length) * 100) };
}

/** How `due` stands against `today` (both `YYYY-MM-DD`); `null` without a date or when done. */
export function dueState(due: string | null | undefined, today: string | null, done = false): DueState | null {
  if (!due || !today || done) return null;
  if (due < today) return 'overdue';
  return due === today ? 'today' : 'upcoming';
}

/** Apply a sibling reorder to the flat item list: only the siblings' relative order changes. */
export function applyChecklistReorder<T extends ChecklistItem>(items: readonly T[], move: ChecklistReorder): T[] {
  const siblings = childrenOf(items, move.parentId);
  const from = siblings.findIndex((item) => item.id === move.id);
  if (from < 0) return [...items];
  const reordered = [...siblings];
  const [item] = reordered.splice(from, 1);
  reordered.splice(Math.max(0, Math.min(reordered.length, move.toIndex)), 0, item);
  let next = 0;
  return items.map((it) => ((it.parentId ?? null) === move.parentId ? reordered[next++] : it));
}
