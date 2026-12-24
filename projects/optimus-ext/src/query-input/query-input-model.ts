import { type Query, type QueryField, type QueryNode, formatNode, unknownFields } from 'optimus-ext/query';

/** One suggestion under the field: a field's name, or a value after `field:`. */
export interface QuerySuggestion {
  /** A stable id within the list, for `aria-activedescendant`. */
  readonly id: string;
  /** What replaces the word being typed. */
  readonly insert: string;
  /** What is drawn first: the field's key (`status:`) or the value. */
  readonly label: string;
  /** What is drawn beside it: the field's name. */
  readonly detail: string;
  /** A complete term (a value): taking it adds the chip at once. */
  readonly complete: boolean;
}

/** One chip, with its words resolved. */
export interface QueryChip {
  /** The term as written in the text syntax (`-label:wontfix`). */
  readonly text: string;
  /** A `-field:value` condition. */
  readonly negated: boolean;
  /** A parenthesised group. */
  readonly group: boolean;
  /** Field keys the chip names that `fields` does not know. */
  readonly unknown: readonly string[];
  /** The chip's place in the query. */
  readonly index: number;
}

/** A piece of a chip's text, so the field, its value and the words between them can look different. */
export interface QueryChipPart {
  readonly text: string;
  /** `field` is a `status:` or `-label:`, `operator` an `OR` or a parenthesis, `value` the rest. */
  readonly kind: 'field' | 'operator' | 'value';
}

/** Splits a chip's text into fields, operators and values; joined again they are the same text. */
export function queryChipParts(text: string): readonly QueryChipPart[] {
  const parts: QueryChipPart[] = [];
  for (const [whole, field, operator] of text.matchAll(/(-?[\p{L}_][\p{L}\p{N}_.-]*:)|(\bOR\b|[()])|"[^"]*"|\s+|[^\s()":]+|./gu)) {
    const kind = field ? 'field' : operator ? 'operator' : 'value';
    const last = parts.at(-1);
    if (last?.kind === kind) parts[parts.length - 1] = { kind, text: last.text + whole };
    else parts.push({ kind, text: whole });
  }
  return parts;
}

/** The most suggestions shown at once. */
export const QUERY_SUGGESTION_LIMIT = 10;

/** The word under the caret at the end of the text: after the last space or `(` outside quotes. */
export function lastWord(text: string): { readonly start: number; readonly word: string } {
  let quoted = false;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '"') quoted = !quoted;
    else if (!quoted && (text[i] === ' ' || text[i] === '(')) start = i + 1;
  }
  return { start, word: text.slice(start) };
}

/** Whether quotes and parentheses in `text` are closed, so it can be turned into chips. */
export function isBalanced(text: string): boolean {
  let depth = 0;
  let quotes = 0;
  for (const ch of text) {
    if (ch === '"') quotes++;
    else if (quotes % 2 === 0 && ch === '(') depth++;
    else if (quotes % 2 === 0 && ch === ')') depth--;
  }
  return depth <= 0 && quotes % 2 === 0;
}

/** Whether typing this last character finished a plain `field:value` term, which becomes a chip at once. */
export function endsWithTerm(text: string): boolean {
  if (!text.endsWith(' ') || !isBalanced(text)) return false;
  const { word } = lastWord(text.trimEnd());
  return /^-?[A-Za-z_][\w.-]*:\S/.test(word) && !/\bOR\s*$/.test(text) && !text.includes('(');
}

/**
 * What the word being typed could become. With nothing typed yet, every field (so the syntax is
 * discoverable); a field's name while typing one; after `field:`, its values: an enum's `options`
 * or a field's suggested `values`, matching anywhere in the value, the ones that start with what is
 * typed first. `no:` and `has:` take a field's key. Nothing while a finished word has no space after it.
 */
export function querySuggestions(text: string, fields: readonly QueryField<never>[], idPrefix = 'q', limit = QUERY_SUGGESTION_LIMIT): readonly QuerySuggestion[] {
  const { word } = lastWord(text);
  if (!word && text.trim() && !text.endsWith(' ')) return [];
  const negate = word.startsWith('-') ? '-' : '';
  const bare = negate ? word.slice(1) : word;
  const colon = bare.indexOf(':');
  let list: Omit<QuerySuggestion, 'id'>[];
  if (colon < 0) {
    const needle = bare.toLocaleLowerCase();
    list = fields
      .filter((field) => !needle || field.key.toLocaleLowerCase().startsWith(needle) || field.label.toLocaleLowerCase().includes(needle))
      .map((field) => ({ insert: `${negate}${field.key}:`, label: `${negate}${field.key}:`, detail: field.label, complete: false }));
  } else {
    const key = bare.slice(0, colon);
    const partial = bare.slice(colon + 1).replace(/^"/, '').replace(/"$/, '').toLocaleLowerCase();
    const field = fields.find((candidate) => candidate.key === key);
    const values = !field && (key === 'no' || key === 'has') ? fields.map((candidate) => candidate.key) : [...new Set([...(field?.options ?? []), ...(field?.values ?? [])])];
    list = values
      .map((option) => ({ option, at: option.toLocaleLowerCase().indexOf(partial) }))
      .filter(({ option, at }) => at >= 0 && option.toLocaleLowerCase() !== partial)
      .sort((a, b) => (a.at === 0 ? 0 : 1) - (b.at === 0 ? 0 : 1))
      .map(({ option }) => {
        const value = /[\s()"]/.test(option) ? `"${option}"` : option;
        return { insert: `${negate}${key}:${value}`, label: option, detail: field?.label ?? key, complete: true };
      });
  }
  return list.slice(0, limit).map((suggestion, i) => ({ ...suggestion, id: `${idPrefix}-o${i}` }));
}

/** The chips of a query: one per top-level term, each flagged when it names an unknown field. */
export function queryChips(query: Query, fields: readonly QueryField<never>[]): readonly QueryChip[] {
  return query.children.map((node: QueryNode, index) => ({
    text: formatNode(node),
    // `has:x` is kept as "x is not blank", but reads as something that is there.
    negated: node.kind === 'condition' && node.negate && node.op !== 'blank',
    group: node.kind === 'group',
    unknown: unknownFields(node, fields),
    index,
  }));
}
