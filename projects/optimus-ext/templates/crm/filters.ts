import { Injectable, type Signal, computed, inject, signal } from '@angular/core';
import { EMPTY_QUERY, type QueryField, type QueryGroup, compileQuery, formatQuery, parseQuery } from 'optimus-ext/query';
import type { SavedView } from 'optimus-ext/saved-views';
import { Book } from './book';
import { Desk } from './desk';
import { Log } from './log';
import { type Company, type Contact, type Deal, ME } from './model';
import { INDUSTRIES, SOURCES, STANDINGS } from './names';
import { today } from './words';

/** What a saved view keeps. */
export interface Filter {
  readonly query: string;
  readonly owners: readonly string[];
}
/** Stands for records without an owner, between the people. */
export const NOBODY = 'nobody';
const EMPTY: Filter = { query: '', owners: [] };
const same = (a: Filter, b: Filter): boolean => a.query === b.query && String([...a.owners].sort()) === String([...b.owners].sort());
const view = (id: string, name: string, filter: Partial<Filter>): SavedView<Filter> => ({ id, name, builtIn: true, state: { ...EMPTY, ...filter, query: formatQuery(parseQuery(filter.query ?? '')) } });

/** What you look for in one kind of record, and the views you keep of it. */
export class Search<T extends { readonly owner: string | null } = never> {
  readonly query = signal<QueryGroup>(EMPTY_QUERY);
  readonly owners = signal<readonly string[]>([]);
  private readonly picked = signal('all');
  readonly views;
  readonly now = computed<Filter>(() => ({ query: formatQuery(this.query()), owners: this.owners() }));
  readonly any = computed(() => !same(this.now(), EMPTY));
  readonly shown = computed(() => {
    const fits = compileQuery(this.query(), this.fields(), { variables: { me: this.me } });
    const owners = this.owners();
    return this.all().filter((own) => (!owners.length || owners.includes(own.owner ?? NOBODY)) && fits(own));
  });
  /** The view that fits what is shown, or else the one it began with. */
  readonly active = computed(() => this.views().find(({ state }) => same(state, this.now()))?.id ?? this.picked());
  readonly modified = computed(() => !same(this.views().find(({ id }) => id === this.active())?.state ?? EMPTY, this.now()));

  constructor(private readonly all: Signal<readonly T[]>, readonly fields: Signal<readonly QueryField<T>[]>, private readonly me: string, views: readonly SavedView<Filter>[]) {
    this.views = signal<readonly SavedView<Filter>[]>([view('all', 'Everything', {}), view('mine', 'Mine', { owners: [ME] }), ...views]);
  }

  use({ id, state }: Pick<SavedView<Filter>, 'id' | 'state'>): void {
    this.picked.set(id);
    this.query.set(parseQuery(state.query));
    this.owners.set(state.owners);
  }
  clear(): void {
    this.use({ id: 'all', state: EMPTY });
  }
  toggle(owner: string): void {
    this.owners.update((all) => (all.includes(owner) ? all.filter((own) => own !== owner) : [...all, owner]));
  }
  save(name: string): void {
    const id = `view${Date.now()}`;
    this.views.update((all) => [...all, { id, name, state: this.now() }]);
    this.picked.set(id);
  }
  rename(id: string, name: string): void {
    this.views.update((all) => all.map((own) => (own.id === id ? { ...own, name } : own)));
  }
  remove(id: string): void {
    this.views.update((all) => all.filter((own) => own.id !== id));
    if (this.picked() === id) this.picked.set('all');
  }
}

/** The search of each page. It stays when you go to another page and come back. */
@Injectable()
export class Filters {
  private readonly desk = inject(Desk);
  private readonly book = inject(Book);
  private readonly log = inject(Log);
  private readonly me = this.desk.seller(ME).name;
  private readonly sellers = ['me', ...this.desk.team.map(({ name }) => name)];
  private readonly owner = (own: { readonly owner: string | null }): string | null => own.owner && this.desk.seller(own.owner).name;

  readonly deals = new Search<Deal>(this.book.deals, computed<readonly QueryField<Deal>[]>(() => [
    { key: 'title', label: 'Name', type: 'text', value: ({ title, company, people }) => [title, this.book.company(company)?.name, ...people.map((id) => this.book.person(id)?.name)] },
    { key: 'stage', label: 'Stage', type: 'enum', options: this.desk.stages().map(({ name }) => name), value: ({ stage }) => this.desk.stage(stage).name },
    { key: 'value', label: 'Value', type: 'number', value: ({ value }) => value },
    { key: 'owner', label: 'Owner', type: 'text', values: this.sellers, value: this.owner },
    { key: 'source', label: 'Source', type: 'text', values: SOURCES, value: ({ source }) => source },
    { key: 'closes', label: 'Expected', type: 'date', values: ['today', 'this-week', 'this-month'], value: ({ closes }) => closes },
    { key: 'is', label: 'Is', type: 'enum', options: ['open', 'slow', 'late', 'unplanned'], value: (deal) => (this.desk.stage(deal.stage).end ? [] : ['open', this.book.slow(deal) > 0 && 'slow', !!deal.closes && deal.closes < today() && 'late', !this.log.next(`deal/${deal.id}`) && 'unplanned'].filter((own) => !!own) as string[]) },
  ]), this.me, [view('slow', 'Needs attention', { query: '(is:slow OR is:late OR is:unplanned)' }), view('big', 'Large ones', { query: 'value:>20000 is:open' })]);

  readonly people = new Search<Contact>(this.book.people, computed<readonly QueryField<Contact>[]>(() => [
    { key: 'name', label: 'Name', type: 'text', value: ({ name, email, company }) => [name, email, this.book.company(company)?.name] },
    { key: 'is', label: 'Is', type: 'enum', options: Object.values(STANDINGS).map(({ name }) => name), value: ({ standing }) => STANDINGS[standing].name },
    { key: 'role', label: 'What they do', type: 'text', value: ({ role }) => role },
    { key: 'owner', label: 'Owner', type: 'text', values: this.sellers, value: this.owner },
    { key: 'added', label: 'Added', type: 'date', values: ['this-week', 'this-month'], value: ({ made }) => made },
  ]), this.me, [view('customers', 'Customers', { query: 'is:Customer' }), view('nobody', 'Without an owner', { owners: [NOBODY] })]);

  readonly companies = new Search<Company>(this.book.companies, computed<readonly QueryField<Company>[]>(() => [
    { key: 'name', label: 'Name', type: 'text', value: ({ name, domain, city }) => [name, domain, city] },
    { key: 'industry', label: 'Industry', type: 'text', values: INDUSTRIES, value: ({ industry }) => industry },
    { key: 'people', label: 'People', type: 'number', value: ({ size }) => size },
    { key: 'city', label: 'City', type: 'text', value: ({ city }) => city },
    { key: 'owner', label: 'Owner', type: 'text', values: this.sellers, value: this.owner },
  ]), this.me, [view('ferries', 'Ferries', { query: 'industry:Ferries' })]);
}
