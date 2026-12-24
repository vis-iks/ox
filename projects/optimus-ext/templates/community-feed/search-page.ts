import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Avatar } from '@openng/optimus-ui/avatar';
import { Badge } from '@openng/optimus-ui/badge';
import { Button } from '@openng/optimus-ui/button';
import { TabsModule } from '@openng/optimus-ui/tabs';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxNameColor } from 'optimus-ext/name-color';
import { richTextToPlain } from 'optimus-ext/rich-text';
import { type Place, type SearchTab, excerpt, matches, sortPosts, total } from './model';
import { Ago, JoinButton, Mark, PersonName, PlaceName } from './parts';
import { PEOPLE } from './people';
import { PostList, SortBar } from './post-list';
import { Feed } from './store';

/** What was found, by kind: posts, comments, communities and people. */
@Component({
  selector: 'ox-community-feed-search',
  imports: [Ago, Avatar, Badge, Button, FormsModule, JoinButton, Mark, OxEmptyState, OxNameColor, PersonName, PlaceName, PostList, SortBar, TabsModule],
  template: `
    @let own = place();
    <h1>{{ own.query ? 'Results for "' + own.query + '"' : 'Search' }}</h1>
    @if (own.community) { <p>Only in {{ feed.community(own.community)?.name }}. <button type="button" class="plain" (click)="feed.go({ page: 'search', query: own.query, tab: own.tab })">Look everywhere</button></p> }
    <p-tabs [value]="own.tab"><p-tablist>@for (tab of tabs(); track tab.id) { <p-tab [value]="tab.id" (click)="show(tab.id)">{{ tab.label }} @if (own.query) { <p-badge severity="secondary" [value]="tab.count" /> }</p-tab> }</p-tablist></p-tabs>
    @if (busy()) {
      <ox-empty-state kind="loading" [delay]="0" [lines]="6" />
    } @else if (!own.query) {
      <ox-empty-state icon="pi pi-search" title="What are you looking for?" text="Type a word in the field on top: a plant, a place, somebody." [showActionButton]="false" />
    } @else {
      @switch (own.tab) {
        @case ('posts') { @if (posts().length) { <ox-community-feed-sort /><ox-community-feed-posts [posts]="sorted()" /> } }
        @case ('comments') {
          <ul>@for (hit of comments(); track hit.comment.id) { <li class="said"><span class="muted"><ox-community-feed-person [name]="hit.comment.author!" /> in <ox-community-feed-place [id]="hit.post.community" />, <ox-community-feed-ago [at]="hit.comment.at" /></span><span>{{ part(hit.comment.html) }}</span><p-button size="small" severity="secondary" [text]="true" icon="pi pi-comments" [label]="hit.post.title" (onClick)="feed.go({ page: 'post', id: hit.post.id, comment: hit.comment.id })" /></li> }</ul>
        }
        @case ('communities') {
          <ul>@for (hit of communities(); track hit.id) { <li><ox-community-feed-mark size="2.5rem" [id]="hit.id" /><div><ox-community-feed-place [id]="hit.id" /><span class="muted">{{ hit.about }}</span><span class="muted">{{ feed.members(hit.id) }}</span></div><ox-community-feed-join [id]="hit.id" /></li> }</ul>
        }
        @case ('people') {
          <ul>@for (hit of people(); track hit.name) { <li><p-avatar shape="circle" size="large" [label]="hit.name.charAt(0).toUpperCase()" [oxNameColor]="hit.name" aria-hidden="true" /><div><ox-community-feed-person [name]="hit.name" /><span class="muted">{{ hit.about }}</span></div></li> }</ul>
        }
      }
      @if (!found()) { <ox-empty-state kind="no-results" [title]="'No ' + own.tab + ' for ' + own.query" [text]="other() ? 'There are results under ' + other()!.label.toLowerCase() + '.' : 'Try fewer or other words.'" [showActionButton]="!!other()" [actionLabel]="other() ? 'Show ' + other()!.label.toLowerCase() : null" (onAction)="show(other()!.id)" /> }
    }
  `,
  styles: `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.75rem; }
    h1 { margin: 0; font-size: 1.375rem; font-weight: 600; overflow-wrap: anywhere; }
    p { margin: 0; color: var(--p-text-muted-color); }
    p-tab { display: inline-flex; align-items: center; gap: 0.5rem; }
    ul { display: grid; margin: 0; padding: 0; list-style: none; }
    li { display: flex; align-items: center; gap: 0.875rem; padding: 0.875rem 0; border-top: 1px solid var(--p-content-border-color); }
    li:first-child { border-top: 0; }
    li > div { display: grid; flex: 1; min-width: 0; }
    .said { display: grid; justify-items: start; gap: 0.25rem; }
    .muted { color: var(--p-text-muted-color); font-size: 0.875rem; }
    .plain { padding: 0; border: 0; background: none; color: var(--p-primary-color); font: inherit; cursor: pointer; }
    .plain:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
  `,
})
export class SearchPage {
  protected readonly feed = inject(Feed);
  readonly place = input.required<Extract<Place, { page: 'search' }>>();
  protected readonly busy = signal(false);
  private readonly query = computed(() => this.place().query);
  private readonly readable = computed(() => this.feed.posts().filter((post) => this.feed.visible(post) && (!this.place().community || post.community === this.place().community)));
  protected readonly posts = computed(() => (this.query() ? this.readable().filter((post) => matches(`${post.title} ${richTextToPlain(post.html ?? '')} ${this.feed.community(post.community)?.name}`, this.query())) : []));
  protected readonly sorted = computed(() => sortPosts(this.posts(), this.feed.order(), this.feed.days()));
  protected readonly comments = computed(() => (this.query() ? this.readable().flatMap((post) => post.comments.filter((comment) => comment.author && !comment.removed && !this.feed.blocked().has(comment.author) && matches(richTextToPlain(comment.html), this.query())).map((comment) => ({ post, comment }))).sort((a, b) => total(b.comment) - total(a.comment)).slice(0, 40) : []));
  protected readonly communities = computed(() => (this.query() ? this.feed.communities().filter((own) => matches(`${own.name} ${own.about}`, this.query())) : []));
  protected readonly people = computed(() => (this.query() ? PEOPLE.filter((own) => matches(`${own.name} ${own.about}`, this.query())) : []));
  protected readonly tabs = computed<readonly { readonly id: SearchTab; readonly label: string; readonly count: number }[]>(() => [{ id: 'posts', label: 'Posts', count: this.posts().length }, { id: 'comments', label: 'Comments', count: this.comments().length }, { id: 'communities', label: 'Communities', count: this.communities().length }, { id: 'people', label: 'People', count: this.people().length }]);
  protected readonly found = computed(() => this.tabs().find((tab) => tab.id === this.place().tab)!.count > 0);
  /** Another kind that does have something. */
  protected readonly other = computed(() => this.tabs().find((tab) => tab.count > 0));

  constructor() {
    // A server would take a moment.
    effect(() => {
      if (!this.query()) return;
      untracked(() => {
        this.busy.set(true);
        this.feed.later(() => this.busy.set(false), 350);
      });
    });
  }

  protected show(tab: SearchTab): void {
    this.feed.place.set({ ...this.place(), tab });
  }

  protected part(html: string): string {
    return excerpt(html, 200);
  }
}
