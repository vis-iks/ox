import type { Book } from './book';
import type { Desk } from './desk';
import type { Log } from './log';
import type { Company, Contact, Deal, RecordKind, Ref } from './model';
import { STANDINGS } from './names';
import { monthOf, sum } from './words';

/** What a cell shows; `pick` is a value you change on the spot. */
export type CellKind = 'text' | 'pick' | 'money' | 'number' | 'day' | 'ago' | 'record' | 'email' | 'phone' | 'next';
export interface Column {
  readonly id: string;
  readonly label: string;
  readonly kind: CellKind;
  readonly visible: boolean;
}
export type Row = { readonly ref: Ref; readonly name: string; readonly record: Deal | Contact | Company } & Readonly<Record<string, unknown>>;
export interface Stores {
  readonly book: Book;
  readonly desk: Desk;
  readonly log: Log;
}

const column = (id: string, label: string, kind: CellKind, visible = true): Column => ({ id, label, kind, visible });
export const COLUMNS: Readonly<Record<RecordKind, readonly Column[]>> = {
  deal: [column('stage', 'Stage', 'pick'), column('value', 'Value', 'money'), column('company', 'Company', 'record'), column('owner', 'Owner', 'pick'), column('closes', 'Expected', 'day'), column('next', 'Planned next', 'next'), column('source', 'Source', 'pick', false), column('made', 'Added', 'ago', false)],
  person: [column('company', 'Company', 'record'), column('role', 'What they do', 'text'), column('standing', 'Is', 'pick'), column('email', 'Email', 'email'), column('phone', 'Phone', 'phone', false), column('owner', 'Owner', 'pick'), column('last', 'Last contact', 'ago'), column('made', 'Added', 'ago', false)],
  company: [column('industry', 'Industry', 'pick'), column('city', 'City', 'text'), column('size', 'People', 'number', false), column('open', 'Open deals', 'money'), column('won', 'Bought', 'money'), column('owner', 'Owner', 'pick'), column('last', 'Last contact', 'ago'), column('made', 'Added', 'ago', false)],
};

/** The rows of a table, with the values it sorts by: a stage by its place on the board, not by its letters. */
export function rowsOf(kind: RecordKind, records: readonly (Deal | Contact | Company)[], { book, desk, log }: Stores): readonly Row[] {
  const order = desk.stages().map(({ id }) => id);
  const owner = (id: string | null) => id && desk.seller(id).name;
  if (kind === 'deal') return (records as readonly Deal[]).map((record) => {
    const { id, title: name, stage, value, company, closes, source, made } = record;
    return { ref: `deal/${id}`, name, record, stage: order.indexOf(stage), value, company: book.company(company)?.name ?? null, owner: owner(record.owner), closes, next: log.next(`deal/${id}`)?.due ?? null, source, made };
  });
  if (kind === 'person') return (records as readonly Contact[]).map((record) => {
    const { id, name, role, email, phone, company, standing, made } = record;
    return { ref: `person/${id}`, name, record, role, email, phone, company: book.company(company)?.name ?? null, standing: STANDINGS[standing].name, owner: owner(record.owner), last: log.last(`person/${id}`), made };
  });
  return (records as readonly Company[]).map((record) => {
    const { id, name, industry, city, size, made } = record;
    const deals = book.dealsOf(`company/${id}`);
    const worth = (own: readonly Deal[]) => sum(own.map(({ value }) => value));
    return { ref: `company/${id}`, name, record, industry, city, size, owner: owner(record.owner), open: worth(deals.filter(({ closed }) => !closed)), won: worth(deals.filter(({ stage }) => desk.stage(stage).end === 'won')), last: log.last(`company/${id}`), made };
  });
}

/** The table as text, for a file: what you see, in the order of the columns. */
export function textOf(row: Row, { id }: Column, desk: Desk): string | number | null {
  const value = row[id];
  if (id === 'stage') return desk.stage((row.record as Deal).stage).name;
  return typeof value === 'number' ? value : typeof value === 'string' ? (/^\d{4}-\d\d-\d\dT/.test(value) ? value.slice(0, 10) : value) : null;
}
export const fileName = (kind: string): string => `${kind}-${monthOf(new Date().toISOString())}.csv`;
