/**
 * The operators a column filter or a filter builder offers, by the field's kind: the names, the menu
 * order and how many values each takes. Pure, no Angular.
 */

export type FilterOperator =
  | 'contains'
  | 'notContains'
  | 'equals'
  | 'notEquals'
  | 'startsWith'
  | 'endsWith'
  | 'lt'
  | 'lte'
  | 'gt'
  | 'gte'
  | 'between'
  | 'on'
  | 'before'
  | 'after'
  | 'today'
  | 'last7'
  | 'thisMonth'
  | 'blank'
  | 'notBlank';

export type ConditionKind = 'text' | 'number' | 'date';

/** The operators a condition offers, by kind, in menu order. */
export const FILTER_OPERATORS: Readonly<Record<ConditionKind, readonly FilterOperator[]>> = {
  text: ['contains', 'notContains', 'equals', 'notEquals', 'startsWith', 'endsWith', 'blank', 'notBlank'],
  number: ['equals', 'notEquals', 'lt', 'lte', 'gt', 'gte', 'between', 'blank', 'notBlank'],
  date: ['on', 'before', 'after', 'between', 'today', 'last7', 'thisMonth', 'blank', 'notBlank'],
};

/** The operator a floating filter types into, and a fresh menu starts with. */
export const MAIN_OPERATOR: Readonly<Record<ConditionKind, FilterOperator>> = { text: 'contains', number: 'equals', date: 'on' };

/** How many values an operator takes: none (`blank`, `today`), one, or two (`between`). */
export function operatorArity(op: FilterOperator): 0 | 1 | 2 {
  if (op === 'between') return 2;
  return op === 'blank' || op === 'notBlank' || op === 'today' || op === 'last7' || op === 'thisMonth' ? 0 : 1;
}
