import { Component, ElementRef, computed, effect, inject, untracked } from '@angular/core';
import { Badge } from '@openng/optimus-ui/badge';
import { Button } from '@openng/optimus-ui/button';
import { PhotoCreate } from './photo-feed/create';
import { PhotoDetail } from './photo-feed/detail';
import { PhotoExplore, PhotoTopic } from './photo-feed/explore';
import { PhotoMessages } from './photo-feed/messages';
import { PhotoNews } from './photo-feed/news';
import { PhotoFollow, PhotoPerson } from './photo-feed/person';
import { PhotoPost } from './photo-feed/post';
import { PhotoProfile } from './photo-feed/profile';
import { PhotoReels } from './photo-feed/reels';
import { PhotoShare } from './photo-feed/share';
import { PhotoStore } from './photo-feed/store';
import { PhotoPlayer, PhotoStories } from './photo-feed/stories';
import type { Place } from './photo-feed/types';

/**
 * Photos of the people you follow, as Instagram is: stories, a feed to like, save and answer, reels, a
 * search, messages, news, profiles, and posting photos of your own with a cut and a look. The people and
 * photos are in `photo-feed/data.ts`; what happens to them is in `photo-feed/store.ts`, the place for your
 * own server.
 */
@Component({
  selector: 'ox-photo-feed-page',
  imports: [Badge, Button, PhotoCreate, PhotoDetail, PhotoExplore, PhotoFollow, PhotoMessages, PhotoNews, PhotoPerson, PhotoPlayer, PhotoPost, PhotoProfile, PhotoReels, PhotoShare, PhotoStories, PhotoTopic],
  providers: [PhotoStore],
  template: `
    <nav aria-label="Pages">
      <strong class="brand"><i class="pi pi-camera" aria-hidden="true"></i><span>Photos</span></strong>
      @for (page of pages(); track page.label) {
        <button type="button" [attr.aria-current]="page.on ? 'page' : null" [attr.aria-label]="page.label + (page.count ? ', ' + page.count + ' new' : '')" (click)="page.go()">
          <span class="icon"><i [class]="page.icon" aria-hidden="true"></i>@if (page.count) {<p-badge severity="danger" badgeSize="small" [value]="page.count" />}</span><span>{{ page.label }}</span>
        </button>
      }
    </nav>
    <main [class.full]="full()">
      @if (store.canGoBack()) {<div class="back"><p-button size="small" severity="secondary" [text]="true" icon="pi pi-arrow-left" label="Back" (onClick)="store.back()" /></div>}
      @switch (store.place().page) {
        @case ('feed') {
          <div class="home">
            <div class="feed">
              <ox-photo-stories />
              @for (post of store.feed(); track post.id) {<ox-photo-post [post]="post" />}
              <p class="end"><i class="pi pi-check-circle" aria-hidden="true"></i> You have seen it all. <button type="button" (click)="store.go('explore')">Look around</button></p>
            </div>
            <aside aria-label="People you may know">
              <ox-photo-person [who]="store.me" />
              <h2>You may know</h2>
              @for (person of store.suggested(); track person.id) {<ox-photo-person [who]="person.id" [detail]="store.followers().includes(person.id) ? 'Follows you' : person.about"><ox-photo-follow text [who]="person.id" /></ox-photo-person>}
            </aside>
          </div>
        }
        @case ('explore') {<ox-photo-explore />}
        @case ('reels') {<ox-photo-reels />}
        @case ('messages') {<ox-photo-messages />}
        @case ('news') {<ox-photo-news />}
        @case ('profile') {<ox-photo-profile />}
        @default {<ox-photo-topic />}
      }
    </main>
    <ox-photo-detail />
    <ox-photo-player />
    <ox-photo-share />
    <ox-photo-create />
    @if (store.notice(); as notice) {
      <div class="notice" role="status">{{ notice.text }}@if (notice.undo) {<p-button size="small" [text]="true" label="Undo" (onClick)="notice.undo(); store.notice.set(null)" />}</div>
    }
  `,
  styles: `
    :host { position: relative; display: flex; height: 100%; min-height: 0; overflow: hidden; }
    nav { display: flex; flex: none; flex-direction: column; gap: 0.25rem; box-sizing: border-box; width: 14rem; padding: 1rem 0.75rem; border-inline-end: 1px solid var(--p-content-border-color); }
    .brand { display: flex; align-items: center; gap: 0.875rem; padding: 0.375rem 0.75rem 1.25rem; font-size: 1.125rem; }
    .brand i, .icon i { font-size: 1.25rem; }
    nav button { display: flex; align-items: center; gap: 0.875rem; padding: 0.625rem 0.75rem; border: 0; border-radius: var(--p-content-border-radius); background: none; color: var(--p-text-color); font: inherit; text-align: start; cursor: pointer; }
    nav button:hover { background: var(--p-content-hover-background); }
    nav [aria-current] { background: var(--p-highlight-background); color: var(--p-highlight-color); font-weight: 600; }
    :is(nav, .end) button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: -2px; }
    .icon { position: relative; display: grid; }
    .icon p-badge { position: absolute; top: -0.5rem; left: 0.75rem; }
    main { position: relative; flex: 1; min-width: 0; overflow-y: auto; }
    .full { overflow: hidden; }
    .back { position: sticky; z-index: 3; top: 0; padding: 0.375rem 0.75rem; border-bottom: 1px solid var(--p-content-border-color); background: var(--p-content-background); }
    .home { display: flex; justify-content: center; gap: 4rem; padding: 1.25rem; }
    .feed { display: grid; flex: 0 1 30rem; grid-template-columns: minmax(0, 1fr); gap: 1.5rem; min-width: 0; align-content: start; }
    aside { display: none; flex: 0 0 18rem; align-content: start; gap: 1rem; padding-top: 1rem; }
    h2 { margin: 0.75rem 0 0; color: var(--p-text-muted-color); font-size: 0.875rem; font-weight: 600; }
    .end { margin: 1rem 0 2rem; color: var(--p-text-muted-color); text-align: center; }
    .end button { padding: 0; border: 0; background: none; color: var(--p-primary-color); font: inherit; cursor: pointer; }
    .notice { position: absolute; z-index: 1200; bottom: 1.5rem; left: 50%; display: flex; align-items: center; gap: 0.5rem; box-sizing: border-box; min-height: 2.75rem; max-width: calc(100% - 2rem); padding: 0.25rem 1rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: var(--p-overlay-popover-background); box-shadow: var(--p-overlay-popover-shadow); transform: translateX(-50%); }
    @media (min-width: 70rem) { aside { display: grid; } }
    @media (max-width: 62rem) { nav { width: auto; } nav button > span:not(.icon), .brand span { display: none; } nav button { padding: 0.75rem; } }
    @media (max-width: 40rem) {
      :host { flex-direction: column-reverse; }
      nav { flex-direction: row; justify-content: space-around; padding: 0.25rem; border: 0; border-top: 1px solid var(--p-content-border-color); }
      .brand { display: none; }
      .home { padding: 0.75rem 0; }
      .notice { bottom: 4rem; width: max-content; }
    }
  `,
})
export class PhotoFeedPage {
  readonly store = inject(PhotoStore);
  /** These pages scroll inside. */
  protected readonly full = computed(() => ['messages', 'reels'].includes(this.store.place().page));
  protected readonly pages = computed(() => {
    const { store } = this;
    const { page, id } = store.place();
    const to = (label: string, icon: string, target: Place['page'], count = 0) => ({ label, icon, count, on: page === target, go: () => store.go(target) });
    return [
      to('Home', 'pi pi-home', 'feed'),
      to('Explore', 'pi pi-search', 'explore'),
      to('Reels', 'pi pi-video', 'reels'),
      to('Messages', 'pi pi-comments', 'messages', store.unreadChats()),
      to('News', 'pi pi-heart', 'news', store.unseenNews()),
      { label: 'New post', icon: 'pi pi-plus-circle', count: 0, on: false, go: () => store.creating.set('post') },
      { ...to('Profile', 'pi pi-user', 'profile'), on: page === 'profile' && id === store.me, go: () => store.go('profile', store.me) },
    ];
  });

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    // Another page starts at its top.
    effect(() => {
      this.store.place();
      untracked(() => host.querySelector('main')?.scrollTo?.({ top: 0 }));
    });
  }
}
