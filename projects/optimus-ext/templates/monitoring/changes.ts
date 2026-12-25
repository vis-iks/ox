import type { Board, Panel } from './model';
import { count } from './words';

/** What is different between two versions of a dashboard, in words. */
export interface Change {
  readonly kind: 'add' | 'remove' | 'change';
  readonly text: string;
}
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
const KINDS = { lines: 'a chart', number: 'a number', gauge: 'a gauge', bars: 'bars', table: 'a table', heat: 'a heat map', states: 'states', logs: 'a log', text: 'a text', alerts: 'a list of alerts' } as const;

function panelChanges(before: Panel, after: Panel): readonly string[] {
  const name = after.title || 'A panel without a title';
  const all: string[] = [];
  if (before.title !== after.title) all.push(`${before.title || 'A panel'} is called ${after.title || 'nothing'} now`);
  if (before.kind !== after.kind) all.push(`${name} is ${KINDS[after.kind]} now`);
  if (!same(before.queries, after.queries)) all.push(before.queries.length === after.queries.length ? `${name} asks something else` : `${name} has ${count(after.queries.length, 'query', 'queries')} now`);
  if (!same(before.options, after.options) && before.kind === after.kind) all.push(`${name} looks different`);
  if (before.html !== after.html) all.push(`The text of ${name} is changed`);
  if (before.note !== after.note || before.source !== after.source) all.push(`${name}: ${before.source === after.source ? 'the description' : 'the source'} is changed`);
  if (before.repeat !== after.repeat) all.push(after.repeat ? `${name} is there for each ${after.repeat}` : `${name} is there once`);
  return all;
}

export function changesBetween(before: Board, after: Board): readonly Change[] {
  const all: Change[] = [];
  const say = (kind: Change['kind'], text: string): void => void all.push({ kind, text });
  if (before.title !== after.title) say('change', `The dashboard is called ${after.title} now`);
  if (before.note !== after.note) say('change', 'The description is changed');
  if (before.folder !== after.folder) say('change', 'It is in another folder');
  if (!same(before.tags, after.tags)) say('change', `Its tags are ${after.tags.join(', ') || 'gone'}`);
  if (before.from !== after.from || before.to !== after.to) say('change', 'It opens with another time');
  if (before.refresh !== after.refresh) say('change', after.refresh ? `It refreshes every ${after.refresh < 60 ? `${after.refresh} s` : `${after.refresh / 60} min`}` : 'It does not refresh by itself');
  if (!same(before.marks, after.marks)) say('change', 'It shows other marks');

  const variables = new Map(before.variables.map((own) => [own.name, own]));
  for (const own of after.variables) {
    if (!variables.has(own.name)) say('add', `The variable $${own.name}`);
    else if (!same({ ...variables.get(own.name)!, value: [] }, { ...own, value: [] })) say('change', `The variable $${own.name} is changed`);
    else if (!same(variables.get(own.name)!.value, own.value)) say('change', `$${own.name} starts with something else`);
  }
  for (const { name } of before.variables) if (!after.variables.some((own) => own.name === name)) say('remove', `The variable $${name}`);

  const rows = new Map(before.sections.map((own) => [own.id, own]));
  for (const { id, title, folded } of after.sections) {
    if (!rows.has(id)) say('add', `The row ${title || 'without a title'}`);
    else if (rows.get(id)!.title !== title) say('change', `The row ${rows.get(id)!.title || 'at the top'} is called ${title || 'nothing'} now`);
    else if (rows.get(id)!.folded !== folded) say('change', `The row ${title} opens ${folded ? 'folded' : 'unfolded'}`);
  }
  for (const { id, title } of before.sections) if (!after.sections.some((own) => own.id === id)) say('remove', `The row ${title || 'without a title'}`);
  const kept = after.sections.filter(({ id }) => rows.has(id)).map(({ id }) => id);
  if (!same(kept, before.sections.map(({ id }) => id).filter((id) => kept.includes(id)))) say('change', 'The rows are in another order');

  const where = (own: Board): ReadonlyMap<string, { readonly panel: Panel; readonly row: string }> => new Map(own.sections.flatMap(({ id, panels }) => panels.map((panel) => [panel.id, { panel, row: id }] as const)));
  const [old, now] = [where(before), where(after)];
  const moved: string[] = [];
  for (const [id, { panel, row }] of now) {
    const was = old.get(id);
    if (!was) say('add', `The panel ${panel.title || 'without a title'}`);
    else {
      for (const text of panelChanges(was.panel, panel)) say('change', text);
      if (was.row !== row || !same(was.panel.spot, panel.spot)) moved.push(panel.title || 'a panel');
    }
  }
  for (const [id, { panel }] of old) if (!now.has(id)) say('remove', `The panel ${panel.title || 'without a title'}`);
  if (moved.length) say('change', moved.length > 3 ? `${moved.length} panels have another place or size` : `${moved.join(', ')} ${moved.length === 1 ? 'has' : 'have'} another place or size`);
  return all;
}
