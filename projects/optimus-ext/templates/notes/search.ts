import { type QueryCondition, type QueryNode, parseQuery } from 'optimus-ext/query';
import type { Facts, PropertyValue, VaultFile } from './model';
import { pathOf } from './paths';

/** A note as the search sees it. */
export interface Searched {
  readonly file: VaultFile;
  readonly facts: Facts;
}
/** Found words in a line, from and to which letter. */
export type Range = readonly [from: number, to: number];
export interface FoundLine {
  readonly line: number;
  readonly text: string;
  readonly ranges: readonly Range[];
}
export interface Hit {
  readonly file: VaultFile;
  readonly lines: readonly FoundLine[];
  /** How many times the words were found. */
  readonly count: number;
}
type Found = ReadonlyMap<number, readonly Range[]>;
type Finder = (text: string) => readonly Range[];
const NOWHERE: Found = new Map();

/** What `/…/`, `line:(a b)` and `[status:draft]` are in the words of the query component. */
function plainQuery(text: string): string {
  return text
    .replace(/(^|[\s(:-])\/((?:[^/\\"]|\\.)+)\/(?=[\s)]|$)/g, '$1"/$2/"')
    .replace(/(^|[\s(-])\[([A-Za-z_][\w.-]*)(?::\s*([^\]"]*?)\s*)?\]/g, (_, before, name, value) => `${before}${!value ? `has:${name}` : /^[<>]/.test(value) ? `${name}:${value.replace(/\s+/g, '')}` : `${name}:"${value}"`}`)
    .replace(/\b(line|section|block|task|task-todo|task-done|content|file|path):\(([^()"]*)\)/g, '$1:"$2"');
}

/** Finds these words anywhere, whatever their capitals, or what a pattern between slashes means. */
function finder(value: string, exact = false): Finder {
  const [, pattern] = /^\/(.+)\/$/.exec(value) ?? [];
  let words: RegExp;
  try {
    words = new RegExp(pattern ?? value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), exact ? 'gu' : 'giu');
  } catch {
    return () => [];
  }
  return (text) => (value ? [...text.matchAll(words)].filter(([own]) => own).map((own) => [own.index, own.index + own[0].length] as const) : []);
}
const join = (...all: readonly Found[]): Found => {
  const joined = new Map<number, Range[]>();
  for (const found of all) for (const [line, ranges] of found) joined.set(line, [...(joined.get(line) ?? []), ...ranges]);
  return joined;
};
/** The lines on which all of these words are, each with their places. */
function linesWith(value: string, lines: readonly (readonly [number, string])[], exact = false): Found | null {
  const finders = /^\/.+\/$/.test(value) ? [finder(value)] : value.split(/\s+/).filter(Boolean).map((word) => finder(word, exact));
  const found = new Map<number, readonly Range[]>();
  for (const [line, text] of lines) {
    const own = finders.map((find) => find(text));
    if (own.every((ranges) => ranges.length)) found.set(line, own.flat());
  }
  return found.size ? found : null;
}

const numbered = (lines: readonly string[]): readonly (readonly [number, string])[] => lines.map((text, line) => [line, text] as const);
function property({ field, op, value }: QueryCondition, { facts }: Searched): Found | null {
  const own = facts.properties.find(({ name }) => name.toLowerCase() === field!.toLowerCase());
  const line = own ? facts.lines.findIndex((text) => text.startsWith(`${own.name}:`)) : -1;
  const place: Found = new Map([[line, []]]);
  const empty = !own || own.value === '' || (Array.isArray(own.value) && !own.value.length);
  if (op === 'blank') return empty ? NOWHERE : null;
  if (!own || empty) return null;
  const text = (one: PropertyValue) => String(one).toLowerCase();
  const values = Array.isArray(own.value) ? own.value.map(text) : [text(own.value)];
  const asked = value.toLowerCase();
  const order = (one: string) => (Number.isFinite(Number(one)) && Number.isFinite(Number(asked)) ? Number(one) - Number(asked) : one.localeCompare(asked));
  const [low, high] = asked.split('..');
  const is = (one: string): boolean =>
    op === 'gt' ? order(one) > 0
    : op === 'gte' ? order(one) >= 0
    : op === 'lt' ? order(one) < 0
    : op === 'lte' ? order(one) <= 0
    : op === 'between' ? (!low || Number(one) >= Number(low) || one >= low) && (!high || Number(one) <= Number(high) || one <= high)
    : one.includes(asked);
  return values.some(is) ? place : null;
}

function conditionIn(condition: QueryCondition, note: Searched): Found | null {
  const { file, facts } = note;
  const { field, value } = condition;
  const lines = numbered(facts.lines);
  const some = (found: boolean): Found | null => (found ? NOWHERE : null);
  switch (field?.toLowerCase()) {
    case undefined: {
      // Words between quotes stay together, so they are looked for as one.
      const find = finder(value);
      const found = new Map(lines.map(([line, text]) => [line, find(text)] as const).filter(([, ranges]) => ranges.length));
      return found.size ? found : some(find(file.name).length > 0);
    }
    case 'file':
      return some(finder(value)(file.name).length > 0);
    case 'path':
      return some(finder(value.replace(/^\//, ''))(pathOf(file)).length > 0);
    case 'content':
      return linesWith(value, lines);
    case 'match-case': {
      const find = finder(value, true);
      const found = new Map(lines.map(([line, text]) => [line, find(text)] as const).filter(([, ranges]) => ranges.length));
      return found.size ? found : null;
    }
    case 'tag':
    case 'tags': {
      const asked = value.replace(/^#/, '').toLowerCase();
      const own = facts.tags.filter(({ name }) => name.toLowerCase() === asked || name.toLowerCase().startsWith(`${asked}/`) || (!asked && !!name));
      return own.length ? join(...own.map(({ name, line }) => new Map([[line, finder(name)(facts.lines[line] ?? '')]]))) : null;
    }
    case 'line':
      return linesWith(value, lines);
    case 'block':
    case 'section': {
      // All words between two headings, or between two empty lines.
      const ends = new Set(field === 'section' ? facts.headings.map(({ line }) => line) : lines.filter(([, text]) => !text.trim()).map(([line]) => line));
      const parts: (readonly [number, string])[][] = [[]];
      for (const one of lines) {
        if (ends.has(one[0])) parts.push([]);
        parts.at(-1)!.push(one);
      }
      const words = value.split(/\s+/).filter(Boolean);
      const own = parts.flatMap((part) => {
        const found = words.map((word) => linesWith(word, part));
        return found.length && found.every((one) => one) ? (found as Found[]) : [];
      });
      return own.length ? join(...own) : null;
    }
    case 'task':
    case 'task-todo':
    case 'task-done': {
      const own = facts.tasks.filter(({ done }) => field === 'task' || done === (field === 'task-done')).map(({ line }) => [line, facts.lines[line]] as const);
      if (!value) return own.length ? new Map(own.map(([line]) => [line, []])) : null;
      return linesWith(value, own);
    }
    case 'is':
      return some(value === 'orphan' ? !facts.links.length : value === 'empty' && !facts.words);
    default:
      return property(condition, note);
  }
}
function find(node: QueryNode, note: Searched): Found | null {
  if (node.kind === 'condition') {
    const found = conditionIn(node, note);
    return node.negate ? (found ? null : NOWHERE) : found;
  }
  const found = node.children.map((child) => find(child, note));
  if (node.join === 'or') return found.some((one) => one) ? join(...found.filter((one) => one !== null)) : null;
  return found.every((one) => one) ? join(...(found as Found[])) : null;
}

/** Whether a note answers a query; for the groups and the filter of the graph. */
export function matcher(text: string): (note: Searched) => boolean {
  const query = parseQuery(plainQuery(text));
  return (note) => !!find(query, note);
}
/** The notes that answer a query, with the lines on which they do. */
export function search(text: string, notes: readonly Searched[]): readonly Hit[] {
  if (!text.trim()) return [];
  const query = parseQuery(plainQuery(text));
  return notes.flatMap((note) => {
    const found = find(query, note);
    if (!found) return [];
    const lines = [...found].filter(([line]) => line >= 0).sort(([a], [b]) => a - b).map(([line, ranges]) => ({ line, text: note.facts.lines[line] ?? '', ranges: merged(ranges) }));
    return [{ file: note.file, lines, count: lines.reduce((sum, { ranges }) => sum + Math.max(1, ranges.length), 0) || 1 }];
  });
}
/** Two that touch become one, so no letter is marked twice. */
function merged(ranges: readonly Range[]): readonly Range[] {
  const all: Range[] = [];
  for (const [from, to] of [...ranges].sort((a, b) => a[0] - b[0])) {
    const last = all.at(-1);
    if (last && from <= last[1]) all[all.length - 1] = [last[0], Math.max(last[1], to)];
    else all.push([from, to]);
  }
  return all;
}

/** A line cut in parts, so the found words can be marked. A long line begins shortly before the first of them. */
export function pieces({ text, ranges }: FoundLine, room = 160): readonly { readonly text: string; readonly found: boolean }[] {
  const start = text.length > room && ranges.length ? Math.max(0, text.lastIndexOf(' ', Math.max(0, ranges[0][0] - 40)) + 1) : 0;
  const end = Math.min(text.length, start + room);
  const out: { text: string; found: boolean }[] = [];
  let at = start;
  for (const [from, to] of ranges) {
    if (from >= end) break;
    out.push({ text: text.slice(at, from), found: false }, { text: text.slice(from, to), found: true });
    at = to;
  }
  out.push({ text: text.slice(at, end) + (end < text.length ? '…' : ''), found: false });
  if (start) out[0] = { ...out[0], text: `…${out[0].text}` };
  return out.filter((piece) => piece.text);
}
