import {
  FILTER_OPERATORS,
  type FilterOperator,
  type Query,
  type QueryCondition,
  type QueryFieldType,
  type QueryGroup,
  type QueryNode,
  type QueryOperator,
  condition,
  group,
  operatorArity,
  pruneQuery,
} from 'optimus-ext/query';

/**
 * An operator as the builder offers it: the column filters' operators (`FilterOperator`), plus
 * *is* / *is not* for enums. Each maps to a query operator, its negation and, for a date preset,
 * its value.
 */
export type BuilderOperator = FilterOperator | 'is' | 'isNot';

/** The kind of row a condition is: a field's type, or `free` for text searched in every field. */
export type BuilderKind = QueryFieldType | 'free';

export const BUILDER_OPERATORS: Readonly<Record<BuilderKind, readonly BuilderOperator[]>> = {
  text: FILTER_OPERATORS.text,
  enum: ['is', 'isNot', 'blank', 'notBlank'],
  number: FILTER_OPERATORS.number,
  date: FILTER_OPERATORS.date,
  free: ['contains', 'notContains'],
};

export interface QueryShape {
  readonly op: QueryOperator;
  readonly negate: boolean;
  /** A preset's fixed value (`today`, `last-7d`). */
  readonly value?: string;
}

export const OPERATOR_SHAPES: Readonly<Record<BuilderOperator, QueryShape>> = {
  is: { op: 'eq', negate: false },
  isNot: { op: 'eq', negate: true },
  equals: { op: 'eq', negate: false },
  notEquals: { op: 'eq', negate: true },
  on: { op: 'eq', negate: false },
  contains: { op: 'contains', negate: false },
  notContains: { op: 'contains', negate: true },
  startsWith: { op: 'starts', negate: false },
  endsWith: { op: 'ends', negate: false },
  gt: { op: 'gt', negate: false },
  gte: { op: 'gte', negate: false },
  lt: { op: 'lt', negate: false },
  lte: { op: 'lte', negate: false },
  before: { op: 'lt', negate: false },
  after: { op: 'gt', negate: false },
  between: { op: 'between', negate: false },
  blank: { op: 'blank', negate: false },
  notBlank: { op: 'blank', negate: true },
  today: { op: 'eq', negate: false, value: 'today' },
  last7: { op: 'eq', negate: false, value: 'last-7d' },
  thisMonth: { op: 'eq', negate: false, value: 'this-month' },
};

/** The operator a condition shows as, among those its kind offers. */
export function builderOperator(node: QueryCondition, kind: BuilderKind): BuilderOperator {
  const choices = BUILDER_OPERATORS[kind];
  const fits = (choice: BuilderOperator) => OPERATOR_SHAPES[choice].op === node.op && OPERATOR_SHAPES[choice].negate === node.negate;
  // A preset first (`today` is an `eq` too), then the operator that takes a value.
  return choices.find((choice) => fits(choice) && OPERATOR_SHAPES[choice].value === node.value) ?? choices.find((choice) => fits(choice) && OPERATOR_SHAPES[choice].value === undefined) ?? choices[0];
}

/** How many values a builder operator takes: none (empty, presets), one, or two (between). */
export function builderArity(operator: BuilderOperator): number {
  return operator === 'is' || operator === 'isNot' ? 1 : operatorArity(operator);
}

/** A condition set to `operator`, with the shape's value (or empty). */
export function withOperator(node: QueryCondition, operator: BuilderOperator, keepValue: boolean): QueryCondition {
  const shape = OPERATOR_SHAPES[operator];
  return { ...node, op: shape.op, negate: shape.negate, value: shape.value ?? (keepValue ? node.value : '') };
}

/** A blank condition on `field` (`null`: any text) with the first operator of its kind. */
export function blankCondition(field: string | null, kind: BuilderKind): QueryCondition {
  return withOperator(condition(field, ''), BUILDER_OPERATORS[kind][0], false);
}

/**
 * The query as the builder shows it. A query's root is always an AND group (its children are the
 * chips), so "match any" is kept as one OR group inside it, shown here as the root's Any.
 */
export function toDraft(query: Query, firstField: string | null): Query {
  const [only] = query.children;
  if (query.children.length === 1 && only.kind === 'group' && only.join === 'or') return only;
  return query.children.length ? query : group('and', [condition(firstField, '')]);
}

/** The builder's draft as a query: empty rows dropped, a root Any wrapped back into its AND root. */
export function fromDraft(draft: Query): Query {
  const pruned = pruneQuery(group('and', draft.children));
  if (draft.join === 'or' && pruned.children.length > 1) return group('and', [group('or', pruned.children)]);
  return pruned;
}

/** The draft with the node at `path` (child indexes from the root) replaced by `change(node)`. */
export function updateDraft(draft: QueryGroup, path: readonly number[], change: (node: QueryNode) => QueryNode): QueryGroup {
  const walk = (node: QueryNode, depth: number): QueryNode => {
    if (depth === path.length) return change(node);
    if (node.kind !== 'group') return node;
    return { ...node, children: node.children.map((child, i) => (i === path[depth] ? walk(child, depth + 1) : child)) };
  };
  return walk(draft, 0) as QueryGroup;
}
