import { Component, ElementRef, computed, effect, inject, linkedSignal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxItemPicker } from 'optimus-ext/item-picker';
import { OxSelectionBar } from 'optimus-ext/selection-bar';
import { isTypingTarget } from 'optimus-ext/shortcuts';
import { Filters, type Sort } from './filters';
import { LOOK } from './look';
import type { Topic } from './model';
import { Go, StateIcon } from './parts';
import { Repo } from './repo';
import { count } from './text-tools';
import { TopicRow } from './topic-row';
import { Topics } from './topics';

const SORTS = [{ id: 'new', label: 'Newest' }, { id: 'old', label: 'Oldest' }, { id: 'active', label: 'Last active' }, { id: 'talked', label: 'Most talked about' }, { id: 'liked', label: 'Most liked' }] as const;

/** The issues or the pull requests, to search, filter, sort and change many at once. */
@Component({
  selector: 'ox-code-host-list',
  imports: [Button, Checkbox, FormsModule, Go, IconField, InputIcon, InputText, OxEmptyState, OxItemPicker, OxSelectionBar, StateIcon, TopicRow],
  template: `
    @let filter = filters.now();
    @if (pinned().length) {
      <ul class="pins" aria-label="Pinned">
        @for (topic of pinned(); track topic.number) {
          <li class="box"><i class="pi pi-thumbtack muted" aria-hidden="true"></i><span class="grow"><a class="link strong" [oxGo]="{ tab: 'issues', topic: topic.number }">{{ topic.title }}</a><span class="muted small line"><ox-code-host-state [topic]="topic" />#{{ topic.number }} by {{ repo.person(topic.author).name }}</span></span></li>
        }
      </ul>
    }
    <div class="line wrap top">
      <p-iconfield class="grow search"><p-inputicon class="pi pi-search" /><input pInputText type="search" placeholder="Search, or type author:ada" [attr.aria-label]="'Search ' + name()" [ngModel]="filter.words" (ngModelChange)="filters.set({ words: $event })" /></p-iconfield>
      <p-button class="aside" severity="secondary" [outlined]="true" icon="pi pi-tag" label="Labels" (onClick)="repo.go({ tab: 'issues', view: 'labels' })" />
      <p-button class="aside" severity="secondary" [outlined]="true" icon="pi pi-flag" label="Milestones" (onClick)="repo.go({ tab: 'issues', view: 'milestones' })" />
      <p-button icon="pi pi-plus" [label]="isPulls() ? 'New pull request' : 'New issue'" (onClick)="repo.go({ tab: repo.place().tab, view: 'new' })" />
    </div>
    @if (filters.any()) {
      <div class="line small"><span class="muted">{{ words(filters.open() + filters.closed(), 'result') }}</span><p-button size="small" severity="secondary" [text]="true" icon="pi pi-times" label="Clear search and filters" (onClick)="filters.clear()" /></div>
    }
    <section class="box" [attr.aria-label]="isPulls() ? 'Pull requests' : 'Issues'">
      <header>
        <p-checkbox [binary]="true" [ngModel]="all()" [indeterminate]="chosen().length > 0 && !all()" ariaLabel="Select all" (ngModelChange)="picked.set($event ? numbers() : none)" />
        @if (chosen().length) {
          <ox-selection-bar class="grow" [count]="chosen().length" (onClear)="picked.set(none)">
            <p-button size="small" severity="secondary" [text]="true" [icon]="filter.open ? 'pi pi-check-circle' : 'pi pi-refresh'" [label]="filter.open ? 'Close' : 'Open again'" (onClick)="move()" />
            <ox-item-picker label="Label" icon="pi pi-tag" multiple [items]="topics.labels()" [selected]="shared().labels" (selectedChange)="spread('labels', $event)" />
            <ox-item-picker label="Assign" icon="pi pi-user" multiple [items]="people" [selected]="shared().assignees" (selectedChange)="spread('assignees', $event)" />
            <ox-item-picker label="Milestone" icon="pi pi-flag" [items]="milestones()" [selected]="[]" (selectedChange)="plan($event[0] ?? null)" />
          </ox-selection-bar>
        } @else {
          <div class="line states" role="group" aria-label="State">
            <button type="button" [attr.aria-pressed]="filter.open" (click)="filters.set({ open: true })">Open <span class="muted">{{ filters.open() }}</span></button>
            <button type="button" [attr.aria-pressed]="!filter.open" (click)="filters.set({ open: false })">Closed <span class="muted">{{ filters.closed() }}</span></button>
          </div>
          <div class="line pickers">
            <ox-item-picker [icon]="null" [label]="filter.author ? 'By ' + first(filter.author) : 'Author'" [class.set]="filter.author" [items]="people" [selected]="filter.author ? [filter.author] : []" (selectedChange)="filters.set({ author: $event[0] === filter.author ? null : ($event[0] ?? null) })" />
            <ox-item-picker [icon]="null" [label]="filter.labels.length ? 'Labels: ' + filter.labels.length : 'Labels'" [class.set]="filter.labels.length" multiple [items]="topics.labels()" [selected]="filter.labels" (selectedChange)="filters.set({ labels: $event })" />
            <ox-item-picker [icon]="null" [label]="filter.milestone ? 'For ' + plannedFor() : 'Milestone'" [class.set]="filter.milestone" [items]="milestones()" [selected]="filter.milestone ? [filter.milestone] : []" (selectedChange)="filters.set({ milestone: $event[0] ?? null })" />
            <ox-item-picker [icon]="null" [label]="filter.assignee ? 'For ' + first(filter.assignee) : 'Assignee'" [class.set]="filter.assignee" [items]="people" [selected]="filter.assignee ? [filter.assignee] : []" (selectedChange)="filters.set({ assignee: $event[0] ?? null })" />
            <ox-item-picker icon="pi pi-sort-alt" [searchable]="false" [label]="sortName()" [items]="sorts" [selected]="[filter.sort]" (selectedChange)="sort($event[0])" />
          </div>
        }
      </header>
      <ul class="rows">
        @for (topic of filters.shown().slice(0, many()); track topic.number) {
          <li><ox-code-host-row [topic]="topic" [picked]="picked().has(topic.number)" (pickedChange)="pick(topic.number, $event)" (label)="filters.set({ labels: filter.labels.includes($event) ? filter.labels : [...filter.labels, $event] })" /></li>
        }
      </ul>
      @if (!filters.shown().length) {
        @if (filters.any()) { <ox-empty-state kind="no-results" [title]="'No ' + (filter.open ? 'open ' : 'closed ') + name() + ' fit'" text="Try other words, or fewer filters." actionLabel="Clear search and filters" (onAction)="filters.clear()" /> }
        @else { <ox-empty-state icon="pi pi-check-circle" [title]="filter.open ? 'Nothing open' : 'Nothing closed yet'" [text]="filter.open ? 'Everything is done. Time for something new?' : ''" [actionLabel]="isPulls() ? 'New pull request' : 'New issue'" (onAction)="repo.go({ tab: repo.place().tab, view: 'new' })" /> }
      }
    </section>
    @if (filters.shown().length > many()) { <p-button class="more" size="small" severity="secondary" [outlined]="true" [label]="'Show ' + (filters.shown().length - many()) + ' more'" (onClick)="many.set(many() + 25)" /> }
  `,
  styles: [
    LOOK,
    `
      :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; }
      .pins { display: grid; grid-template-columns: repeat(auto-fill, minmax(18rem, 1fr)); gap: 1rem; }
      .pins li { display: flex; align-items: baseline; gap: 0.75rem; padding: 0.875rem 1rem; }
      .pins .line { margin-top: 0.25rem; }
      .search { flex-basis: 16rem; }
      .search input { width: 100%; }
      .states { flex: 1; gap: 0; }
      .states button { padding: 0.375rem 0.625rem; border: 0; border-radius: var(--p-content-border-radius); background: none; color: var(--p-text-muted-color); font: inherit; font-size: 0.875rem; cursor: pointer; white-space: nowrap; }
      .states button:hover { background: var(--p-content-hover-background); }
      .states button:focus-visible { outline: 1px solid var(--p-focus-ring-color); outline-offset: 1px; }
      .states [aria-pressed='true'] { color: var(--p-text-color); font-weight: 600; }
      .states .muted { font-weight: 400; font-variant-numeric: tabular-nums; }
      .pickers { gap: 0.25rem; --p-button-outlined-secondary-border-color: transparent; --p-button-outlined-secondary-color: var(--p-text-muted-color); }
      .pickers .set { --p-button-outlined-secondary-color: var(--p-primary-color); }
      .rows > li { padding: 0; }
      .rows ox-code-host-row { flex: 1; }
      .more { justify-self: center; }
      ox-selection-bar { min-width: 0; }
      @media (max-width: 40rem) { .top > p-button:last-child { margin-inline-start: auto; } .aside ::ng-deep .p-button-icon { display: none; } }
      @media (max-width: 60rem) { .box > header { flex-wrap: wrap; } .pickers { flex-basis: 100%; overflow-x: auto; scrollbar-width: none; } }
    `,
  ],
  host: { '(document:keydown)': 'keys($event)' },
})
export class TopicList {
  protected readonly repo = inject(Repo);
  protected readonly topics = inject(Topics);
  protected readonly filters = inject(Filters);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly words = count;
  protected readonly sorts = SORTS;
  protected readonly none: ReadonlySet<number> = new Set();
  protected readonly people = this.repo.people.map(({ id, name, role }) => ({ id, label: name, detail: role }));
  protected readonly milestones = computed(() => this.topics.milestones().map(({ id, title, closed }) => ({ id, label: title, detail: closed ? 'Closed' : undefined })));
  protected readonly isPulls = computed(() => this.filters.kind() === 'pulls');
  protected readonly name = computed(() => (this.isPulls() ? 'pull requests' : 'issues'));
  protected readonly pinned = computed(() => (this.isPulls() || this.filters.any() ? [] : this.topics.issues().filter((topic) => topic.pinned)));
  protected readonly sortName = computed(() => SORTS.find(({ id }) => id === this.filters.now().sort)!.label);
  protected readonly plannedFor = computed(() => this.topics.milestones().find(({ id }) => id === this.filters.now().milestone)?.title);
  protected readonly many = linkedSignal({ source: this.filters.now, computation: () => 25 });

  protected readonly numbers = computed<ReadonlySet<number>>(() => new Set(this.filters.shown().slice(0, this.many()).map(({ number }) => number)));
  protected readonly picked = linkedSignal<unknown, ReadonlySet<number>>({ source: () => [this.filters.kind(), this.filters.now().open], computation: () => this.none });
  /** What is picked and still in the list. */
  protected readonly chosen = computed<readonly Topic[]>(() => this.filters.shown().filter(({ number }) => this.picked().has(number)));
  protected readonly all = computed(() => this.numbers().size > 0 && this.chosen().length === this.numbers().size);

  constructor() {
    // A link such as "all issues with this label" says so in the place.
    effect(() => {
      const { section } = this.repo.place();
      if (section) untracked(() => this.filters.only(section));
    });
  }

  protected first(id: string): string {
    return this.repo.person(id).name.split(' ')[0];
  }
  protected sort(id: string | undefined): void {
    if (id) this.filters.set({ sort: id as Sort });
  }
  protected pick(number: number, on: boolean): void {
    this.picked.update((all) => new Set(on ? [...all, number] : [...all].filter((own) => own !== number)));
  }

  /** What every picked one has. */
  protected readonly shared = computed(() => {
    const [first, ...rest] = this.chosen();
    const both = (key: 'labels' | 'assignees') => (first ? first[key].filter((id) => rest.every((topic) => topic[key].includes(id))) : []);
    return { labels: both('labels'), assignees: both('assignees') };
  });
  /** Adds what was ticked to all of them, and takes away what was unticked. */
  protected spread(key: 'labels' | 'assignees', ids: readonly string[]): void {
    const before = this.shared()[key];
    for (const topic of this.chosen()) {
      const next = [...new Set([...topic[key].filter((id) => !before.includes(id) || ids.includes(id)), ...ids])];
      if (key === 'labels') this.topics.tag(topic.number, next);
      else this.topics.assign(topic.number, next);
    }
  }
  protected plan(milestone: string | null): void {
    for (const { number } of this.chosen()) this.topics.plan(number, milestone);
    this.repo.say(`${count(this.chosen().length, 'item')} planned`);
  }
  protected move(): void {
    const [topics, state] = [this.chosen(), this.filters.now().open ? ('closed' as const) : ('open' as const)];
    const those = topics.filter((topic) => topic.state !== 'merged');
    for (const { number } of those) this.topics.setState(number, state, 'done', true);
    this.picked.set(this.none);
    this.repo.say(`${count(those.length, this.isPulls() ? 'pull request' : 'issue')} ${state === 'open' ? 'opened again' : 'closed'}`, () => those.forEach(({ number }) => this.topics.setState(number, state === 'open' ? 'closed' : 'open', 'done', true)));
  }

  /** `j` and `k` go through the list, `x` picks. */
  protected keys(event: KeyboardEvent): void {
    if (event.ctrlKey || event.metaKey || event.altKey || isTypingTarget(event.target)) return;
    const links = [...this.element.nativeElement.querySelectorAll<HTMLElement>('ox-code-host-row a.title')];
    const at = links.findIndex((link) => link.closest('li')?.contains(document.activeElement));
    if (event.key === 'j' || event.key === 'k') links[Math.max(0, Math.min(links.length - 1, at + (event.key === 'j' ? 1 : -1)))]?.focus();
    else if (event.key === 'x' && at >= 0) {
      const { number } = this.filters.shown()[at];
      this.pick(number, !this.picked().has(number));
    } else return;
    event.preventDefault();
  }
}
