/**
 * Span-tree logic as pure functions: the tree, its visible rows with some spans collapsed, the
 * extent of all spans and the critical path (from the root, always into the child that finishes
 * last: the chain that decided the total duration).
 */

/** What the logic needs of a span: a place in the tree and a place in time. */
export interface SpanLike {
  readonly id: string;
  /** The parent's id; `null` (or an id not in the list) makes a root. */
  readonly parentId: string | null;
  /** Epoch ms or an offset; only differences matter. */
  readonly start: number;
  /** Milliseconds. */
  readonly duration: number;
}

/** One visible row of the tree. */
export interface SpanRow<T extends SpanLike> {
  readonly span: T;
  readonly depth: number;
  readonly hasChildren: boolean;
  readonly expanded: boolean;
  readonly parentId: string | null;
}

/** Children by parent id (`''` for roots — spans whose parent is absent), each sorted by start. */
export function childrenOf<T extends SpanLike>(spans: readonly T[]): Map<string, T[]> {
  const ids = new Set(spans.map((span) => span.id));
  const map = new Map<string, T[]>();
  for (const span of spans) {
    const key = span.parentId && ids.has(span.parentId) ? span.parentId : '';
    const list = map.get(key);
    if (list) list.push(span);
    else map.set(key, [span]);
  }
  for (const list of map.values()) list.sort((a, b) => a.start - b.start || a.id.localeCompare(b.id));
  return map;
}

/** Depth-first rows, skipping the descendants of collapsed spans. */
export function visibleRows<T extends SpanLike>(spans: readonly T[], collapsed: ReadonlySet<string>): SpanRow<T>[] {
  const children = childrenOf(spans);
  const rows: SpanRow<T>[] = [];
  const walk = (parent: string, depth: number) => {
    for (const span of children.get(parent) ?? []) {
      const hasChildren = (children.get(span.id)?.length ?? 0) > 0;
      const expanded = hasChildren && !collapsed.has(span.id);
      rows.push({ span, depth, hasChildren, expanded, parentId: parent || null });
      if (expanded) walk(span.id, depth + 1);
    }
  };
  walk('', 0);
  return rows;
}

/** The first start and the last end of all spans (a length of at least 1). */
export function spanExtent(spans: readonly SpanLike[]): { start: number; end: number } {
  if (spans.length === 0) return { start: 0, end: 1 };
  const start = Math.min(...spans.map((span) => span.start));
  const end = Math.max(...spans.map((span) => span.start + span.duration));
  return { start, end: Math.max(end, start + 1) };
}

/** The ids on the critical path of the root that ends last. */
export function criticalPath(spans: readonly SpanLike[]): Set<string> {
  const children = childrenOf(spans);
  const roots = children.get('') ?? [];
  const path = new Set<string>();
  let current = [...roots].sort((a, b) => b.start + b.duration - (a.start + a.duration))[0];
  while (current) {
    path.add(current.id);
    const kids = children.get(current.id) ?? [];
    current = kids.reduce<SpanLike | undefined>((best, kid) => (!best || kid.start + kid.duration > best.start + best.duration ? kid : best), undefined) as typeof current;
  }
  return path;
}
