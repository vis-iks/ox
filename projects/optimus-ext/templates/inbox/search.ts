import { type Query, type QueryField, type QueryNode, compileQuery, condition, group } from 'optimus-ext/query';
import { richTextToPlain } from 'optimus-ext/rich-text';
import type { Item, Label, Person } from './types';

/** What a search can name: `from:Ada has:file label:Museum trains`. */
export function searchFields(people: readonly Person[], labels: readonly Label[]): readonly QueryField<Item>[] {
  const nameOf = (id: string) => people.find((person) => person.id === id);
  const names = people.map((person) => person.name);
  const naming = (ids: readonly string[]) => ids.flatMap((id) => [nameOf(id)?.name, nameOf(id)?.email]);
  return [
    { key: 'from', label: 'From', type: 'text', values: names, value: (item) => naming(item.letters.map((letter) => letter.from)) },
    { key: 'to', label: 'To', type: 'text', values: names, value: (item) => naming(item.letters.flatMap((letter) => [...letter.to, ...(letter.cc ?? [])])) },
    { key: 'subject', label: 'Subject', type: 'text', value: (item) => item.title },
    { key: 'words', label: 'In the text', type: 'text', value: (item) => item.letters.map((letter) => richTextToPlain(letter.html)) },
    { key: 'file', label: 'File', type: 'text', value: (item) => item.letters.flatMap((letter) => (letter.files ?? []).map((file) => file.name)) },
    { key: 'invitation', label: 'Invitation', type: 'text', value: (item) => item.letters.flatMap((letter) => letter.invite?.title ?? []) },
    { key: 'task', label: 'Task', type: 'text', value: (item) => (item.task ? item.title : null) },
    { key: 'is', label: 'Is', type: 'enum', options: ['unread', 'starred', 'later', 'done'], value: (item) => [item.unread && 'unread', item.starred && 'starred', item.until && 'later', item.folder === 'done' && 'done'].filter(Boolean) },
    { key: 'label', label: 'Label', type: 'enum', options: labels.map((label) => label.name), value: (item) => item.labels.map((id) => labels.find((label) => label.id === id)?.name) },
    { key: 'date', label: 'Date', type: 'date', value: (item) => item.letters.at(-1)!.at },
  ];
}

/** A name or a word is enough: `from:nora` finds Nora Smit. */
function loose(node: QueryNode, fields: readonly QueryField<Item>[]): QueryNode {
  if (node.kind === 'group') return { ...node, children: node.children.map((child) => loose(child, fields)) };
  return node.op === 'eq' && fields.some((field) => field.key === node.field && field.type === 'text') ? { ...node, op: 'contains' } : node;
}

/** What a search finds: everything but spam and the bin, the newest first. */
export function findItems(items: readonly Item[], query: Query, fields: readonly QueryField<Item>[]): readonly Item[] {
  const test = compileQuery(loose(query, fields), fields);
  return items.filter((item) => item.folder !== 'spam' && item.folder !== 'trash' && test(item));
}

/** All that came from one person. */
export const fromPerson = (person: Person): Query => group('and', [condition('from', person.name)]);
