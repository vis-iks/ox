import { overrideFor, toneOf } from './drawn';
import type { Answer, Options, Panel, Tone, UnitId } from './model';
import { format, reduced } from './units';

export interface Column {
  readonly id: string;
  readonly name: string;
  readonly kind: 'label' | 'value' | 'trend';
}
export interface Cell {
  readonly text: string;
  /** What it is sorted by. */
  readonly value: number | string | null;
  readonly tone: Tone;
  readonly values?: readonly (number | null)[];
}
export type TableRow = Readonly<Record<string, Cell>>;

/** Puts lines with the same labels in one row: a column for each label, and one for each query. */
export function tableOf({ series }: Answer, { queries, options }: Pick<Panel, 'queries' | 'options'>): { readonly columns: readonly Column[]; readonly rows: readonly TableRow[] } {
  const names = [...new Set(series.flatMap(({ labels }) => Object.keys(labels)))];
  // A label that is the same everywhere says nothing, unless there is nothing else.
  const told = names.filter((name) => new Set(series.map(({ labels }) => labels[name])).size > 1);
  const labels = told.length ? told : names.slice(0, 1);
  const asked = queries.filter(({ id, hidden }) => !hidden && series.some(({ query }) => query === id));
  const nameFor = (id: string): string => {
    const own = queries.find((one) => one.id === id)!;
    return own.name && !own.name.includes('{{') ? own.name : asked.length > 1 ? own.id : 'Value';
  };
  const unitFor = (name: string, { unit }: Options): UnitId => overrideFor(options, name)?.unit ?? unit;
  const rows = new Map<string, Record<string, Cell>>();
  for (const { labels: own, query, values, name } of series) {
    const key = labels.length ? labels.map((label) => own[label]).join('\n') : asked.length > 1 ? '' : name;
    if (!rows.has(key)) rows.set(key, { ...Object.fromEntries(labels.map((label) => [label, { text: own[label] ?? '', value: own[label] ?? '', tone: 'none' as const }])), ...(labels.length || asked.length > 1 ? {} : { name: { text: name, value: name, tone: 'none' as const } }) });
    const value = reduced({ values }, options.reduce);
    const title = nameFor(query);
    const row = rows.get(key)!;
    row[query] = { text: format(value, unitFor(title, options), options.decimals), value, tone: overrideFor(options, title)?.unit ? 'none' : toneOf(value, options) };
    if (options.trend && query === asked[0]?.id) row['trend'] = { text: '', value, tone: 'none', values };
  }
  const first: readonly Column[] = labels.length ? labels.map((label) => ({ id: label, name: `${label[0].toUpperCase()}${label.slice(1)}`, kind: 'label' })) : asked.length > 1 ? [] : [{ id: 'name', name: 'Name', kind: 'label' }];
  return {
    columns: [...first, ...asked.map(({ id }) => ({ id, name: nameFor(id), kind: 'value' as const })), ...(options.trend && asked.length ? [{ id: 'trend', name: `${nameFor(asked[0].id)} over time`, kind: 'trend' as const }] : [])],
    rows: [...rows.values()],
  };
}

/** The numbers behind a chart: a row for each moment, a column for each line. */
export function momentsTable({ times, series }: Answer): { readonly heads: readonly string[]; readonly rows: readonly { readonly at: number; readonly values: readonly (number | null)[] }[] } {
  return { heads: series.map(({ name }) => name), rows: times.map((at, own) => ({ at, values: series.map(({ values }) => values[own]) })) };
}
/** The same for a spreadsheet. */
export function csvOf(answer: Answer): string {
  const quoted = (text: string): string => (/[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text);
  const { heads, rows } = momentsTable(answer);
  return [['time', ...heads].map(quoted).join(','), ...rows.map(({ at, values }) => [new Date(at).toISOString(), ...values.map((value) => value ?? '')].join(','))].join('\n');
}
