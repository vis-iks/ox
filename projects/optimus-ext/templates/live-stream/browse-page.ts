import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputText } from '@openng/optimus-ui/inputtext';
import { MultiSelect } from '@openng/optimus-ui/multiselect';
import { Select } from '@openng/optimus-ui/select';
import { TabsModule } from '@openng/optimus-ui/tabs';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { CategoryCard, StreamCard } from './cards';
import { Channels } from './channels';
import type { Channel } from './model';
import { PAGE_STYLES } from './page-styles';
import { View } from './view';

type Sort = 'many' | 'few' | 'new';
const SORTS: readonly { readonly value: Sort; readonly label: string }[] = [{ value: 'many', label: 'Most viewers' }, { value: 'few', label: 'Fewest viewers' }, { value: 'new', label: 'Just started' }];
const ORDER: Readonly<Record<Sort, (a: Channel, b: Channel) => number>> = { many: (a, b) => b.viewers - a.viewers, few: (a, b) => a.viewers - b.viewers, new: (a, b) => a.minutes - b.minutes };

/** Live channels with tags to narrow them and an order; of one category when you name it. */
@Component({
  selector: 'ox-live-stream-live',
  imports: [FormsModule, MultiSelect, OxEmptyState, Select, StreamCard],
  template: `
    <div class="line">
      <p-multiselect size="small" display="chip" placeholder="Any tag" ariaLabel="Tags" appendTo="body" [filter]="true" filterPlaceHolder="Find a tag" [showToggleAll]="false" [showClear]="true" [options]="tags()" [ngModel]="chosen()" (ngModelChange)="chosen.set($event ?? [])" />
      <p-select size="small" ariaLabel="Order" appendTo="body" optionLabel="label" optionValue="value" [options]="sorts" [ngModel]="sort()" (ngModelChange)="sort.set($event)" />
    </div>
    @if (shown().length) {
      <div class="cards">@for (channel of shown(); track channel.id) { <ox-live-stream-card [channel]="channel" /> }</div>
    } @else if (chosen().length) {
      <ox-empty-state icon="pi pi-filter-slash" title="Nobody is live with these tags" actionLabel="Clear the tags" (onAction)="chosen.set([])" />
    } @else {
      <ox-empty-state icon="pi pi-video" title="Nobody is live here now" text="Follow the category, or come back later." />
    }
  `,
  styles: `
    ${PAGE_STYLES}
    :host { display: grid; gap: 1.25rem; padding: 0; }
    p-multiselect { min-width: 12rem; max-width: 100%; }
  `,
})
export class LiveList {
  private readonly channels = inject(Channels);
  readonly categoryId = input<string | null>(null);
  protected readonly sorts = [...SORTS];
  readonly sort = signal<Sort>('many');
  readonly chosen = signal<string[]>([]);
  private readonly all = computed(() => this.channels.live().filter((channel) => !this.categoryId() || channel.categoryId === this.categoryId()));
  protected readonly tags = computed(() => [...new Set(this.all().flatMap((channel) => channel.tags))].sort());
  readonly shown = computed(() => this.all().filter((channel) => this.chosen().every((tag) => channel.tags.includes(tag))).sort(ORDER[this.sort()]));
}

/** Everything that is on, by category or by channel. */
@Component({
  selector: 'ox-live-stream-browse',
  imports: [CategoryCard, FormsModule, InputText, LiveList, OxEmptyState, TabsModule],
  template: `
    <div class="page">
      <h1>Browse</h1>
      <p-tabs [value]="tab()" (valueChange)="view.place.set({ page: 'browse', tab: $any($event) })">
        <p-tablist><p-tab value="categories">Categories</p-tab><p-tab value="channels">Live channels</p-tab></p-tablist>
      </p-tabs>
      @if (tab() === 'channels') {
        <ox-live-stream-live />
      } @else {
        <input pInputText pSize="small" type="search" placeholder="Find a category" aria-label="Find a category" [ngModel]="words()" (ngModelChange)="words.set($event)" />
        @if (categories().length) {
          <div class="covers">@for (category of categories(); track category.id) { <ox-live-stream-cover [category]="category" /> }</div>
        } @else {
          <ox-empty-state icon="pi pi-search" [title]="'No category is called “' + words() + '”'" actionLabel="Show all" (onAction)="words.set('')" />
        }
      }
    </div>
  `,
  styles: `${PAGE_STYLES} .page { gap: 1.25rem; } input { width: min(20rem, 100%); box-sizing: border-box; }`,
})
export class BrowsePage {
  protected readonly view = inject(View);
  private readonly channels = inject(Channels);
  readonly tab = input.required<'categories' | 'channels'>();
  protected readonly words = signal('');
  protected readonly categories = computed(() => {
    const words = this.words().trim().toLowerCase();
    return this.channels.categories().filter((category) => [category.name, ...category.tags].some((text) => text.toLowerCase().includes(words))).sort((a, b) => this.channels.viewersIn(b.id) - this.channels.viewersIn(a.id));
  });
}
