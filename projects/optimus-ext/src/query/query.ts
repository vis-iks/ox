/**
 * The filter language every list shares: what the filter chips (`app-filter-chips`) type and show,
 * what the filter builder (`app-filter-builder`) edits, and what `matchesQuery` evaluates. One tree,
 * two faces — a power user types `status:open priority:high -label:wontfix "disk full"`, anyone
 * else picks fields and operators, and both end up with the same `Query`.
 *
 * Text syntax:
 *
 * - `field:value` — the field is (or, for text, equals) the value; `field:"two words"` quotes it.
 * - `field:~value` contains, `field:value*` starts with, `field:*value` ends with.
 * - `field:>n`, `field:>=n`, `field:<n`, `field:<=n` compare, `field:a..b` is between a and b
 *   inclusive (numbers, dates); `a..` and `..b` are open at one end.
 * - `no:field` — the field is blank; `has:field` — it is not.
 * - Dates: a day `2026-10-08`, a month `2026-10` or a year are periods (`created:2026-10` is in
 *   October, `created:<2026-10` before it), and so are `today`, `yesterday`, `this-week`,
 *   `this-month`, `this-year`, `last-7d` (the last 7 days, today included) and `next-7d`.
 * - `-field:value` negates; a bare word or `"quoted words"` is free text, searched in every field.
 * - Terms next to each other are ANDed; `OR` between terms makes an OR group, and parentheses
 *   group explicitly: `(status:open OR status:triage) priority:high`.
 *
 * Pure functions over immutable data; no Angular.
 */

export type QueryOperator = 'eq' | 'contains' | 'starts' | 'ends' | 'gt' | 'gte' | 'lt' | 'lte' | 'between' | 'blank';
export type QueryJoin = 'and' | 'or';

/**
 * One test: `field op value`, or free text when `field` is `null`. `between` holds `a..b` in
 * `value`; `blank` has no value (`negate`: not blank).
 */
export interface QueryCondition {
  readonly kind: 'condition';
  readonly field: string | null;
  readonly op: QueryOperator;
  readonly value: string;
  readonly negate: boolean;
}

export interface QueryGroup {
  readonly kind: 'group';
  readonly join: QueryJoin;
  readonly children: readonly QueryNode[];
}

export type QueryNode = QueryCondition | QueryGroup;

/** A whole query: always an AND group at the root, so its children are the chips. */
export type Query = QueryGroup;

export type QueryFieldType = 'text' | 'number' | 'date' | 'enum';

/** A field a query can name: its key in the text syntax, its type and how to read it from a row. */
export interface QueryField<T = unknown> {
  readonly key: string;
  /** Already-translated name, for the builder and the suggestions. */
  readonly label: string;
  readonly type: QueryFieldType;
  /** The values an `enum` field takes (also suggested after `field:`). */
  readonly options?: readonly string[];
  /** Values to suggest after `field:` for a field that is not an enum (people, places): an aid, not a closed list. */
  readonly values?: readonly string[];
  /** The row's value; an array matches when any element does. */
  readonly value: (row: T) => unknown;
}

export const EMPTY_QUERY: Query = { kind: 'group', join: 'and', children: [] };

/** One condition of a query: `field` is `null` for free text, `op` defaults to `eq` (`contains` for free text), `negate` turns it into "not". */
export function condition(field: string | null, value: string, op: QueryOperator = field ? 'eq' : 'contains', negate = false): QueryCondition {
  return { kind: 'condition', field, op, value, negate };
}

/** A group of conditions and groups, joined by `and` or `or`. */
export function group(join: QueryJoin, children: readonly QueryNode[]): QueryGroup {
  return { kind: 'group', join, children };
}

// ---------------------------------------------------------------- parsing

type Token =
  | { readonly type: 'term'; readonly text: string; readonly negate: boolean }
  | { readonly type: 'or' }
  | { readonly type: 'open'; readonly negate: boolean }
  | { readonly type: 'close' };

/** Splits the text into terms, `OR`, and parentheses; quotes keep spaces inside a term. */
function tokenize(text: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === '(' || (ch === '-' && text[i + 1] === '(')) {
      tokens.push({ type: 'open', negate: ch === '-' });
      i += ch === '-' ? 2 : 1;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'close' });
      i++;
      continue;
    }
    let negate = false;
    if (ch === '-' && i + 1 < text.length && !/\s/.test(text[i + 1])) {
      negate = true;
      i++;
    }
    let term = '';
    let quoted = false;
    while (i < text.length) {
      const c = text[i];
      if (c === '"') {
        quoted = !quoted;
        term += c;
        i++;
        continue;
      }
      if (!quoted && (/\s/.test(c) || c === ')' || (c === '(' && term === ''))) break;
      term += c;
      i++;
    }
    if (!negate && term === 'OR') tokens.push({ type: 'or' });
    else if (term !== '') tokens.push({ type: 'term', text: term, negate });
  }
  return tokens;
}

function unquote(text: string): string {
  return text.length >= 2 && text.startsWith('"') && text.endsWith('"') ? text.slice(1, -1) : text.replaceAll('"', '');
}

const OPERATOR_PREFIXES: readonly (readonly [string, QueryOperator])[] = [
  ['>=', 'gte'],
  ['<=', 'lte'],
  ['>', 'gt'],
  ['<', 'lt'],
  ['~', 'contains'],
];

/** What may stand on either side of `..`: a number, a date (or part of one) or a relative date. */
const RANGE_END = /^(-?\d+(?:[.,]\d+)?|\d{4}(?:-\d{2}){0,2}(?:T[\d:.]+Z?)?|today|yesterday|this-(?:week|month|year)|(?:last|next)-\d+d)$/;

function termToCondition(text: string, negate: boolean): QueryCondition {
  const field = /^([A-Za-z_][\w.-]*):(.*)$/.exec(text);
  if (!field) return condition(null, unquote(text), 'contains', negate);
  let rest = field[2];
  // `no:assignee` / `has:assignee` — blank or not, GitHub style.
  if ((field[1] === 'no' || field[1] === 'has') && /^[A-Za-z_][\w.-]*$/.test(rest)) return condition(rest, '', 'blank', negate !== (field[1] === 'has'));
  let op: QueryOperator = 'eq';
  for (const [prefix, operator] of OPERATOR_PREFIXES) {
    if (rest.startsWith(prefix)) {
      op = operator;
      rest = rest.slice(prefix.length);
      break;
    }
  }
  if (op === 'eq') {
    // `a..b`, or open at one end: `a..` (from a), `..b` (up to b).
    const range = /^([^"\s]*)\.\.([^"\s]*)$/.exec(rest);
    const end = (text: string) => text === '' || RANGE_END.test(text);
    if (range && (range[1] || range[2]) && end(range[1]) && end(range[2])) return condition(field[1], rest, 'between', negate);
    const starts = rest.length > 1 && rest.endsWith('*');
    if (starts) rest = rest.slice(0, -1);
    const ends = rest.length > 1 && rest.startsWith('*');
    if (ends) rest = rest.slice(1);
    if (starts || ends) op = starts && ends ? 'contains' : starts ? 'starts' : 'ends';
  }
  return condition(field[1], unquote(rest), op, negate);
}

/** Collapses one-child groups and flattens a group into a parent of the same join. */
function simplify(node: QueryNode): QueryNode {
  if (node.kind === 'condition') return node;
  const children: QueryNode[] = [];
  for (const child of node.children.map(simplify)) {
    if (child.kind === 'group' && (child.join === node.join || child.children.length === 1)) children.push(...child.children);
    else children.push(child);
  }
  if (children.length === 1 && children[0].kind === 'condition') return children[0];
  return group(node.join, children);
}

function negateNode(node: QueryNode): QueryNode {
  if (node.kind === 'condition') return { ...node, negate: !node.negate };
  // De Morgan: NOT (a AND b) = NOT a OR NOT b.
  return group(node.join === 'and' ? 'or' : 'and', node.children.map(negateNode));
}

/**
 * Text → query. Never throws: an unbalanced parenthesis is closed, a stray `OR` is ignored, so what
 * someone is half-way through typing still parses.
 */
export function parseQuery(text: string): Query {
  const tokens = tokenize(text);
  let pos = 0;

  // expression := and ('OR' and)* ;  and := factor+ ;  factor := term | '(' expression ')'
  function expression(): QueryNode {
    const ors: QueryNode[] = [];
    let ands: QueryNode[] = [];
    while (pos < tokens.length) {
      const token = tokens[pos];
      if (token.type === 'close') break;
      pos++;
      if (token.type === 'or') {
        if (ands.length) ors.push(group('and', ands));
        ands = [];
      } else if (token.type === 'open') {
        const inner = expression();
        if (tokens[pos]?.type === 'close') pos++;
        ands.push(token.negate ? negateNode(inner) : inner);
      } else {
        ands.push(termToCondition(token.text, token.negate));
      }
    }
    if (ands.length) ors.push(group('and', ands));
    return ors.length === 1 ? ors[0] : group('or', ors);
  }

  const children: QueryNode[] = [];
  while (pos < tokens.length) {
    children.push(expression());
    if (tokens[pos]?.type === 'close') pos++; // a stray `)`
  }
  const root = simplify(group('and', children));
  return root.kind === 'group' && root.join === 'and' ? root : group('and', [root]);
}

// ---------------------------------------------------------------- formatting

const OPERATOR_TEXT: Readonly<Record<QueryOperator, string>> = { eq: '', contains: '~', starts: '', ends: '*', gt: '>', gte: '>=', lt: '<', lte: '<=', between: '', blank: '' };

function quote(value: string): string {
  return value === '' || /[\s()"]/.test(value) || value === 'OR' ? `"${value.replaceAll('"', '')}"` : value;
}

/** One node as text, the way `parseQuery` reads it back. */
export function formatNode(node: QueryNode, parentJoin: QueryJoin | null = null): string {
  if (node.kind === 'condition') {
    const sign = node.negate ? '-' : '';
    if (node.field === null) return `${sign}${quote(node.value)}`;
    if (node.op === 'blank') return `${node.negate ? 'has' : 'no'}:${node.field}`;
    if (node.op === 'between') return `${sign}${node.field}:${node.value.replace(/[\s"]/g, '')}`;
    return `${sign}${node.field}:${OPERATOR_TEXT[node.op]}${quote(node.value)}${node.op === 'starts' ? '*' : ''}`;
  }
  const text = node.children.map((child) => formatNode(child, node.join)).join(node.join === 'or' ? ' OR ' : ' ');
  return parentJoin !== null && node.children.length > 1 ? `(${text})` : text;
}

/** Query → text; `parseQuery(formatQuery(q))` gives `q` back (simplified). */
export function formatQuery(query: Query): string {
  return query.children.map((child) => formatNode(child, query.children.length > 1 ? 'and' : null)).join(' ');
}

// ---------------------------------------------------------------- editing helpers

/** The query with `node` appended at the root (a parsed root's children are spliced in). */
export function addToQuery(query: Query, addition: Query | QueryNode): Query {
  const nodes = addition.kind === 'group' && addition.join === 'and' ? addition.children : [addition];
  return group('and', [...query.children, ...nodes]);
}

/** The query without its top-level child at `index`, as a new `and` group; the same query if `index` matches nothing. */
export function removeFromQuery(query: Query, index: number): Query {
  return group('and', query.children.filter((_, i) => i !== index));
}

/** Drops conditions without a value and groups left empty — what the builder applies. */
export function pruneQuery(query: Query): Query {
  function prune(node: QueryNode): QueryNode | null {
    if (node.kind === 'condition') return node.value.trim() === '' && node.op !== 'blank' ? null : node;
    const children = node.children.map(prune).filter((child): child is QueryNode => child !== null);
    return children.length ? group(node.join, children) : null;
  }
  const children = query.children.map(prune).filter((child): child is QueryNode => child !== null);
  return group('and', children);
}

/** The field keys a query names that `fields` does not know. */
export function unknownFields(node: QueryNode, fields: readonly QueryField<never>[]): readonly string[] {
  if (node.kind === 'condition') return node.field !== null && !fields.some((f) => f.key === node.field) ? [node.field] : [];
  return node.children.flatMap((child) => unknownFields(child, fields));
}

// ---------------------------------------------------------------- evaluation

export interface MatchOptions {
  /** Words a value may use for a known value, e.g. `{ me: 'Ana Silva' }` for `assignee:me`. */
  readonly variables?: Readonly<Record<string, string>>;
  /** What `today` and `last-7d` count from, in epoch ms (the demo clock); default the real now. */
  readonly now?: number;
}

/** A compiled query: one call per row, everything that does not depend on the row worked out once. */
export type QueryPredicate<T> = (row: T) => boolean;

function asList(value: unknown): readonly unknown[] {
  return Array.isArray(value) ? value : [value];
}

/** Null, undefined, an empty string or an empty list. */
export function isBlank(value: unknown): boolean {
  return value === null || value === undefined || value === '' || (Array.isArray(value) && value.length === 0);
}

function startOfDay(ms: number): number {
  const date = new Date(ms);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

function addDays(ms: number, days: number): number {
  const date = new Date(ms);
  date.setDate(date.getDate() + days);
  return date.getTime();
}

/** A date-only text (`2026-10-08`) is a local day; anything else as `Date` reads it. */
function timeOf(value: unknown): number {
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'number') return value;
  if (typeof value !== 'string') return Number.NaN;
  const day = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return day ? new Date(Number(day[1]), Number(day[2]) - 1, Number(day[3])).getTime() : new Date(value).getTime();
}

/**
 * The period a date value names, `[start, end)` in epoch ms: a year, month or day (local time), a
 * relative word (`today`, `this-month`, `last-7d`, …), or an instant (one millisecond). `null`
 * when it is none of these.
 */
export function datePeriod(value: string, now: number = Date.now()): readonly [number, number] | null {
  const today = startOfDay(now);
  const text = value.trim().toLowerCase();
  const relative = /^(last|next)-(\d+)d$/.exec(text);
  if (relative) {
    const days = Math.max(1, Number(relative[2]));
    return relative[1] === 'last' ? [addDays(today, 1 - days), addDays(today, 1)] : [today, addDays(today, days)];
  }
  switch (text) {
    case 'today':
      return [today, addDays(today, 1)];
    case 'yesterday':
      return [addDays(today, -1), today];
    case 'this-week': {
      const monday = addDays(today, -((new Date(today).getDay() + 6) % 7));
      return [monday, addDays(monday, 7)];
    }
    case 'this-month': {
      const date = new Date(today);
      return [new Date(date.getFullYear(), date.getMonth(), 1).getTime(), new Date(date.getFullYear(), date.getMonth() + 1, 1).getTime()];
    }
    case 'this-year': {
      const year = new Date(today).getFullYear();
      return [new Date(year, 0, 1).getTime(), new Date(year + 1, 0, 1).getTime()];
    }
  }
  const part = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(text);
  if (part) {
    const year = Number(part[1]);
    if (part[3]) {
      const start = new Date(year, Number(part[2]) - 1, Number(part[3])).getTime();
      return [start, addDays(start, 1)];
    }
    if (part[2]) return [new Date(year, Number(part[2]) - 1, 1).getTime(), new Date(year, Number(part[2]), 1).getTime()];
    return [new Date(year, 0, 1).getTime(), new Date(year + 1, 0, 1).getTime()];
  }
  const instant = new Date(value).getTime();
  return Number.isNaN(instant) ? null : [instant, instant + 1];
}

function splitRange(value: string): readonly [string, string] {
  const at = value.indexOf('..');
  return at < 0 ? [value, value] : [value.slice(0, at), value.slice(at + 2)];
}

function toNumber(text: string): number {
  return text.trim() === '' ? Number.NaN : Number(text.replace(',', '.'));
}

function compareWith(op: QueryOperator, a: number, e: number): boolean | null {
  switch (op) {
    case 'eq':
      return a === e;
    case 'gt':
      return a > e;
    case 'gte':
      return a >= e;
    case 'lt':
      return a < e;
    case 'lte':
      return a <= e;
    default:
      return null;
  }
}

/** The test one value of a field gets, built once per condition. */
function compileTest(type: QueryFieldType, op: QueryOperator, expected: string, now: number): (actual: unknown) => boolean {
  const lower = expected.toLocaleLowerCase();
  const textTest = (text: string): boolean => {
    const a = text.toLocaleLowerCase();
    switch (op) {
      case 'eq':
        return a === lower;
      case 'contains':
        return a.includes(lower);
      case 'starts':
        return a.startsWith(lower);
      case 'ends':
        return a.endsWith(lower);
      case 'between': {
        const [from, to] = splitRange(lower);
        return a.localeCompare(from) >= 0 && a.localeCompare(to) <= 0;
      }
      default:
        return compareWith(op, a.localeCompare(lower), 0) ?? false;
    }
  };
  if (type === 'number') {
    if (op === 'contains' || op === 'starts' || op === 'ends') return (actual) => textTest(String(actual));
    if (op === 'between') {
      const [fromText, toText] = splitRange(expected);
      const from = fromText.trim() === '' ? Number.NEGATIVE_INFINITY : toNumber(fromText);
      const to = toText.trim() === '' ? Number.POSITIVE_INFINITY : toNumber(toText);
      if (Number.isNaN(from) || Number.isNaN(to)) return () => false;
      const [low, high] = from <= to ? [from, to] : [to, from];
      return (actual) => {
        const a = typeof actual === 'number' ? actual : Number(actual);
        return a >= low && a <= high;
      };
    }
    const e = toNumber(expected);
    if (Number.isNaN(e)) return () => false;
    return (actual) => {
      const a = typeof actual === 'number' ? actual : Number(actual);
      return !Number.isNaN(a) && (compareWith(op, a, e) ?? false);
    };
  }
  if (type === 'date') {
    const dateText = (actual: unknown): string => (actual instanceof Date ? actual.toISOString() : String(actual));
    if (op === 'contains' || op === 'starts' || op === 'ends') return (actual) => textTest(dateText(actual));
    const [fromText, toText] = op === 'between' ? splitRange(expected) : [expected, expected];
    const open = (text: string): readonly [number, number] | null => (op === 'between' && text.trim() === '' ? [Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY] : datePeriod(text, now));
    const from = open(fromText);
    const to = open(toText);
    if (!from || !to) return op === 'eq' ? (actual) => dateText(actual).startsWith(expected) : () => false;
    const [start, end] = [from[0], to[1]];
    return (actual) => {
      const t = timeOf(actual);
      if (Number.isNaN(t)) return false;
      switch (op) {
        case 'gt':
          return t >= end;
        case 'gte':
          return t >= start;
        case 'lt':
          return t < start;
        case 'lte':
          return t < end;
        default:
          return t >= start && t < end;
      }
    };
  }
  return (actual) => textTest(String(actual));
}

/**
 * The query as one function of a row — what a list calls 10,000 times per keystroke, so fields
 * are looked up, values lower-cased and date periods resolved once, here. A free-text condition
 * searches every text and enum field; a field the list does not know matches nothing (the chip
 * says so). An empty query matches everything.
 */
export function compileQuery<T>(query: QueryNode, fields: readonly QueryField<T>[], options: MatchOptions = {}): QueryPredicate<T> {
  const now = options.now ?? Date.now();
  const byKey = new Map(fields.map((field) => [field.key, field]));
  const textFields = fields.filter((field) => field.type === 'text' || field.type === 'enum');

  function build(node: QueryNode): QueryPredicate<T> {
    if (node.kind === 'group') {
      const children = node.children.map(build);
      if (children.length === 0) return () => true;
      if (children.length === 1) return children[0];
      return node.join === 'and' ? (row) => children.every((test) => test(row)) : (row) => children.some((test) => test(row));
    }
    const expected = options.variables?.[node.value] ?? node.value;
    let test: QueryPredicate<T>;
    if (node.field === null) {
      const needle = expected.toLocaleLowerCase();
      test = (row) => textFields.some((field) => asList(field.value(row)).some((value) => !isBlank(value) && String(value).toLocaleLowerCase().includes(needle)));
    } else {
      const field = byKey.get(node.field);
      if (!field) return () => false;
      if (node.op === 'blank') test = (row) => isBlank(field.value(row));
      else {
        const check = compileTest(field.type, node.op, expected, now);
        test = (row) => asList(field.value(row)).some((value) => value !== null && value !== undefined && check(value));
      }
    }
    return node.negate ? (row) => !test(row) : test;
  }

  return build(query);
}

/** Whether `row` passes `query` (see `compileQuery`; compile once to test many rows). */
export function matchesQuery<T>(row: T, query: QueryNode, fields: readonly QueryField<T>[], options: MatchOptions = {}): boolean {
  return compileQuery(query, fields, options)(row);
}

/** The rows that pass, in order; `query` empty → `rows` itself. */
export function filterRows<T>(rows: readonly T[], query: Query, fields: readonly QueryField<T>[], options?: MatchOptions): readonly T[] {
  if (query.children.length === 0) return rows;
  const test = compileQuery(query, fields, options);
  return rows.filter(test);
}
