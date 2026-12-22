/** One node of an `ox-tree`; its texts are already in the reader's language (or are data). */
export interface OxTreeNode<T = unknown> {
  readonly id: string;
  readonly label: string;
  /** The icon's classes (`pi pi-table`), or any name you draw yourself with `oxTreeIcon`. */
  readonly icon?: string;
  /** A small picture (a `data:` or other URL) shown round in the icon's place, ringed in `imageRing`. */
  readonly image?: string;
  /** A CSS colour for the picture's ring. */
  readonly imageRing?: string;
  /** A number shown at the end of the row (unread, rows, issues). */
  readonly count?: number;
  /** A short tag after the label, e.g. `PK` or `beta`. */
  readonly badge?: string;
  /** Loaded children; leave out with `hasChildren` to load them on first expand. */
  readonly children?: readonly OxTreeNode<T>[];
  /** The node can be expanded although its children are not loaded yet. */
  readonly hasChildren?: boolean;
  /** The address of the node's page: the row becomes a real link. */
  readonly href?: string | null;
  /** `false`: a heading, which a click opens and closes but never selects. */
  readonly selectable?: boolean;
  /** More words the filter finds the node by (a code, a synonym); they are not shown. */
  readonly keywords?: string;
  /** Shown, but it cannot be picked, opened as a link or moved. */
  readonly disabled?: boolean;
  /** Whatever the host needs back in the node template or an event. */
  readonly data?: T;
}

/** A node as drawn: its depth and place among its siblings (for `aria-level`/`-posinset`). */
export interface TreeRow<T = unknown> {
  readonly node: OxTreeNode<T>;
  readonly level: number;
  readonly parentId: string | null;
  readonly position: number;
  readonly setSize: number;
  readonly expandable: boolean;
  readonly expanded: boolean;
}

/** Whether a node can open: it has children, or says it has some that are not loaded yet. */
export function isExpandable(node: OxTreeNode<unknown>): boolean {
  return (node.children?.length ?? 0) > 0 || (node.hasChildren === true && node.children === undefined);
}

/**
 * The nodes whose label or `keywords` contain `query` (case-insensitive), with every ancestor of a match kept so
 * the match stays in context, and a matching node keeping its whole subtree. An empty query keeps
 * everything.
 */
export function filterTree<T>(nodes: readonly OxTreeNode<T>[], query: string): readonly OxTreeNode<T>[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return nodes;
  const keep = (list: readonly OxTreeNode<T>[]): OxTreeNode<T>[] => {
    const kept: OxTreeNode<T>[] = [];
    for (const node of list) {
      if (node.label.toLowerCase().includes(needle) || node.keywords?.toLowerCase().includes(needle)) {
        kept.push(node);
        continue;
      }
      const children = keep(node.children ?? []);
      if (children.length > 0) kept.push({ ...node, children });
    }
    return kept;
  };
  return keep(nodes);
}

/** The ids of every node that has loaded children: under a filter, all of them show open. */
export function expandableIds(nodes: readonly OxTreeNode<unknown>[]): readonly string[] {
  const ids: string[] = [];
  const walk = (list: readonly OxTreeNode<unknown>[]): void => {
    for (const node of list) {
      if (node.children?.length) {
        ids.push(node.id);
        walk(node.children);
      }
    }
  };
  walk(nodes);
  return ids;
}

/** The rows a reader sees, depth first, children only under an expanded node. */
export function visibleRows<T>(nodes: readonly OxTreeNode<T>[], expanded: ReadonlySet<string>): readonly TreeRow<T>[] {
  const rows: TreeRow<T>[] = [];
  const walk = (list: readonly OxTreeNode<T>[], level: number, parentId: string | null): void => {
    list.forEach((node, index) => {
      const expandable = isExpandable(node);
      const open = expandable && expanded.has(node.id);
      rows.push({ node, level, parentId, position: index + 1, setSize: list.length, expandable, expanded: open });
      if (open && node.children) walk(node.children, level + 1, node.id);
    });
  };
  walk(nodes, 1, null);
  return rows;
}

/**
 * The row type-ahead lands on: the next one after `fromIndex` (wrapping) whose label starts with
 * `prefix`, case-insensitive; `-1` when none does.
 */
export function typeAheadIndex(rows: readonly TreeRow<unknown>[], fromIndex: number, prefix: string): number {
  const needle = prefix.toLowerCase();
  if (!needle || rows.length === 0) return -1;
  // A repeated single letter cycles through the rows starting with it; a longer prefix may stay put.
  const start = needle.length > 1 ? Math.max(fromIndex, 0) : fromIndex + 1;
  for (let step = 0; step < rows.length; step++) {
    const index = (start + step + rows.length) % rows.length;
    if (rows[index].node.label.toLowerCase().startsWith(needle) && !rows[index].node.disabled) return index;
  }
  return -1;
}

/** The ids of `row` and its siblings that can expand — what `*` opens. */
export function expandableSiblingIds(rows: readonly TreeRow<unknown>[], row: TreeRow<unknown>): readonly string[] {
  return rows.filter((other) => other.parentId === row.parentId && other.level === row.level && other.expandable).map((other) => other.node.id);
}

/** The node with `id` anywhere in the tree. */
export function findNode<T>(nodes: readonly OxTreeNode<T>[], id: string): OxTreeNode<T> | undefined {
  for (const node of nodes) {
    if (node.id === id) return node;
    const found = findNode(node.children ?? [], id);
    if (found) return found;
  }
  return undefined;
}

// ── Selecting ───────────────────────────────────────────────────────────────────────────────

/** `selected` with `id` added, or taken out when it was in. It comes back as it was when adding would pass `max`. */
export function toggleTreeSelection(selected: readonly string[], id: string, max: number | null = null): readonly string[] {
  if (selected.includes(id)) return selected.filter((other) => other !== id);
  return max !== null && selected.length >= max ? selected : [...selected, id];
}

/**
 * The ids of the visible rows from `fromId` to `toId`, both included, without the ones that cannot
 * be selected. With `max` it stops after that many, counted from `fromId`. `null` when `fromId` is
 * no longer a visible row.
 */
export function treeRangeSelection(rows: readonly TreeRow<unknown>[], fromId: string, toId: string, max: number | null = null): readonly string[] | null {
  const from = rows.findIndex((row) => row.node.id === fromId);
  const to = rows.findIndex((row) => row.node.id === toId);
  if (from < 0 || to < 0) return null;
  const between = rows.slice(Math.min(from, to), Math.max(from, to) + 1);
  const ids = between.filter((row) => !row.node.disabled && row.node.selectable !== false).map((row) => row.node.id);
  if (max === null || ids.length <= max) return ids;
  return from <= to ? ids.slice(0, max) : ids.slice(ids.length - max);
}

// ── Moving nodes (drag and drop, Alt+arrows) ─────────────────────────────────────────────────

/** Where a drop lands relative to the row under the pointer. */
export type TreeDropPosition = 'before' | 'inside' | 'after';
/** A keyboard move: among the siblings, under the previous sibling, or out to the parent's level. */
export type TreeKeyMove = 'up' | 'down' | 'in' | 'out';

/**
 * A node's new place: `parentId` (`null` for the top level) and its `index` among that parent's
 * children once it is there — counted without the node itself, so it is the final position.
 */
export interface TreeMove {
  readonly id: string;
  readonly parentId: string | null;
  readonly index: number;
}

/** A node, its parent and its place among its siblings. */
export interface TreeLocation<T = unknown> {
  readonly node: OxTreeNode<T>;
  readonly parentId: string | null;
  readonly siblings: readonly OxTreeNode<T>[];
  readonly index: number;
}

/** A node with its parent and its place among its siblings. */
export function locate<T>(nodes: readonly OxTreeNode<T>[], id: string, parentId: string | null = null): TreeLocation<T> | null {
  for (let index = 0; index < nodes.length; index++) {
    const node = nodes[index];
    if (node.id === id) return { node, parentId, siblings: nodes, index };
    const found = locate(node.children ?? [], id, node.id);
    if (found) return found;
  }
  return null;
}

/** Whether `id` sits somewhere below `ancestorId` (not the node itself). */
export function isDescendant(nodes: readonly OxTreeNode<unknown>[], ancestorId: string, id: string): boolean {
  const ancestor = findNode(nodes, ancestorId);
  return ancestor ? findNode(ancestor.children ?? [], id) !== undefined : false;
}

/** The children of `parentId` (the top level for `null`). */
function childrenOf<T>(nodes: readonly OxTreeNode<T>[], parentId: string | null): readonly OxTreeNode<T>[] {
  return parentId === null ? nodes : (findNode(nodes, parentId)?.children ?? []);
}

/**
 * Checks a move and drops the ones that change nothing: `null` when the node is unknown, the new
 * parent is the node or one of its descendants, or the node would stay where it is.
 */
export function validMove(nodes: readonly OxTreeNode<unknown>[], move: TreeMove): TreeMove | null {
  const from = locate(nodes, move.id);
  if (!from) return null;
  if (move.parentId !== null && (move.parentId === move.id || isDescendant(nodes, move.id, move.parentId) || !findNode(nodes, move.parentId))) return null;
  const count = childrenOf(nodes, move.parentId).filter((node) => node.id !== move.id).length;
  const index = Math.max(0, Math.min(count, move.index));
  if (from.parentId === move.parentId && from.index === index) return null;
  return { id: move.id, parentId: move.parentId, index };
}

/**
 * Where dropping `draggedId` on the row `targetId` puts it. *Before* and *after* place it beside the
 * target; *inside* appends it to the target's children; *after* an expanded node with children
 * makes it that node's first child, which is where the line is drawn. `null` for a refused or
 * pointless drop (onto itself, into its own subtree, back where it was).
 */
export function planDrop(nodes: readonly OxTreeNode<unknown>[], draggedId: string, targetId: string, position: TreeDropPosition, expanded: ReadonlySet<string>): TreeMove | null {
  if (draggedId === targetId || isDescendant(nodes, draggedId, targetId)) return null;
  const target = locate(nodes, targetId);
  if (!target) return null;
  const children = (target.node.children ?? []).filter((node) => node.id !== draggedId);
  if (position === 'inside') return validMove(nodes, { id: draggedId, parentId: targetId, index: children.length });
  if (position === 'after' && expanded.has(targetId) && children.length > 0) return validMove(nodes, { id: draggedId, parentId: targetId, index: 0 });
  const siblings = target.siblings.filter((node) => node.id !== draggedId);
  const at = siblings.findIndex((node) => node.id === targetId);
  return validMove(nodes, { id: draggedId, parentId: target.parentId, index: position === 'before' ? at : at + 1 });
}

/**
 * The keyboard alternative to a drag: *up* or *down* swap with the neighbouring sibling, *in* nests the
 * node at the end of its previous sibling, *out* puts it right after its parent. `null` at an edge.
 */
export function planKeyMove(nodes: readonly OxTreeNode<unknown>[], id: string, key: TreeKeyMove): TreeMove | null {
  const from = locate(nodes, id);
  if (!from) return null;
  switch (key) {
    case 'up':
      return from.index === 0 ? null : validMove(nodes, { id, parentId: from.parentId, index: from.index - 1 });
    case 'down':
      return from.index >= from.siblings.length - 1 ? null : validMove(nodes, { id, parentId: from.parentId, index: from.index + 1 });
    case 'in': {
      const previous = from.siblings[from.index - 1];
      return previous ? validMove(nodes, { id, parentId: previous.id, index: previous.children?.length ?? 0 }) : null;
    }
    case 'out': {
      if (from.parentId === null) return null;
      const parent = locate(nodes, from.parentId);
      return parent ? validMove(nodes, { id, parentId: parent.parentId, index: parent.index + 1 }) : null;
    }
  }
}

/** The tree with the move applied — for hosts that keep the nodes themselves (and for tests). */
export function applyMove<T>(nodes: readonly OxTreeNode<T>[], move: TreeMove): readonly OxTreeNode<T>[] {
  const from = locate(nodes, move.id);
  if (!from) return nodes;
  const without = (list: readonly OxTreeNode<T>[]): OxTreeNode<T>[] =>
    list.filter((node) => node.id !== move.id).map((node) => (node.children ? { ...node, children: without(node.children) } : node));
  const insert = (list: readonly OxTreeNode<T>[]): OxTreeNode<T>[] =>
    list.map((node) => {
      if (node.id === move.parentId) {
        const children = [...(node.children ?? [])];
        children.splice(move.index, 0, from.node);
        return { ...node, children };
      }
      return node.children ? { ...node, children: insert(node.children) } : node;
    });
  const rest = without(nodes);
  if (move.parentId !== null) return insert(rest);
  const top = [...rest];
  top.splice(move.index, 0, from.node);
  return top;
}
