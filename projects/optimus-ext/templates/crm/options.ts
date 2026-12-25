import { Injectable, inject } from '@angular/core';
import type { PickerItem } from 'optimus-ext/item-picker';
import { Book, idOf } from './book';
import { Desk } from './desk';
import type { Company, Contact, Deal, Ref } from './model';
import { INDUSTRIES, RECORDS, SOURCES, STANDINGS } from './names';
import { count } from './words';

/** The fields you choose from a list, wherever that is: in a table, on a record, or for many records at once. */
export type Field = 'owner' | 'stage' | 'standing' | 'source' | 'industry' | 'company';
export const FIELD_NAMES: Readonly<Record<Field, string>> = { owner: 'Owner', stage: 'Stage', standing: 'Is', source: 'Source', industry: 'Industry', company: 'Company' };
/** Stands for no value, as a list needs an id for that too. */
export const NONE = 'none';
type Values = Partial<Deal> & Partial<Contact> & Partial<Company>;

@Injectable()
export class Options {
  private readonly book = inject(Book);
  private readonly desk = inject(Desk);

  of(field: Field): readonly PickerItem[] {
    const plain = (all: readonly string[]): readonly PickerItem[] => all.map((label) => ({ id: label, label }));
    switch (field) {
      case 'owner': return [...this.desk.team.map(({ id, name, role }) => ({ id, label: name, detail: role })), { id: NONE, label: 'Nobody yet' }];
      case 'stage': return this.desk.stages().map(({ id, name, end }) => ({ id, label: name, ...(end && { icon: end === 'won' ? 'pi pi-trophy' : 'pi pi-times-circle' }) }));
      case 'standing': return Object.entries(STANDINGS).map(([id, { name }]) => ({ id, label: name }));
      case 'source': return plain(SOURCES);
      case 'industry': return plain(INDUSTRIES);
      case 'company': return [...this.book.companies().map(({ id, name, city }) => ({ id, label: name, detail: city })).sort((a, b) => a.label.localeCompare(b.label)), { id: NONE, label: 'None' }];
    }
  }
  idOf(record: Values, field: Field): string {
    return record[field] || NONE;
  }
  nameOf(record: Values, field: Field): string {
    const id = this.idOf(record, field);
    return this.of(field).find((own) => own.id === id)?.label ?? 'none';
  }

  /** Changes the field in these records. A deal that ends asks how first. */
  set(refs: readonly Ref[], field: Field, id: string): void {
    const end = field === 'stage' ? this.desk.stage(id).end : undefined;
    if (end && refs.length === 1) return this.desk.closing.set({ deal: idOf(refs[0]), end });
    const names = refs.length === 1 ? this.book.nameOf(refs[0]) : count(refs.length, RECORDS[refs[0].split('/')[0] as keyof typeof RECORDS].name.toLowerCase(), RECORDS[refs[0].split('/')[0] as keyof typeof RECORDS].page);
    const label = this.of(field).find((own) => own.id === id)?.label ?? '';
    const text = field === 'owner' ? (id === NONE ? 'without an owner' : `for ${label}`) : field === 'stage' ? `in ${label}` : field === 'standing' ? label.toLowerCase() : label;
    this.book.set(refs, { [field]: id === NONE ? (field === 'owner' || field === 'company' ? null : '') : id }, `${names}: ${text}`);
  }
}
