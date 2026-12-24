import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { Avatar } from '@openng/optimus-ui/avatar';
import { Badge } from '@openng/optimus-ui/badge';
import { Button } from '@openng/optimus-ui/button';
import { Drawer } from '@openng/optimus-ui/drawer';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Popover } from '@openng/optimus-ui/popover';
import { OxChannelList, type ChannelGroup } from 'optimus-ext/channel-list';
import { OxNameColor } from 'optimus-ext/name-color';
import { OxShortcuts, type Shortcut, isTypingTarget } from 'optimus-ext/shortcuts';
import { CategoriesPage } from './forum/categories-page';
import { Composer } from './forum/composer';
import { Drafts } from './forum/drafts';
import { ListPage } from './forum/list-page';
import type { ListView } from './forum/model';
import { Notices } from './forum/notices';
import { BadgesPage, KeptPage, MessagesPage } from './forum/own-pages';
import { ME } from './forum/people';
import { SearchPage } from './forum/search-page';
import { Forum } from './forum/store';
import { TopicPage } from './forum/topic-page';
import { UserPage } from './forum/user-page';

const SHORTCUTS: readonly Shortcut[] = [
  { keys: ['g', 'h'], label: 'Latest topics', group: 'Go to' },
  { keys: ['g', 'n'], label: 'New topics', group: 'Go to' },
  { keys: ['g', 'u'], label: 'Unread topics', group: 'Go to' },
  { keys: ['g', 't'], label: 'Top topics', group: 'Go to' },
  { keys: ['g', 'c'], label: 'Categories', group: 'Go to' },
  { keys: ['g', 'm'], label: 'Messages', group: 'Go to' },
  { keys: ['g', 'b'], label: 'Bookmarks', group: 'Go to' },
  { keys: ['g', 'p'], label: 'Your page', group: 'Go to' },
  { keys: ['u'], label: 'Back', group: 'Go to' },
  { keys: ['/'], label: 'Search', group: 'Everywhere' },
  { keys: ['c'], label: 'New topic', group: 'Everywhere' },
  { keys: ['.'], label: 'Show new and updated topics', group: 'Everywhere' },
  { keys: ['j'], label: 'Next topic or post', group: 'Everywhere' },
  { keys: ['k'], label: 'Previous topic or post', group: 'Everywhere' },
  { keys: ['o'], label: 'Open the topic', group: 'Everywhere' },
  { keys: ['r'], label: 'Answer the post', group: 'In a topic' },
  { keys: ['Shift', 'r'], label: 'Answer the topic', group: 'In a topic' },
  { keys: ['l'], label: 'Like the post', group: 'In a topic' },
  { keys: ['b'], label: 'Bookmark the post', group: 'In a topic' },
  { keys: ['e'], label: 'Edit the post', group: 'In a topic' },
  { keys: ['d'], label: 'Delete the post', group: 'In a topic' },
  { keys: ['s'], label: 'Copy the link', group: 'In a topic' },
  { keys: ['q'], label: 'Quote what is selected', group: 'In a topic' },
  { keys: ['!'], label: 'Flag the post', group: 'In a topic' },
];

/**
 * A forum with the slow, readable pace of one: topics by category, posts below each other, and a
 * place to write that stays while you look around. Everything is kept in `Forum` (`forum/store.ts`)
 * and `Drafts`: put your API there, and `place` in your router.
 */
@Component({
  selector: 'ox-forum-page',
  imports: [Avatar, Badge, BadgesPage, Button, CategoriesPage, Composer, Drawer, IconField, InputIcon, InputText, KeptPage, ListPage, MessagesPage, Notices, OxChannelList, OxNameColor, OxShortcuts, Popover, SearchPage, TopicPage, UserPage],
  providers: [Forum, Drafts],
  host: { '(document:keydown)': 'key($event)' },
  template: `
    @let place = forum.place();
    <header class="top">
      <p-button class="menu" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-bars" ariaLabel="Menu" (onClick)="menu.set(true)" />
      <button type="button" class="home" (click)="forum.go({ page: 'list', view: 'latest' })"><i class="pi pi-comments" aria-hidden="true"></i><span>Bakers’ forum</span></button>
      <p-iconfield class="find"><p-inputicon class="pi pi-search" /><input #find pInputText fluid type="search" size="1" aria-label="Search the forum" placeholder="Search" autocomplete="off" (keydown.enter)="search($event)" /></p-iconfield>
      <span class="own">
        <p-button class="look" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-search" ariaLabel="Search" (onClick)="forum.go({ page: 'search', query: '' })" />
        <ox-shortcuts class="keys" [shortcuts]="shortcuts" />
        <span class="bell">
          <p-button severity="secondary" [text]="true" [rounded]="true" icon="pi pi-bell" [ariaLabel]="forum.unreadNotices() ? 'Notifications, ' + forum.unreadNotices() + ' new' : 'Notifications'" (onClick)="notices.toggle($event)" />
          @if (forum.unreadNotices(); as count) { <p-badge [value]="count" aria-hidden="true" /> }
        </span>
        <p-popover #notices ariaLabel="Notifications"><ox-forum-notices (onDone)="notices.hide()" /></p-popover>
        <button type="button" class="me" aria-label="Your page" (click)="forum.go({ page: 'user', name: me, tab: 'summary' })"><p-avatar shape="circle" [label]="me.charAt(0)" [oxNameColor]="me" aria-hidden="true" /></button>
      </span>
    </header>
    <div class="body">
      <nav class="side"><ox-channel-list ariaLabel="Forum" [groups]="groups()" [selectedId]="selected()" (onSelect)="open($event.id)" /></nav>
      <div class="middle">
        <main tabindex="-1">
          @switch (place.page) {
            @case ('list') { <ox-forum-list [place]="$any(place)" /> }
            @case ('categories') { <ox-forum-categories /> }
            @case ('topic') { @for (own of [$any(place)]; track own.id) { <ox-forum-topic [id]="own.id" [to]="own.post" /> } }
            @case ('search') { <ox-forum-search [query]="$any(place).query" /> }
            @case ('messages') { <ox-forum-messages /> }
            @case ('bookmarks') { <ox-forum-kept /> }
            @case ('user') { <ox-forum-user [name]="$any(place).name" [tab]="$any(place).tab" /> }
            @case ('badges') { <ox-forum-badges /> }
          }
        </main>
        @for (draft of drafts.open() ? [drafts.open()!] : []; track draft.id) { <ox-forum-composer /> }
        @if (forum.snack(); as snack) {
          <div class="snack" role="status"><span>{{ snack.text }}</span>@if (snack.undo) { <button type="button" (click)="snack.undo(); forum.snack.set(null)">Undo</button> }<button type="button" class="pi pi-times" aria-label="Close" (click)="forum.snack.set(null)"></button></div>
        }
      </div>
    </div>
    <p-drawer [(visible)]="menu" header="Bakers’ forum" [style]="{ width: '18rem' }"><ox-channel-list ariaLabel="Forum" [groups]="groups()" [selectedId]="selected()" (onSelect)="menu.set(false); open($event.id)" /></p-drawer>
  `,
  styles: `
    :host { display: flex; flex-direction: column; height: 100%; min-height: 0; background: var(--p-content-background); }
    .top { display: flex; align-items: center; gap: 1rem; min-height: 3.5rem; padding: 0 1rem; border-bottom: 1px solid var(--p-content-border-color); }
    .home, .me { display: inline-flex; align-items: center; gap: 0.625rem; padding: 0; border: 0; border-radius: var(--p-border-radius-sm); background: none; color: inherit; font: inherit; font-size: 1.125rem; font-weight: 600; white-space: nowrap; cursor: pointer; }
    .home i { color: var(--p-primary-color); }
    .me { border-radius: 50%; }
    .home:focus-visible, .me:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .find { flex: 1; max-width: 26rem; margin-inline: auto; }
    .own { display: flex; align-items: center; gap: 0.25rem; }
    .bell { position: relative; }
    .bell p-badge { position: absolute; top: -0.125rem; inset-inline-end: -0.125rem; pointer-events: none; transform: scale(0.85); }
    .me { margin-inline-start: 0.5rem; }
    .menu, .look { display: none; }
    .body { display: flex; flex: 1; min-height: 0; }
    .side { flex: none; width: 15rem; padding: 0.75rem 0.5rem; border-inline-end: 1px solid var(--p-content-border-color); overflow-y: auto; }
    .middle { position: relative; display: flex; flex: 1; flex-direction: column; min-width: 0; }
    main { flex: 1; min-height: 0; overflow-y: auto; outline: none; }
    .snack { position: absolute; inset-block-end: 1rem; inset-inline-start: 1rem; z-index: 6; display: flex; align-items: center; gap: 1rem; max-width: calc(100% - 2rem); box-sizing: border-box; padding: 0.625rem 1rem; border-radius: var(--p-content-border-radius); background: var(--p-text-color); color: var(--p-content-background); }
    .snack button { padding: 0; border: 0; background: none; color: inherit; font: inherit; font-weight: 600; cursor: pointer; }
    .snack .pi { font: 0.75rem 'openng-icons'; opacity: 0.7; }
    .snack button:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }
    @media (max-width: 60rem) { .side { display: none; } .menu { display: block; } }
    @media (max-width: 40rem) { .top { gap: 0.5rem; padding: 0 0.5rem; } .find, .keys { display: none; } .look { display: block; } .own { margin-inline-start: auto; } }
  `,
})
export class ForumPage {
  readonly forum = inject(Forum);
  readonly drafts = inject(Drafts);
  readonly me = ME;
  readonly shortcuts = SHORTCUTS;
  readonly menu = signal(false);
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('find');
  /** `g` was pressed; the next key says where to. */
  private chord = 0;

  protected readonly groups = computed<readonly ChannelGroup[]>(() => [
    {
      id: 'topics',
      channels: [
        { id: 'latest', name: 'Topics', icon: 'pi pi-comments' },
        { id: 'unread', name: 'Unread', icon: 'pi pi-bell', unread: this.forum.countOf('unread') > 0 },
        { id: 'messages', name: 'Messages', icon: 'pi pi-envelope', mentions: this.forum.unreadMessages() || undefined },
        { id: 'bookmarks', name: 'Bookmarks and drafts', icon: 'pi pi-bookmark', unread: this.drafts.kept().length > 0 },
        { id: 'badges', name: 'Badges', icon: 'pi pi-trophy' },
      ],
    },
    {
      id: 'categories',
      label: 'Categories',
      channels: [...this.forum.categories.map((own) => ({ id: `category:${own.id}`, name: own.name, icon: 'pi pi-circle-fill', color: own.color, unread: this.forum.countOf('unread', own.id) + this.forum.countOf('new', own.id) > 0, muted: this.forum.levels()[own.id] === 'muted' })), { id: 'categories', name: 'All categories', icon: 'pi pi-th-large' }],
    },
    { id: 'tags', label: 'Tags', channels: this.forum.tags.slice(0, 6).map((tag) => ({ id: `tag:${tag}`, name: tag, icon: 'pi pi-tag' })) },
  ]);
  protected readonly selected = computed(() => {
    const place = this.forum.place();
    if (place.page === 'list') return place.category ? `category:${place.category}` : place.tag ? `tag:${place.tag}` : place.view === 'unread' ? 'unread' : 'latest';
    return place.page;
  });

  protected open(id: string): void {
    if (id.startsWith('category:')) this.forum.go({ page: 'list', view: 'latest', category: id.slice(9) });
    else if (id.startsWith('tag:')) this.forum.go({ page: 'list', view: 'latest', tag: id.slice(4) });
    else if (id === 'latest' || id === 'unread') this.forum.go({ page: 'list', view: id });
    else this.forum.go({ page: id as 'messages' | 'bookmarks' | 'badges' | 'categories' });
  }

  protected search(event: Event): void {
    const field = event.target as HTMLInputElement;
    this.forum.go({ page: 'search', query: field.value.trim() });
    field.value = '';
    field.blur();
  }

  protected key(event: KeyboardEvent): void {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || isTypingTarget(event.target)) return;
    const place = this.forum.place();
    if (Date.now() - this.chord < 1200) {
      this.chord = 0;
      const view = ({ h: 'latest', n: 'new', u: 'unread', t: 'top' } as Readonly<Record<string, ListView>>)[event.key];
      if (view) this.forum.go({ page: 'list', view });
      else if (event.key === 'c') this.forum.go({ page: 'categories' });
      else if (event.key === 'm') this.forum.go({ page: 'messages' });
      else if (event.key === 'b') this.forum.go({ page: 'bookmarks' });
      else if (event.key === 'p') this.forum.go({ page: 'user', name: ME, tab: 'summary' });
    } else if (event.key === 'g') this.chord = Date.now();
    else if (event.key === '/') this.field().nativeElement.offsetParent ? this.field().nativeElement.focus() : this.forum.go({ page: 'search', query: '' });
    else if (event.key === 'c') this.drafts.newTopic(place.page === 'list' ? place.category : null);
    else if (event.key === 'u' && this.forum.canGoBack()) this.forum.back();
    else if (event.key === '.' && this.forum.arrived()) this.forum.showArrived();
    else return;
    event.preventDefault();
  }
}
