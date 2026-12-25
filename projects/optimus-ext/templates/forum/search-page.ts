import { Component, computed, effect, inject, input, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { richTextToPlain } from 'optimus-ext/rich-text';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxItemPicker } from 'optimus-ext/item-picker';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { type Post, type Topic, excerpt, parseSearch } from './model';
import { Face, Labels, Name } from './parts';
import { ME, PEOPLE, personOf } from './people';
import { Forum } from './store';

interface Hit {
  readonly topic: Topic;
  readonly post: Post;
  readonly text: string;
  readonly inTitle: boolean;
}

/** Looks through every post; the filters write themselves in the field, so you can type them too. */
@Component({
  selector: 'ox-forum-search',
  imports: [Button, Face, FormsModule, IconField, InputIcon, InputText, Labels, Name, OxEmptyState, OxItemPicker, OxTimeAgo, Select, ToggleSwitch],
  template: `
    <h1>Search</h1>
    <form (ngSubmit)="look()">
      <p-iconfield><p-inputicon class="pi pi-search" /><input #field pInputText name="query" fluid autocomplete="off" aria-label="Search the forum" placeholder="Words, #category, tag:rye or @name" [ngModel]="typed()" (ngModelChange)="typed.set($event)" /></p-iconfield>
      <p-button type="submit" label="Search" />
    </form>
    <div class="filters">
      <ox-item-picker [label]="category()?.name ?? 'Category'" icon="pi pi-th-large" [searchable]="false" [items]="categories" [selected]="search().category ? [search().category!] : []" (selectedChange)="put('#', $event[0])" />
      <ox-item-picker [label]="search().tag ? '#' + search().tag : 'Tag'" icon="pi pi-tag" [items]="tags" [selected]="search().tag ? [search().tag!] : []" (selectedChange)="put('tag:', $event[0])" />
      <ox-item-picker [label]="author()?.name ?? 'Written by'" icon="pi pi-user" [items]="people" [selected]="search().author ? [search().author!] : []" (selectedChange)="put('@', $event[0])" />
      <label><p-toggleswitch [ngModel]="!!search().solved" (ngModelChange)="put('is:solved', $event ? '' : undefined)" /> Solved</label>
      <label><p-toggleswitch [ngModel]="!!search().mine" (ngModelChange)="put('in:mine', $event ? '' : undefined)" /> Topics I am in</label>
      <p-select class="end" size="small" ariaLabel="Order" [options]="orders" [ngModel]="order()" (ngModelChange)="order.set($event)" />
    </div>
    @if (busy()) {
      <ox-empty-state kind="loading" [delay]="0" [lines]="6" />
    } @else if (!query().trim()) {
      <ox-empty-state icon="pi pi-search" title="What are you looking for?" text="Try flour, #help is:solved, or everything @mei wrote." [showActionButton]="false" />
    } @else if (hits().length) {
      <p class="muted" role="status">{{ hits().length }} {{ hits().length === 1 ? 'result' : 'results' }}</p>
      <ol>
        @for (hit of hits(); track hit.post.id) {
          <li>
            <ox-forum-face [name]="hit.post.author" />
            <div>
              <button type="button" class="title" (click)="forum.go({ page: 'topic', id: hit.topic.id, post: hit.post === hit.topic.posts[0] ? undefined : hit.post.id })">@for (part of marked(hit.topic.title); track $index) {@if (part.hit) {<mark>{{ part.text }}</mark>} @else {{{ part.text }}}}</button>
              <p>@for (part of marked(hit.text); track $index) {@if (part.hit) {<mark>{{ part.text }}</mark>} @else {{{ part.text }}}}</p>
              <span class="under"><ox-forum-labels [category]="hit.topic.category" [tags]="hit.topic.tags" /><span class="muted"><ox-forum-name [name]="hit.post.author" />, <ox-time-ago [at]="hit.post.at" format="narrow" /> ago</span></span>
            </div>
          </li>
        }
      </ol>
    } @else {
      <ox-empty-state kind="no-results" [title]="'Nothing for ' + query()" text="Try fewer words, or leave a filter out." actionLabel="Clear the search" (onAction)="forum.go({ page: 'search', query: '' })" />
    }
  `,
  styles: `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; max-width: 56rem; margin: 0 auto; padding: 1.25rem 1.5rem 5rem; }
    h1 { margin: 0; font-size: 1.375rem; font-weight: 600; }
    form { display: flex; gap: 0.5rem; }
    form p-iconfield { flex: 1; min-width: 0; }
    .filters { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 1rem; }
    .filters label { display: inline-flex; align-items: center; gap: 0.5rem; }
    .end { margin-inline-start: auto; }
    .muted { margin: 0; color: var(--p-text-muted-color); font-size: 0.875rem; }
    ol { display: grid; margin: 0; padding: 0; list-style: none; }
    li { display: flex; gap: 0.875rem; padding: 1rem 0; border-top: 1px solid var(--p-content-border-color); }
    li > div { display: grid; justify-items: start; gap: 0.375rem; min-width: 0; }
    li p { margin: 0; line-height: 1.5; overflow-wrap: anywhere; }
    .title { padding: 0; border: 0; border-radius: var(--p-border-radius-sm); background: none; color: inherit; font: inherit; font-weight: 600; text-align: start; cursor: pointer; }
    .title:hover { color: var(--p-primary-color); }
    .title:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .under { display: flex; flex-wrap: wrap; align-items: center; gap: 0.25rem 1rem; }
    mark { border-radius: 2px; background: color-mix(in srgb, var(--p-yellow-400), transparent 60%); color: inherit; }
    @media (max-width: 40rem) { :host { padding: 0.875rem 0.875rem 5rem; } }
  `,
})
export class SearchPage {
  protected readonly forum = inject(Forum);
  readonly query = input.required<string>();
  protected readonly typed = linkedSignal(() => this.query());
  protected readonly orders = ['Best match', 'Newest', 'Most liked'];
  protected readonly order = signal('Best match');
  protected readonly busy = signal(false);
  protected readonly categories = this.forum.categories.map((own) => ({ id: own.id, label: own.name, color: own.color }));
  protected readonly tags = this.forum.tags.map((tag) => ({ id: tag, label: tag }));
  protected readonly people = PEOPLE.map((own) => ({ id: own.handle, label: own.name, detail: `@${own.handle}` }));
  protected readonly search = computed(() => parseSearch(this.query()));
  protected readonly category = computed(() => this.forum.category(this.search().category ?? null));
  protected readonly author = computed(() => PEOPLE.find((own) => own.handle === this.search().author) ?? null);
  protected readonly hits = computed<readonly Hit[]>(() => {
    const { words, category, tag, author, solved, mine } = this.search();
    const found: Hit[] = [];
    for (const topic of this.forum.topics()) {
      if ((category && topic.category !== category) || (tag && !topic.tags.includes(tag)) || (solved && !topic.solution) || (mine && !topic.posts.some((post) => post.author === ME))) continue;
      const inTitle = words.length > 0 && words.every((word) => topic.title.toLowerCase().includes(word));
      topic.posts.forEach((post, i) => {
        if (post.deed || post.deletedBy || (author && personOf(post.author).handle !== author)) return;
        const plain = `${richTextToPlain(post.html)} ${i === 0 ? topic.title : ''}`.toLowerCase();
        if (words.every((word) => plain.includes(word)) && (words.length || author || i === 0)) found.push({ topic, post, text: excerpt(post.html, words), inTitle: inTitle && i === 0 });
      });
    }
    const newest = (a: Hit, b: Hit) => b.post.at - a.post.at;
    if (this.order() === 'Newest') return found.sort(newest).slice(0, 40);
    if (this.order() === 'Most liked') return found.sort((a, b) => b.post.likes.length - a.post.likes.length).slice(0, 40);
    return found.sort((a, b) => Number(b.inTitle) - Number(a.inTitle) || newest(a, b)).slice(0, 40);
  });

  constructor() {
    // A server would take a moment.
    effect(() => {
      if (!this.query().trim()) return;
      this.busy.set(true);
      this.forum.later(() => this.busy.set(false), 350);
    });
  }

  protected look(): void {
    this.forum.place.set({ page: 'search', query: this.typed().trim() });
  }

  /** Puts a filter in the field, in place of the one of its kind; `undefined` takes it out. */
  protected put(kind: string, value: string | undefined): void {
    const rest = this.typed().split(/\s+/).filter((part) => part && !part.toLowerCase().startsWith(kind));
    this.typed.set([...rest, ...(value === undefined ? [] : [kind + value])].join(' '));
    this.look();
  }

  /** The text in pieces, so the words that were found can stand out. */
  protected marked(text: string): readonly { readonly text: string; readonly hit: boolean }[] {
    const words = this.search().words.map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    if (!words.length) return [{ text, hit: false }];
    return text.split(new RegExp(`(${words.join('|')})`, 'gi')).map((part, i) => ({ text: part, hit: i % 2 === 1 })).filter((part) => part.text);
  }
}
