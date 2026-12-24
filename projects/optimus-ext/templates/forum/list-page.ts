import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Badge } from '@openng/optimus-ui/badge';
import { Button } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { Select } from '@openng/optimus-ui/select';
import { TabsModule } from '@openng/optimus-ui/tabs';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxItemPicker } from 'optimus-ext/item-picker';
import { OxSelectionBar } from 'optimus-ext/selection-bar';
import { Drafts } from './drafts';
import { DAY, type Level, type ListView, type Place } from './model';
import { LEVELS, LevelPicker } from './parts';
import { Forum } from './store';
import { TopicTable } from './topic-table';

const EMPTY: Readonly<Record<ListView, { readonly title: string; readonly text: string }>> = {
  latest: { title: 'No topics here yet', text: 'Be the first to start one.' },
  new: { title: 'Nothing new', text: 'You have seen every topic of the last two weeks.' },
  unread: { title: 'All read', text: 'Topics you watch or track come back here when somebody answers.' },
  top: { title: 'Nothing in this period', text: 'Take a longer one.' },
};
const PERIODS = [{ label: 'This week', days: 7 }, { label: 'This month', days: 30 }, { label: 'This quarter', days: 91 }, { label: 'All time', days: 10_000 }];
const PART = 18;

/** The topics: the latest, the new, the unread and the best, of everything, a category or a tag. */
@Component({
  selector: 'ox-forum-list',
  imports: [Badge, Button, FormsModule, LevelPicker, Menu, OxEmptyState, OxItemPicker, OxSelectionBar, Select, TabsModule, TopicTable],
  template: `
    @if (category(); as own) {
      <header class="about">
        <span class="mark" [style.background]="own.color"></span>
        <div><h1>{{ own.name }}</h1><p>{{ own.text }}</p></div>
        <ox-forum-level [level]="forum.levels()[own.id] ?? 'normal'" [change]="follow" />
      </header>
    } @else if (place().tag) {
      <header class="about"><div><h1>#{{ place().tag }}</h1><p>Topics with this tag, from every category.</p></div></header>
    }
    <div class="bar">
      <p-tabs [value]="place().view">
        <p-tablist>
          <p-tab value="latest" (click)="show('latest')">Latest</p-tab>
          <p-tab value="new" (click)="show('new')">New @if (counts().new; as count) { <p-badge severity="secondary" [value]="count" /> }</p-tab>
          <p-tab value="unread" (click)="show('unread')">Unread @if (counts().unread; as count) { <p-badge [value]="count" /> }</p-tab>
          <p-tab value="top" (click)="show('top')">Top</p-tab>
          <p-tab value="categories" (click)="forum.go({ page: 'categories' })">Categories</p-tab>
        </p-tablist>
      </p-tabs>
      <span class="acts">
        @if (place().view === 'top') {
          <p-select size="small" ariaLabel="Period" [options]="periods" optionLabel="label" optionValue="days" [ngModel]="days()" (ngModelChange)="days.set($event)" />
        }
        <ox-item-picker [label]="category()?.name ?? 'Category'" icon="pi pi-th-large" [items]="categories" [selected]="place().category ? [place().category!] : []" (selectedChange)="filter({ category: $event[0] })" />
        <ox-item-picker [label]="place().tag ? '#' + place().tag : 'Tag'" icon="pi pi-tag" [items]="tags" [selected]="place().tag ? [place().tag!] : []" (selectedChange)="filter({ tag: $event[0] })" />
        <p-button size="small" severity="secondary" [text]="true" [icon]="selecting() ? 'pi pi-times' : 'pi pi-check-square'" [ariaLabel]="selecting() ? 'Stop selecting' : 'Select topics'" (onClick)="toggle()" />
        <p-button size="small" icon="pi pi-plus" label="New topic" (onClick)="drafts.newTopic(place().category, place().tag ? [place().tag!] : [])" />
      </span>
    </div>

    @if (forum.arrived(); as count) {
      <button type="button" class="arrived" (click)="forum.showArrived()">Show {{ count }} new or updated {{ count === 1 ? 'topic' : 'topics' }}</button>
    }
    @if (shown().length) {
      <ox-forum-topics [topics]="shown()" [selecting]="selecting()" [(picked)]="picked" />
      @if (shown().length < found().length) {
        <div class="more"><p-button severity="secondary" [text]="true" [loading]="loading()" [label]="'Show more of ' + found().length" (onClick)="more()" /></div>
      } @else if (place().view === 'new' || place().view === 'unread') {
        <div class="more"><p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-check" label="Mark all of these as read" (onClick)="forum.markRead(ids())" /></div>
      } @else {
        <p class="end">That is all of them.</p>
      }
    } @else {
      <ox-empty-state [icon]="place().view === 'latest' ? 'pi pi-comments' : 'pi pi-check-circle'" [title]="empty().title" [text]="empty().text" [actionLabel]="place().view === 'latest' ? 'New topic' : 'Show the latest'" (onAction)="place().view === 'latest' ? drafts.newTopic(place().category) : show('latest')" />
    }

    @if (picked().length) {
      <ox-selection-bar floating [count]="picked().length" [total]="shown().length" (onClear)="picked.set([])">
        <p-button size="small" severity="secondary" [text]="true" icon="pi pi-check" label="Read" (onClick)="done(forum.markRead(picked()))" />
        <p-button size="small" severity="secondary" [text]="true" icon="pi pi-bell" label="Follow" (onClick)="levelMenu.toggle($event)" />
        <p-button size="small" severity="secondary" [text]="true" icon="pi pi-folder" label="Move" (onClick)="moveMenu.toggle($event)" />
      </ox-selection-bar>
    }
    <p-menu #levelMenu [popup]="true" [model]="levelItems" appendTo="body" />
    <p-menu #moveMenu [popup]="true" [model]="moveItems" appendTo="body" />
  `,
  styles: `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.75rem; max-width: 72rem; margin: 0 auto; padding: 1.25rem 1.5rem 5rem; }
    .about { display: flex; align-items: center; gap: 0.875rem; }
    .about > div { flex: 1; min-width: 0; }
    .mark { flex: none; align-self: stretch; width: 0.25rem; border-radius: 2px; }
    h1 { margin: 0; font-size: 1.375rem; font-weight: 600; }
    p { margin: 0.125rem 0 0; color: var(--p-text-muted-color); }
    .bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem 1rem; border-bottom: 1px solid var(--p-content-border-color); }
    .bar p-tabs { min-width: 0; margin-bottom: -1px; }
    .bar p-tab { display: inline-flex; align-items: center; gap: 0.375rem; }
    .acts { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; padding-block: 0.375rem; }
    .arrived { width: 100%; padding: 0.625rem; border: 0; border-radius: var(--p-content-border-radius); background: var(--p-highlight-background); color: var(--p-highlight-color); font: inherit; font-weight: 500; cursor: pointer; }
    .arrived:hover { background: var(--p-highlight-focus-background); color: var(--p-highlight-focus-color); }
    .arrived:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .more { display: flex; justify-content: center; padding: 0.5rem; }
    .end { padding: 0.75rem; font-size: 0.875rem; text-align: center; }
    @media (max-width: 40rem) { :host { padding: 0.75rem 0.75rem 5rem; } .about { flex-wrap: wrap; } .acts { flex: 1; } .acts p-button:last-child { margin-inline-start: auto; } }
  `,
})
export class ListPage {
  protected readonly forum = inject(Forum);
  protected readonly drafts = inject(Drafts);
  readonly place = input.required<Extract<Place, { page: 'list' }>>();
  protected readonly periods = PERIODS;
  protected readonly categories = this.forum.categories.map((own) => ({ id: own.id, label: own.name, detail: own.text, color: own.color }));
  protected readonly tags = this.forum.tags.map((tag) => ({ id: tag, label: tag }));
  protected readonly days = signal(30);
  protected readonly selecting = signal(false);
  protected readonly picked = linkedSignal<unknown, readonly string[]>({ source: this.place, computation: () => [] });
  protected readonly loading = signal(false);
  private readonly count = linkedSignal<unknown, number>({ source: this.place, computation: () => PART });
  protected readonly category = computed(() => this.forum.category(this.place().category ?? null));
  protected readonly counts = computed(() => ({ new: this.forum.countOf('new', this.place().category, this.place().tag), unread: this.forum.countOf('unread', this.place().category, this.place().tag) }));
  protected readonly found = computed(() => this.forum.list(this.place().view, this.place().category, this.place().tag, Date.now() - this.days() * DAY));
  protected readonly shown = computed(() => this.found().slice(0, this.count()));
  protected readonly ids = computed(() => this.found().map((topic) => topic.id));
  protected readonly empty = computed(() => EMPTY[this.place().view]);
  protected readonly follow = (level: Level): void => this.forum.followCategory(this.place().category!, level);
  protected readonly levelItems = LEVELS.map((level) => ({ label: level.label, icon: level.icon, command: () => this.done(this.forum.follow(this.picked(), level.id)) }));
  protected readonly moveItems = this.forum.categories.map((own) => ({ label: own.name, command: () => this.done(this.forum.move(this.picked(), own.id)) }));

  protected show(view: ListView): void {
    if (view !== this.place().view) this.forum.go({ ...this.place(), view });
  }

  protected filter(patch: { readonly category?: string; readonly tag?: string }): void {
    this.forum.go({ ...this.place(), ...patch });
  }

  protected toggle(): void {
    this.selecting.update((on) => !on);
    this.picked.set([]);
  }

  protected done(_: void): void {
    this.picked.set([]);
  }

  protected more(): void {
    this.loading.set(true);
    this.forum.later(() => {
      this.loading.set(false);
      this.count.update((count) => count + PART);
    }, 450);
  }
}
