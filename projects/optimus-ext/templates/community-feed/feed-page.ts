import { Component, computed, inject, input, output } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxNewItemsPill } from 'optimus-ext/new-items-pill';
import { PostList, SortBar } from './post-list';
import { Feed } from './store';

const FEEDS: Readonly<Record<string, { readonly name: string; readonly text: string }>> = {
  home: { name: 'Home', text: 'From what you joined and who you follow.' },
  popular: { name: 'Popular', text: 'What many people like right now.' },
  all: { name: 'All', text: 'Every post of every community.' },
};

/** A feed: home, popular, all, or one you made yourself. */
@Component({
  selector: 'ox-community-feed-feed',
  imports: [Button, OxEmptyState, OxNewItemsPill, PostList, SortBar],
  template: `
    <header>
      <div><h1>{{ about().name }}</h1><p>{{ about().text }}</p></div>
      @if (custom()) { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-pencil" label="Edit feed" (onClick)="onEdit.emit(id())" /> }
      <ox-community-feed-sort />
    </header>
    <ox-new-items-pill [count]="feed.arrived().length" [label]="feed.arrived().length + ' new posts'" (onShow)="show()" />
    @if (posts().length) {
      <ox-community-feed-posts [posts]="posts()" />
    } @else if (id() === 'home') {
      <ox-empty-state icon="pi pi-users" title="Your feed is empty" text="Join a community, and its posts come here." actionLabel="See what is popular" (onAction)="feed.go({ page: 'feed', id: 'popular' })" />
    } @else {
      <ox-empty-state icon="pi pi-inbox" title="Nothing here" text="Take a longer period or another order." actionLabel="Show the best" (onAction)="feed.order.set('best')" />
    }
  `,
  styles: `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.75rem; }
    header { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 1rem; padding-inline: 1rem; }
    header > div { flex: 1 1 12rem; min-width: 0; }
    h1 { margin: 0; font-size: 1.375rem; font-weight: 600; }
    p { margin: 0.125rem 0 0; color: var(--p-text-muted-color); font-size: 0.875rem; }
    @media (max-width: 40rem) { header { padding-inline: 0.25rem; } }
  `,
})
export class FeedPage {
  protected readonly feed = inject(Feed);
  readonly id = input.required<string>();
  readonly onEdit = output<string>();
  protected readonly custom = computed(() => this.feed.customFeeds().find((own) => own.id === this.id()));
  protected readonly about = computed(() => {
    const custom = this.custom();
    return custom ? { name: custom.name, text: `From ${custom.communities.map((id) => this.feed.community(id)?.name).join(', ')}.` } : FEEDS[this.id()] ?? FEEDS['home'];
  });
  protected readonly posts = computed(() => this.feed.feed(this.id()));

  protected show(): void {
    this.feed.showArrived();
    this.feed.order.set('new');
  }
}
