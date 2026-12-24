import { Component, computed, inject } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { PhotoAvatar, PhotoFollow, PhotoName } from './person';
import { PhotoStore } from './store';
import { type News, since } from './types';

/** What others did with your photos and with you. Seen once you have been here. */
@Component({
  selector: 'ox-photo-news',
  imports: [Button, OxEmptyState, PhotoAvatar, PhotoFollow, PhotoName],
  template: `
    <h1>News</h1>
    @for (group of groups(); track group.name) {
      <h2>{{ group.name }}</h2>
      <ul>
        @for (one of group.news; track one.id) {
          <li [class.fresh]="fresh.has(one.id)">
            <ox-photo-avatar [who]="one.by" />
            <span class="text"><ox-photo-name [who]="one.by" /> {{ says(one) }} <span class="muted">{{ since(one.at) }}</span></span>
            @if (one.kind === 'ask') {
              <p-button size="small" label="Accept" (onClick)="store.answer(one, true)" /><p-button size="small" severity="secondary" label="Refuse" (onClick)="store.answer(one, false)" />
            } @else if (one.kind === 'follow') {
              <ox-photo-follow [who]="one.by" />
            } @else if (pictureOf(one); as src) {
              <button type="button" class="photo" aria-label="Open the photo" (click)="store.openId.set(one.post!)"><img [src]="src" alt="" /></button>
            }
          </li>
        }
      </ul>
    } @empty {
      <ox-empty-state icon="pi pi-heart" title="No news yet" text="When somebody likes a photo of yours, you see it here." />
    }
  `,
  styles: `
    :host { display: block; max-width: 36rem; margin: 0 auto; padding: 1.5rem 1.25rem; }
    h1 { margin: 0; font-size: 1.375rem; font-weight: 600; }
    h2 { margin: 1.5rem 0 0.5rem; color: var(--p-text-muted-color); font-size: 0.875rem; font-weight: 600; }
    ul { display: grid; gap: 0.25rem; margin: 0 -0.75rem; padding: 0; list-style: none; }
    li { display: flex; align-items: center; gap: 0.75rem; padding: 0.5rem 0.75rem; border-radius: var(--p-content-border-radius); }
    .fresh { background: color-mix(in srgb, var(--p-primary-color), transparent 92%); }
    .text { flex: 1; min-width: 0; line-height: 1.45; overflow-wrap: anywhere; }
    .muted { color: var(--p-text-muted-color); font-size: 0.875rem; white-space: nowrap; }
    .photo { flex: none; padding: 0; overflow: hidden; border: 0; border-radius: var(--p-border-radius-sm); background: none; cursor: pointer; }
    .photo:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .photo img { display: block; width: 2.75rem; height: 2.75rem; object-fit: cover; }
  `,
})
export class PhotoNews {
  protected readonly store = inject(PhotoStore);
  protected readonly since = since;
  /** What was new when you came. */
  protected readonly fresh = new Set(this.store.news().filter((news) => !news.seen).map((news) => news.id));
  protected readonly groups = computed(() => {
    const now = Date.now();
    const names = ['Asks to follow you', 'Today', 'This week', 'Before'];
    const place = (news: News) => (news.kind === 'ask' ? 0 : now - news.at < 86_400_000 ? 1 : now - news.at < 7 * 86_400_000 ? 2 : 3);
    return names.map((name, index) => ({ name, news: this.store.news().filter((news) => place(news) === index && (news.kind === 'follow' || news.kind === 'ask' || this.store.posts().some((post) => post.id === news.post))) })).filter((group) => group.news.length);
  });

  constructor() {
    this.store.news.update((all) => all.map((news) => ({ ...news, seen: true })));
  }

  protected says(news: News): string {
    return { like: 'likes your photo.', comment: `wrote: ${news.text}`, follow: 'follows you.', ask: 'wants to follow you.', tag: 'named you in a photo.' }[news.kind];
  }

  protected pictureOf(news: News): string | undefined {
    return this.store.posts().find((post) => post.id === news.post)?.pictures[0].src;
  }
}
