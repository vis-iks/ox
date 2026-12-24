import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { Avatar } from '@openng/optimus-ui/avatar';
import { Badge } from '@openng/optimus-ui/badge';
import { Button } from '@openng/optimus-ui/button';
import { Drawer } from '@openng/optimus-ui/drawer';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Popover } from '@openng/optimus-ui/popover';
import { type ChannelGroup, OxChannelList } from 'optimus-ext/channel-list';
import { OxNameColor } from 'optimus-ext/name-color';
import { OxNotificationList } from 'optimus-ext/notification-list';
import { OxShortcuts, type Shortcut, isTypingTarget } from 'optimus-ext/shortcuts';
import { CommunityAbout, Discover } from './community-feed/community-about';
import { CommunityPage } from './community-feed/community-page';
import { AskDialog, CustomFeedDialog, NewCommunity } from './community-feed/dialogs';
import { Drafts } from './community-feed/drafts';
import { FeedPage } from './community-feed/feed-page';
import { ME } from './community-feed/people';
import { PostPage } from './community-feed/post-page';
import { SearchPage } from './community-feed/search-page';
import { Feed, type NewsItem } from './community-feed/store';
import { UserPage } from './community-feed/user-page';
import { WritePage } from './community-feed/write-page';

const SHORTCUTS: readonly Shortcut[] = [
  { keys: ['g', 'h'], label: 'Home', group: 'Go to' },
  { keys: ['g', 'p'], label: 'Popular', group: 'Go to' },
  { keys: ['g', 'a'], label: 'All', group: 'Go to' },
  { keys: ['g', 'u'], label: 'Your page', group: 'Go to' },
  { keys: ['u'], label: 'Back', group: 'Go to' },
  { keys: ['/'], label: 'Search', group: 'Go to' },
  { keys: ['c'], label: 'New post', group: 'Go to' },
  { keys: ['j'], label: 'Next post', group: 'Posts' },
  { keys: ['k'], label: 'Previous post', group: 'Posts' },
  { keys: ['o'], label: 'Open the post', group: 'Posts' },
  { keys: ['a'], label: 'Vote up', group: 'Posts' },
  { keys: ['z'], label: 'Vote down', group: 'Posts' },
  { keys: ['s'], label: 'Save', group: 'Posts' },
  { keys: ['h'], label: 'Hide', group: 'Posts' },
  { keys: ['r'], label: 'Comment on the open post', group: 'Posts' },
];

/**
 * Communities with posts and votes, as Reddit is: feeds, posts of every kind, comments in a tree, and
 * the tools of a moderator. Everything is kept in `Feed` (`community-feed/store.ts`) and `Drafts`: put
 * your API there, and `place` in your router.
 */
@Component({
  selector: 'ox-community-feed-page',
  imports: [AskDialog, Avatar, Badge, Button, CommunityAbout, CommunityPage, CustomFeedDialog, Discover, Drawer, FeedPage, IconField, InputIcon, InputText, NewCommunity, OxChannelList, OxNameColor, OxNotificationList, OxShortcuts, Popover, PostPage, SearchPage, UserPage, WritePage],
  providers: [Feed, Drafts],
  host: { '(document:keydown)': 'key($event)' },
  template: `
    @let place = $any(feed.place());
    <header class="top">
      <p-button class="menu" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-bars" ariaLabel="Menu" (onClick)="menu.set(true)" />
      <button type="button" class="home" (click)="open('home')"><i class="pi pi-users" aria-hidden="true"></i><span>Town square</span></button>
      <p-iconfield class="find"><p-inputicon class="pi pi-search" /><input #find pInputText fluid type="search" size="1" [attr.aria-label]="hint()" [placeholder]="hint()" autocomplete="off" (keydown.enter)="search($event)" /></p-iconfield>
      <span class="own">
        <p-button class="new" size="small" icon="pi pi-plus" label="New post" ariaLabel="New post" (onClick)="write()" />
        <ox-shortcuts class="keys" [shortcuts]="shortcuts" />
        <span class="bell">
          <p-button severity="secondary" [text]="true" [rounded]="true" icon="pi pi-bell" [ariaLabel]="feed.unread() ? 'Notifications, ' + feed.unread() + ' new' : 'Notifications'" (onClick)="news.toggle($event)" />
          @if (feed.unread(); as count) { <p-badge [value]="count" aria-hidden="true" /> }
        </span>
        <p-popover #news ariaLabel="Notifications"><div class="news"><ox-notification-list [items]="feed.news()" (onOpen)="news.hide(); read($any($event.item))" (onMarkRead)="feed.read($event.id)" (onMarkAllRead)="feed.read()" /></div></p-popover>
        <button type="button" class="me" aria-label="Your page" (click)="feed.go({ page: 'user', name: me, tab: 'overview' })"><p-avatar shape="circle" [label]="me.charAt(0).toUpperCase()" [oxNameColor]="me" aria-hidden="true" /></button>
      </span>
    </header>
    <div class="body">
      <nav class="side"><ox-channel-list ariaLabel="Feeds and communities" [groups]="groups()" [selectedId]="selected()" (onSelect)="open($event.id)" /></nav>
      <main #main tabindex="-1">
        <div class="page">
          <div class="middle">
            @switch (place.page) {
              @case ('feed') { <ox-community-feed-feed [id]="place.id" (onEdit)="custom.set($event)" /> }
              @case ('community') { @for (own of [place]; track own.id) { <ox-community-feed-community #community [id]="own.id" [part]="own.part" /> } }
              @case ('post') { @for (own of [place]; track own.id) { <ox-community-feed-post [id]="own.id" [comment]="own.comment" /> } }
              @case ('write') { <ox-community-feed-write [community]="place.community" [from]="place.from" /> }
              @case ('search') { <ox-community-feed-search [place]="place" /> }
              @case ('user') { @for (own of [place]; track own.name) { <ox-community-feed-user [name]="own.name" [tab]="own.tab" /> } }
            }
          </div>
          <aside aria-label="About">
            @if (beside(); as id) { <ox-community-feed-about [id]="id" (onFlair)="label(id, $event)" /> } @else { <ox-community-feed-discover /> }
          </aside>
        </div>
      </main>
      @if (feed.snack(); as snack) {
        <div class="snack" role="status"><span>{{ snack.text }}</span>@if (snack.undo) { <button type="button" (click)="snack.undo(); feed.snack.set(null)">Undo</button> }<button type="button" class="pi pi-times" aria-label="Close" (click)="feed.snack.set(null)"></button></div>
      }
    </div>
    <p-drawer [(visible)]="menu" header="Town square" [style]="{ width: '18rem' }"><ox-channel-list ariaLabel="Feeds and communities" [groups]="groups()" [selectedId]="selected()" (onSelect)="menu.set(false); open($event.id)" /></p-drawer>
    <ox-community-feed-ask />
    <ox-community-feed-new-community [(visible)]="founding" />
    <ox-community-feed-custom [(id)]="custom" />
  `,
  styles: `
    :host { display: flex; flex-direction: column; height: 100%; min-height: 0; background: var(--p-content-background); }
    .top { display: flex; align-items: center; gap: 1rem; min-height: 3.5rem; padding: 0 1rem; border-bottom: 1px solid var(--p-content-border-color); }
    .home, .me { display: inline-flex; align-items: center; gap: 0.625rem; padding: 0; border: 0; border-radius: var(--p-border-radius-sm); background: none; color: inherit; font: inherit; font-size: 1.125rem; font-weight: 600; white-space: nowrap; cursor: pointer; }
    .home i { color: var(--p-primary-color); }
    .me { margin-inline-start: 0.5rem; border-radius: 50%; }
    .home:focus-visible, .me:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .find { flex: 1; max-width: 26rem; margin-inline: auto; }
    .own { display: flex; align-items: center; gap: 0.25rem; }
    .new { margin-inline-end: 0.5rem; }
    .bell { position: relative; }
    .bell p-badge { position: absolute; top: -0.125rem; inset-inline-end: -0.125rem; pointer-events: none; transform: scale(0.85); }
    .news { width: 24rem; max-width: calc(100vw - 4rem); max-height: min(30rem, 65vh); overflow-y: auto; }
    .menu { display: none; }
    .body { position: relative; display: flex; flex: 1; min-height: 0; }
    .side { flex: none; box-sizing: border-box; width: 15rem; padding: 0.75rem 0.5rem; border-inline-end: 1px solid var(--p-content-border-color); overflow-y: auto; }
    main { flex: 1; min-width: 0; overflow-y: auto; outline: none; }
    .page { display: grid; grid-template-columns: minmax(0, 44rem) 18rem; justify-content: center; gap: 2rem; padding: 1.25rem 1.5rem 5rem; }
    .middle { min-width: 0; }
    aside { position: sticky; top: 1.25rem; align-self: start; }
    .snack { position: absolute; inset-block-end: 1rem; inset-inline-start: 1rem; z-index: 6; display: flex; align-items: center; gap: 1rem; box-sizing: border-box; max-width: calc(100% - 2rem); padding: 0.625rem 1rem; border-radius: var(--p-content-border-radius); background: var(--p-text-color); color: var(--p-content-background); }
    .snack button { padding: 0; border: 0; background: none; color: inherit; font: inherit; font-weight: 600; cursor: pointer; }
    .snack .pi { font: 0.75rem 'openng-icons'; opacity: 0.7; }
    .snack button:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }
    @media (max-width: 72rem) { .page { grid-template-columns: minmax(0, 44rem); } aside { display: none; } }
    @media (max-width: 60rem) { .side { display: none; } .menu { display: block; } }
    @media (max-width: 40rem) { .top { flex-wrap: wrap; gap: 0.5rem; padding: 0.5rem 0.5rem 0; } .find { order: 1; flex-basis: 100%; margin-bottom: 0.625rem; } .own { margin-inline-start: auto; } .keys { display: none; } .new ::ng-deep .p-button-label { display: none; } .page { padding: 0.875rem 0.75rem 5rem; } }
  `,
})
export class CommunityFeedPage {
  readonly feed = inject(Feed);
  readonly me = ME;
  readonly shortcuts = SHORTCUTS;
  readonly menu = signal(false);
  readonly founding = signal(false);
  readonly custom = signal<string | null>(null);
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('find');
  private readonly openCommunity = viewChild<CommunityPage>('community');
  /** `g` was pressed; the next key says where to. */
  private chord = 0;

  /** The community the open page belongs to. */
  protected readonly beside = computed(() => {
    const place = this.feed.place();
    if (place.page === 'community') return this.feed.community(place.id) ? place.id : null;
    if (place.page === 'post') return this.feed.post(place.id)?.community ?? null;
    return place.page === 'write' ? (place.community ?? null) : null;
  });
  protected readonly hint = computed(() => (this.feed.place().page === 'community' ? `Search in ${this.feed.community(this.beside() ?? '')?.name}` : 'Search'));
  protected readonly groups = computed<readonly ChannelGroup[]>(() => {
    const joined = this.feed.joined();
    const row = (id: string) => ({ id: `community:${id}`, name: this.feed.community(id)?.name ?? '', icon: 'pi pi-circle-fill', color: `hsl(${this.feed.community(id)?.hue} 65% 55%)`, muted: joined[id] === 'off' });
    return [
      { id: 'feeds', channels: [{ id: 'home', name: 'Home', icon: 'pi pi-home' }, { id: 'popular', name: 'Popular', icon: 'pi pi-chart-line' }, { id: 'all', name: 'All', icon: 'pi pi-globe' }] },
      ...(this.feed.moderated().length ? [{ id: 'moderating', label: 'You moderate', channels: this.feed.moderated().map((own) => ({ id: `queue:${own.id}`, name: own.name, icon: 'pi pi-shield', mentions: this.feed.queue(own.id).length || undefined })) }] : []),
      { id: 'custom', label: 'Your feeds', channels: [...this.feed.customFeeds().map((own) => ({ id: own.id, name: own.name, icon: 'pi pi-list' })), { id: 'new-feed', name: 'New feed', icon: 'pi pi-plus' }] },
      { id: 'recent', label: 'Recent', channels: this.feed.recent().filter((id) => !(id in joined) && this.feed.community(id)).map(row) },
      { id: 'joined', label: 'Your communities', channels: [...this.feed.communities().filter((own) => own.id in joined).map((own) => row(own.id)), { id: 'new-community', name: 'New community', icon: 'pi pi-plus' }] },
    ].filter((group) => group.channels.length);
  });
  protected readonly selected = computed(() => {
    const place = this.feed.place();
    return place.page === 'feed' ? place.id : place.page === 'community' ? `${place.part === 'queue' ? 'queue' : 'community'}:${place.id}` : null;
  });

  protected open(id: string): void {
    const [kind, community] = id.split(':');
    if (id === 'new-feed') this.custom.set('new');
    else if (id === 'new-community') this.founding.set(true);
    else if (kind === 'community') this.feed.go({ page: 'community', id: community });
    else if (kind === 'queue') this.feed.go({ page: 'community', id: community, part: 'queue' });
    else this.feed.go({ page: 'feed', id });
  }

  protected write(): void {
    this.feed.go({ page: 'write', community: this.beside() ?? undefined });
  }

  protected label(community: string, flair: string): void {
    const place = this.feed.place();
    if (place.page !== 'community' || place.part) this.feed.go({ page: 'community', id: community });
    this.feed.later(() => this.openCommunity()?.flair.set(flair));
  }

  protected search(event: Event): void {
    const field = event.target as HTMLInputElement;
    const place = this.feed.place();
    this.feed.go({ page: 'search', query: field.value.trim(), tab: 'posts', community: place.page === 'community' ? place.id : undefined });
    field.value = '';
    field.blur();
  }

  protected read(item: NewsItem): void {
    this.feed.read(item.id);
    this.feed.go(item.place);
  }

  protected key(event: KeyboardEvent): void {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || isTypingTarget(event.target)) return;
    if (Date.now() - this.chord < 1200) {
      this.chord = 0;
      const feed = ({ h: 'home', p: 'popular', a: 'all' } as Readonly<Record<string, string>>)[event.key];
      if (feed) this.open(feed);
      else if (event.key === 'u') this.feed.go({ page: 'user', name: ME, tab: 'overview' });
    } else if (event.key === 'g') this.chord = Date.now();
    else if (event.key === '/') this.field().nativeElement.focus();
    else if (event.key === 'c') this.write();
    else if (event.key === 'u' && this.feed.canGoBack()) this.feed.back();
    else return;
    event.preventDefault();
  }
}
