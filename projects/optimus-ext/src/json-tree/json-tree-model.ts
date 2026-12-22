/**
 * The JSON tree viewer's model (`ox-json-tree`): a value flattened into the visible lines of a
 * tree — each with its path (`$.spec.containers[0].image`), depth, type and child count — given
 * which paths are expanded. Pure.
 */

export type JsonType = 'object' | 'array' | 'string' | 'number' | 'boolean' | 'null';

export interface JsonLine {
  readonly path: string;
  /** The property name or array index; `null` for the root. */
  readonly key: string | number | null;
  readonly depth: number;
  readonly type: JsonType;
  readonly value: unknown;
  /** Children of an object or array, else 0. */
  readonly size: number;
  readonly expanded: boolean;
  /** Position among its siblings (1-based) and their count, for `aria-posinset`/`aria-setsize`. */
  readonly position: number;
  readonly siblings: number;
  readonly parentPath: string | null;
}

/** The type a value is shown as: `undefined` and `null` are `null`, a bigint is a number, anything unknown a string. */
export function jsonType(value: unknown): JsonType {
  if (value === null || value === undefined) return 'null';
  if (Array.isArray(value)) return 'array';
  switch (typeof value) {
    case 'object':
      return 'object';
    case 'string':
      return 'string';
    case 'number':
    case 'bigint':
      return 'number';
    case 'boolean':
      return 'boolean';
    default:
      return 'string';
  }
}

/** `$.a`, `$.a[0]`, `$["two words"]` — JSONPath-style, as tools expect when pasted. */
export function childPath(parent: string, key: string | number): string {
  if (typeof key === 'number') return `${parent}[${key}]`;
  return /^[A-Za-z_$][\w$]*$/.test(key) ? `${parent}.${key}` : `${parent}[${JSON.stringify(key)}]`;
}

function entries(value: unknown): readonly (readonly [string | number, unknown])[] {
  if (Array.isArray(value)) return value.map((item, index) => [index, item] as const);
  if (value !== null && typeof value === 'object') return Object.entries(value);
  return [];
}

/** The lines on screen: the root and, under each expanded object or array, its children. */
export function flattenJson(value: unknown, expanded: ReadonlySet<string>): readonly JsonLine[] {
  const lines: JsonLine[] = [];
  const visit = (node: unknown, key: string | number | null, path: string, depth: number, position: number, siblings: number, parentPath: string | null): void => {
    const type = jsonType(node);
    const children = type === 'object' || type === 'array' ? entries(node) : [];
    const isExpanded = children.length > 0 && expanded.has(path);
    lines.push({ path, key, depth, type, value: node, size: children.length, expanded: isExpanded, position, siblings, parentPath });
    if (!isExpanded) return;
    children.forEach(([childKey, child], index) => visit(child, childKey, childPath(path, childKey), depth + 1, index + 1, children.length, path));
  };
  visit(value, null, '$', 0, 1, 1, null);
  return lines;
}

/** Every path that has children — for *Expand all* — down to `maxDepth`. */
export function expandablePaths(value: unknown, maxDepth = 32): ReadonlySet<string> {
  const paths = new Set<string>();
  const visit = (node: unknown, path: string, depth: number): void => {
    const children = entries(node);
    if (!children.length || depth > maxDepth) return;
    paths.add(path);
    for (const [key, child] of children) visit(child, childPath(path, key), depth + 1);
  };
  visit(value, '$', 0);
  return paths;
}

/** The paths down to `depth` levels, for a first view that is open but not overwhelming. */
export function pathsToDepth(value: unknown, depth: number): ReadonlySet<string> {
  return expandablePaths(value, depth - 1);
}

/** A leaf's text as JSON shows it (strings quoted). */
export function leafText(value: unknown): string {
  if (value === undefined) return 'null';
  return typeof value === 'string' ? JSON.stringify(value) : String(value);
}
