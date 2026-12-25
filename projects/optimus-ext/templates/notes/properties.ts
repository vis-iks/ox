import type { Property, PropertyKind, PropertyValue } from './model';
import { isDay } from './words';

/** The lines between two times `---` at the top of a note, and the text under them. Together they are the note. */
export interface Parts {
  readonly front: string;
  readonly body: string;
}
export function splitNote(text: string): Parts {
  const front = /^---\n(?:[\s\S]*?\n)?---[ \t]*(?:\n+|$)/.exec(text)?.[0] ?? '';
  return { front, body: text.slice(front.length) };
}

/** These are always a list, whatever is written. */
const LISTS = ['tags', 'aliases', 'cssclasses'];
/** One property with the lines it takes: its own, and those of its list. */
interface Entry {
  readonly name: string;
  readonly from: number;
  readonly to: number;
  readonly value: string;
  readonly items: readonly string[];
}

function entriesOf(front: string): { readonly lines: readonly string[]; readonly entries: readonly Entry[] } {
  const lines = front.trimEnd().split('\n').slice(1, -1);
  const entries: Entry[] = [];
  for (let at = 0; at < lines.length; at++) {
    const [, name, value] = /^([^\s:#-][^:]*):(?:\s+(.*))?$/.exec(lines[at]) ?? [];
    if (!name) continue;
    const from = at;
    const items: string[] = [];
    while (/^\s*- /.test(lines[at + 1] ?? '')) items.push(lines[++at].replace(/^\s*- /, ''));
    entries.push({ name: name.trim(), from, to: at + 1, value: (value ?? '').trim(), items });
  }
  return { lines, entries };
}
const plain = (value: string): string => (/^(["']).*\1$/.test(value) ? value.slice(1, -1).replace(/\\"/g, '"') : value).trim();
/** The words of `[a, "b, c"]`. */
const listed = (value: string): readonly string[] => [...value.replace(/^\[|\]$/g, '').matchAll(/\s*("(?:[^"\\]|\\.)*"|'[^']*'|\[\[[^\]]*\]\]|[^,]+)(?:,|$)/g)].map(([, one]) => plain(one)).filter(Boolean);

function kindOf(name: string, value: string, items: readonly string[]): PropertyKind {
  if (LISTS.includes(name.toLowerCase()) || items.length || /^\[(?!\[).*\]$/.test(value) || value === '[]') return 'list';
  if (value === 'true' || value === 'false') return 'checkbox';
  if (value !== '' && Number.isFinite(Number(value))) return 'number';
  return isDay(value) ? 'date' : 'text';
}

export function readProperties(front: string): readonly Property[] {
  if (!front) return [];
  return entriesOf(front).entries.map(({ name, value, items }) => {
    const kind = kindOf(name, value, items);
    if (kind === 'list') return { name, kind, value: items.length ? items.map(plain).filter(Boolean) : listed(value) };
    return { name, kind, value: kind === 'checkbox' ? value === 'true' : kind === 'number' ? Number(value) : plain(value) };
  });
}

/** In YAML a colon, a bracket or a sign at the start means something: between quotes it is only text. */
const safe = (text: string): string => (/^[[\]{}>|*&!%#`@,?"'-]|: |:$| #|^(true|false|null)$/.test(text) ? `"${text.replace(/"/g, '\\"')}"` : text);
function written(name: string, value: PropertyValue): readonly string[] {
  if (Array.isArray(value)) return value.length ? [`${name}:`, ...value.map((one) => `  - ${safe(one)}`)] : [`${name}: []`];
  const text = typeof value === 'string' ? safe(value) : String(value);
  return [text === '' ? `${name}:` : `${name}: ${text}`];
}
function withLines(body: string, lines: readonly string[]): string {
  return lines.length ? `---\n${lines.join('\n')}\n---\n${body.startsWith('\n') || !body ? '' : '\n'}${body}` : body.replace(/^\n+/, '');
}
/** Changes the lines of one property and leaves all others as they were written. */
function changeLines(text: string, name: string, next: readonly string[]): string {
  const { front, body } = splitNote(text);
  if (!front) return withLines(body, next);
  const { lines, entries } = entriesOf(front);
  const own = entries.find((entry) => entry.name === name);
  const changed = own ? [...lines.slice(0, own.from), ...next, ...lines.slice(own.to)] : [...lines, ...next];
  return withLines(body, changed);
}

/** The note with this property set; a new one goes to the end. */
export const setProperty = (text: string, name: string, value: PropertyValue): string => changeLines(text, name, written(name, value));
export const removeProperty = (text: string, name: string): string => changeLines(text, name, []);
export function renameProperty(text: string, from: string, to: string): string {
  const own = readProperties(splitNote(text).front).find(({ name }) => name === from);
  return own ? changeLines(text, from, written(to, own.value)) : text;
}
/** The value as another kind, as far as that goes: a text becomes a list of one. */
export function asKind(value: PropertyValue, kind: PropertyKind): PropertyValue {
  const words = Array.isArray(value) ? value.join(', ') : String(value);
  if (kind === 'list') return Array.isArray(value) ? value : words ? words.split(/\s*,\s*/) : [];
  if (kind === 'checkbox') return value === true || words === 'true' || words === 'yes';
  if (kind === 'number') return Number.parseFloat(words) || 0;
  if (kind === 'date') return isDay(words) ? words : '';
  return words;
}
