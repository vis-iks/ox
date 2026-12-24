import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { Badge } from '@openng/optimus-ui/badge';
import { Button } from '@openng/optimus-ui/button';
import { TabsModule } from '@openng/optimus-ui/tabs';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { CommunityAbout } from './community-about';
import { CommunitySettings } from './community-settings';
import { ModQueue } from './mod-queue';
import { sortPosts } from './model';
import { BellPicker, JoinButton, Mark } from './parts';
import { PostList, SortBar } from './post-list';
import { Feed } from './store';

/** A community: its banner, what is pinned, and its posts by label. Who moderates it also has the queue and the settings here. */
@Component({
  selector: 'ox-community-feed-community',
  imports: [Badge, BellPicker, Button, CommunityAbout, CommunitySettings, JoinButton, Mark, ModQueue, OxEmptyState, PostList, SortBar, TabsModule],
  template: `
    @if (own(); as own) {
      <div class="banner" [style.--hue]="own.hue"></div>
      <header>
        <ox-community-feed-mark size="4.5rem" [id]="own.id" />
        <div><h1>{{ own.name }}</h1><p>{{ feed.members(own.id) }}, {{ own.online.toLocaleString('en') }} here now</p></div>
        <span class="acts">
          <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-plus" label="New post" (onClick)="feed.go({ page: 'write', community: own.id })" />
          @if (own.id in feed.joined()) { <ox-community-feed-bell [id]="own.id" /> }
          <ox-community-feed-join [id]="own.id" />
          <p-button class="info" size="small" severity="secondary" [text]="true" icon="pi pi-info-circle" [ariaLabel]="about() ? 'Hide what it is about' : 'What it is about'" (onClick)="about.set(!about())" />
        </span>
      </header>
      @if (about()) { <ox-community-feed-about class="inline" [id]="own.id" (onFlair)="flair.set($event); about.set(false)" /> }
      @if (moderating()) {
        <p-tabs [value]="part() ?? 'posts'"><p-tablist>
          <p-tab value="posts" (click)="feed.go({ page: 'community', id: own.id })">Posts</p-tab>
          <p-tab value="queue" (click)="feed.go({ page: 'community', id: own.id, part: 'queue' })">Queue @if (queue(); as count) { <p-badge [value]="count" /> }</p-tab>
          <p-tab value="settings" (click)="feed.go({ page: 'community', id: own.id, part: 'settings' })">Settings</p-tab>
        </p-tablist></p-tabs>
      }
      @if (moderating() && part() === 'queue') {
        <ox-community-feed-queue [id]="own.id" />
      } @else if (moderating() && part() === 'settings') {
        <ox-community-feed-settings [community]="own" />
      } @else {
        @if (pinned().length && !flair()) {
          <section class="pinned" aria-label="Pinned">@for (post of pinned(); track post.id) { <button type="button" (click)="feed.go({ page: 'post', id: post.id })"><span class="muted"><i class="pi pi-thumbtack" aria-hidden="true"></i> Pinned</span><strong>{{ post.title }}</strong><span class="muted">{{ post.comments.length }} comments</span></button> }</section>
        }
        <div class="bar">
          <span class="flairs" role="group" aria-label="Posts about">@for (own of own.flairs; track own.id) { <button type="button" [style.--tint]="own.color" [attr.aria-pressed]="flair() === own.id" (click)="flair.set(flair() === own.id ? null : own.id)">{{ own.label }}</button> }</span>
          <ox-community-feed-sort />
        </div>
        @if (posts().length) {
          <ox-community-feed-posts [posts]="posts()" [inside]="true" />
        } @else {
          <ox-empty-state icon="pi pi-inbox" [title]="flair() ? 'No posts with this label' : 'No posts here'" [text]="feed.order() === 'top' || feed.order() === 'rising' ? 'Nothing in this period. Try another order.' : 'Write the first one.'" [actionLabel]="flair() ? 'Show every post' : 'New post'" (onAction)="flair() ? flair.set(null) : feed.go({ page: 'write', community: own.id })" />
        }
      }
    } @else {
      <ox-empty-state icon="pi pi-users" title="No such community" text="Look for another one, or make it yourself." actionLabel="To your feed" (onAction)="feed.go({ page: 'feed', id: 'home' })" />
    }
  `,
  styles: `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.75rem; }
    .banner { height: 6rem; border-radius: var(--p-content-border-radius); background: linear-gradient(100deg, color-mix(in srgb, hsl(var(--hue) 65% 55%), var(--p-content-background) 45%), color-mix(in srgb, hsl(calc(var(--hue) + 40) 65% 60%), var(--p-content-background) 65%)); }
    header { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 0.5rem 1rem; margin-top: -2.25rem; padding-inline: 1rem; }
    header ox-community-feed-mark { border: 4px solid var(--p-content-background); }
    header > div { flex: 1 1 10rem; min-width: 0; }
    h1 { margin: 0; font-size: 1.375rem; font-weight: 600; overflow-wrap: anywhere; }
    p { margin: 0; color: var(--p-text-muted-color); font-size: 0.875rem; }
    .acts { display: flex; align-items: center; gap: 0.5rem; }
    .info { display: none; }
    .inline { padding: 1rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); }
    p-tab { display: inline-flex; align-items: center; gap: 0.5rem; }
    .pinned { display: grid; grid-auto-columns: minmax(14rem, 1fr); grid-auto-flow: column; gap: 0.75rem; overflow-x: auto; }
    .pinned button { display: grid; align-content: space-between; gap: 0.375rem; padding: 0.875rem 1rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
    .pinned button:hover { background: var(--p-content-hover-background); }
    .pinned strong { font-weight: 600; }
    .pinned button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: -2px; }
    .muted { color: var(--p-text-muted-color); font-size: 0.875rem; }
    .muted i { font-size: 0.75rem; }
    .bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem 1rem; }
    .flairs { display: flex; flex-wrap: wrap; gap: 0.375rem; }
    .flairs button { padding: 0.1875rem 0.75rem; border: 1px solid transparent; border-radius: 1rem; background: color-mix(in srgb, var(--tint), transparent 86%); color: color-mix(in srgb, var(--tint), var(--p-text-color) 45%); font: inherit; font-size: 0.875rem; cursor: pointer; }
    .flairs button:hover { background: color-mix(in srgb, var(--tint), transparent 76%); }
    .flairs button[aria-pressed='true'] { border-color: var(--tint); }
    .flairs button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    @media (max-width: 72rem) { .info { display: block; } }
    @media (max-width: 40rem) { .banner { height: 4.5rem; } header { padding-inline: 0.25rem; } }
  `,
})
export class CommunityPage {
  protected readonly feed = inject(Feed);
  readonly id = input.required<string>();
  readonly part = input<'queue' | 'settings' | undefined>();
  protected readonly own = computed(() => this.feed.community(this.id()));
  protected readonly about = linkedSignal<unknown, boolean>({ source: this.id, computation: () => false });
  readonly flair = signal<string | null>(null);
  protected readonly moderating = computed(() => this.feed.moderates(this.id()));
  protected readonly queue = computed(() => this.feed.queue(this.id()).length);
  private readonly all = computed(() => this.feed.posts().filter((post) => post.community === this.id() && this.feed.visible(post)));
  protected readonly pinned = computed(() => (this.own()?.pinned ?? []).flatMap((id) => this.all().find((post) => post.id === id) ?? []));
  protected readonly posts = computed(() => sortPosts(this.all().filter((post) => !this.flair() || post.flair === this.flair()), this.feed.order(), this.feed.days()));
}
