import { Component, computed, inject, input } from '@angular/core';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { CategoryCard, StreamCard, VideoCard } from './cards';
import { Channels } from './channels';
import { type Channel, shortCount } from './model';
import { PAGE_STYLES } from './page-styles';
import { Face } from './parts';
import { View } from './view';

/** What a search found: live channels, others, categories and videos. */
@Component({
  selector: 'ox-live-stream-found',
  imports: [CategoryCard, Face, OxEmptyState, StreamCard, VideoCard],
  template: `
    <div class="page">
      <h1>Results for “{{ words() }}”</h1>
      @if (live().length) {
        <section>
          <h2>Live now</h2>
          <div class="cards">@for (channel of live(); track channel.id) { <ox-live-stream-card [channel]="channel" /> }</div>
        </section>
      }
      @if (others().length) {
        <section>
          <h2>Channels that are not live</h2>
          <div class="others">
            @for (channel of others(); track channel.id) {
              <button type="button" (click)="view.channel(channel.id)"><ox-live-stream-face [name]="channel.name" size="3rem" /><span class="words"><strong>{{ channel.name }}</strong><span class="muted">{{ facts(channel) }}</span></span></button>
            }
          </div>
        </section>
      }
      @if (found().categories.length) {
        <section>
          <h2>Categories</h2>
          <div class="covers">@for (category of found().categories; track category.id) { <ox-live-stream-cover [category]="category" /> }</div>
        </section>
      }
      @if (videos().length) {
        <section>
          <h2>Videos</h2>
          <div class="cards">@for (item of videos(); track item.recording.id) { <ox-live-stream-video [channel]="item.channel" [recording]="item.recording" [owner]="true" /> }</div>
        </section>
      }
      @if (!live().length && !others().length && !found().categories.length && !videos().length) {
        <ox-empty-state icon="pi pi-search" title="Nothing found" text="Look at the spelling, or try one word less." actionLabel="Browse instead" (onAction)="view.go({ page: 'browse', tab: 'categories' })" />
      }
    </div>
  `,
  styles: `
    ${PAGE_STYLES}
    h1 { overflow-wrap: anywhere; }
    .others { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(18rem, 100%), 1fr)); gap: 0.5rem 1rem; }
    button { display: flex; align-items: center; gap: 0.875rem; padding: 0.625rem; border: 0; border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
    button:hover { background: var(--p-content-hover-background); }
    button:focus-visible { outline: 2px solid var(--p-primary-color); }
    .words { display: grid; min-width: 0; }
  `,
})
export class SearchPage {
  private readonly channels = inject(Channels);
  protected readonly view = inject(View);
  readonly words = input.required<string>();
  protected readonly found = computed(() => this.channels.find(this.words()));
  protected readonly live = computed(() => this.found().channels.filter((channel) => channel.viewers));
  protected readonly others = computed(() => this.found().channels.filter((channel) => !channel.viewers));
  protected readonly videos = computed(() => this.found().recordings.slice(0, 12));

  protected facts(channel: Channel): string {
    return `${this.channels.category(channel.categoryId).name} · ${shortCount(channel.followers)} followers`;
  }
}
