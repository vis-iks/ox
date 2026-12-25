import { Injectable, computed, inject, signal } from '@angular/core';
import { EMPTY_QUERY, type QueryField, type QueryGroup, compileQuery, formatQuery, parseQuery } from 'optimus-ext/query';
import { richTextToPlain } from 'optimus-ext/rich-text';
import type { SavedView } from 'optimus-ext/saved-views';
import { Issues } from './issues';
import { type Issue, ME } from './model';
import { KINDS, PRIORITIES } from './names';
import { Project } from './project';
import { Sprints } from './sprints';

/** What a saved view keeps. */
export interface Filter {
  readonly query: string;
  readonly people: readonly string[];
  readonly epics: readonly string[];
}
const EMPTY: Filter = { query: '', people: [], epics: [] };
const view = (id: string, name: string, filter: Partial<Filter>): SavedView<Filter> => ({ id, name, builtIn: true, state: { ...EMPTY, ...filter, query: formatQuery(parseQuery(filter.query ?? '')) } });
/** Stands for issues that nobody does yet, between the people. */
export const NOBODY = 'nobody';

/** What you want to see. It is the same on the board, the backlog, the timeline and the list, and stays when you go to another. */
@Injectable()
export class Filters {
  private readonly issues = inject(Issues);
  private readonly project = inject(Project);
  private readonly sprints = inject(Sprints);
  readonly query = signal<QueryGroup>(EMPTY_QUERY);
  readonly people = signal<readonly string[]>([]);
  readonly epics = signal<readonly string[]>([]);

  readonly fields = computed<readonly QueryField<Issue>[]>(() => [
    { key: 'title', label: 'Title', type: 'text', value: ({ key, title, html }) => [key, title, richTextToPlain(html)] },
    { key: 'status', label: 'Status', type: 'enum', options: this.project.statuses().map(({ name }) => name), value: (issue) => this.issues.statusOf(issue).name },
    { key: 'type', label: 'Type', type: 'enum', options: ['Story', 'Task', 'Bug'], value: ({ kind }) => KINDS[kind].name },
    { key: 'priority', label: 'Priority', type: 'enum', options: Object.values(PRIORITIES).map(({ name }) => name), value: ({ priority }) => PRIORITIES[priority].name },
    { key: 'assignee', label: 'Who does it', type: 'text', values: ['me', ...this.project.people.map(({ name }) => name)], value: ({ assignee }) => assignee && this.project.person(assignee).name },
    { key: 'label', label: 'Label', type: 'text', values: this.project.labels().map(({ label }) => label), value: ({ labels }) => labels.map((id) => this.project.label(id)?.label) },
    { key: 'sprint', label: 'Sprint', type: 'text', values: this.sprints.all().map(({ name }) => name), value: ({ sprint }) => this.sprints.get(sprint)?.name },
    { key: 'points', label: 'Points', type: 'number', value: ({ points }) => points },
    { key: 'due', label: 'Date', type: 'date', values: ['today', 'this-week'], value: ({ due }) => due },
    { key: 'is', label: 'Is', type: 'enum', options: ['flagged', 'blocked', 'watched', 'finished'], value: (issue) => [issue.flagged && 'flagged', this.issues.blocker(issue) && 'blocked', issue.watched && 'watched', this.issues.isDone(issue) && 'finished'].filter(Boolean) },
  ]);

  readonly now = computed<Filter>(() => ({ query: formatQuery(this.query()), people: this.people(), epics: this.epics() }));
  readonly any = computed(() => !same(this.now(), EMPTY));
  readonly test = computed(() => {
    const fits = compileQuery(this.query(), this.fields(), { variables: { me: this.project.person(ME).name } });
    const [people, epics] = [this.people(), this.epics()];
    return (issue: Issue): boolean => (!people.length || people.includes(issue.assignee ?? NOBODY)) && (!epics.length || epics.includes(issue.epic ?? '')) && fits(issue);
  });
  readonly shown = computed(() => this.issues.work().filter(this.test()));

  readonly views = signal<readonly SavedView<Filter>[]>([
    view('all', 'Everything', {}),
    view('mine', 'Mine', { people: [ME] }),
    view('bugs', 'Open bugs', { query: 'type:Bug -is:finished' }),
    view('stuck', 'Stuck', { query: '(is:flagged OR is:blocked)' }),
    view('unsized', 'Without points', { query: 'no:points -is:finished' }),
  ]);
  private readonly picked = signal('all');
  /** The view that fits what is shown, or else the one it began with. */
  readonly active = computed(() => this.views().find(({ state }) => same(state, this.now()))?.id ?? this.picked());
  readonly modified = computed(() => !same(this.views().find(({ id }) => id === this.active())?.state ?? EMPTY, this.now()));

  use({ id, state }: Pick<SavedView<Filter>, 'id' | 'state'>): void {
    this.picked.set(id);
    this.query.set(parseQuery(state.query));
    this.people.set(state.people);
    this.epics.set(state.epics);
  }
  clear(): void {
    this.use({ id: 'all', state: EMPTY });
  }
  toggle(list: 'people' | 'epics', id: string): void {
    this[list].update((all) => (all.includes(id) ? all.filter((own) => own !== id) : [...all, id]));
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

const same = (a: Filter, b: Filter): boolean => a.query === b.query && String([...a.people].sort()) === String([...b.people].sort()) && String([...a.epics].sort()) === String([...b.epics].sort());
