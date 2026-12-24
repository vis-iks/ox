import { Component, computed, inject, signal } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { TabsModule } from '@openng/optimus-ui/tabs';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { CategoryCard, StreamCard, VideoCard } from './cards';
import { Channels } from './channels';
import { Menus } from './menus';
import { type Channel, shortCount } from './model';
import { PAGE_STYLES } from './page-styles';
import { Face, Tool } from './parts';
import { View } from './view';

/** Everything you follow: who is live, their videos, your categories, and the list to clean up. */
@Component({
  selector: 'ox-live-stream-following',
  imports: [ButtonModule, CategoryCard, Face, OxEmptyState, StreamCard, TabsModule, Tool, VideoCard],
  template: `
    <div class="page">
      <h1>Following</h1>
      <p-tabs [value]="tab()" (valueChange)="tab.set($any($event))">
        <p-tablist>
          <p-tab value="live">Live</p-tab>
          <p-tab value="videos">Videos</p-tab>
          <p-tab value="categories">Categories</p-tab>
          <p-tab value="channels">Channels</p-tab>
        </p-tablist>
      </p-tabs>
      @switch (tab()) {
        @case ('live') {
          @if (live().length) {
            <div class="cards">@for (channel of live(); track channel.id) { <ox-live-stream-card [channel]="channel" /> }</div>
          } @else {
            <ox-empty-state icon="pi pi-video" title="Nobody you follow is live" text="Watch one of their videos, or look who else is on." actionLabel="Browse" (onAction)="view.go({ page: 'browse', tab: 'channels' })" />
          }
        }
        @case ('videos') {
          <div class="cards">
            @for (item of videos(); track item.recording.id) { <ox-live-stream-video [channel]="item.channel" [recording]="item.recording" [owner]="true" /> } @empty { <span class="muted">No videos yet.</span> }
          </div>
        }
        @case ('categories') {
          @if (categories().length) {
            <div class="covers">@for (category of categories(); track category.id) { <ox-live-stream-cover [category]="category" /> }</div>
          } @else {
            <ox-empty-state icon="pi pi-th-large" title="No categories yet" text="Follow a category and it comes here." actionLabel="Show categories" (onAction)="view.go({ page: 'browse', tab: 'categories' })" />
          }
        }
        @default {
          <ul>
            @for (channel of channels.mine(); track channel.id) {
              <li>
                <button type="button" class="who" (click)="view.channel(channel.id)"><ox-live-stream-face [name]="channel.name" size="2.5rem" [live]="channel.viewers > 0" /><span class="names"><strong>{{ channel.name }}</strong><span class="muted">{{ facts(channel) }}</span></span></button>
                <ox-live-stream-tool [icon]="channels.followed()[channel.id] === 'off' ? 'pi pi-bell-slash' : 'pi pi-bell'" [label]="'When to tell you about ' + channel.name" (click)="bell($event, channel)" />
                <p-button size="small" severity="secondary" label="Unfollow" (onClick)="menus.unfollow(channel)" />
              </li>
            } @empty {
              <ox-empty-state icon="pi pi-heart" title="You follow nobody yet" text="Press the heart of a channel and it comes here." actionLabel="Browse" (onAction)="view.go({ page: 'browse', tab: 'channels' })" />
            }
          </ul>
        }
      }
    </div>
  `,
  styles: `
    ${PAGE_STYLES}
    .page { gap: 1.25rem; }
    ul { display: grid; max-width: 48rem; margin: 0; padding: 0; list-style: none; }
    li { display: flex; align-items: center; gap: 0.5rem; padding: 0.625rem 0; border-bottom: 1px solid var(--p-content-border-color); }
    .who { display: flex; flex: 1; align-items: center; gap: 0.875rem; min-width: 0; padding: 0.25rem; border: 0; border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
    .who:focus-visible { outline: 2px solid var(--p-primary-color); }
    .names { display: grid; min-width: 0; }
    .names > * { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .who:hover strong { text-decoration: underline; }
  `,
})
export class FollowingPage {
  protected readonly channels = inject(Channels);
  protected readonly view = inject(View);
  protected readonly menus = inject(Menus);
  protected readonly tab = signal<'live' | 'videos' | 'categories' | 'channels'>('live');
  protected readonly live = computed(() => this.channels.mine().filter((channel) => channel.viewers));
  protected readonly categories = computed(() => this.channels.categories().filter((category) => this.channels.liked().has(category.id)));
  protected readonly videos = computed(() => this.channels.mine().flatMap((channel) => channel.recordings.filter((recording) => recording.kind === 'broadcast').map((recording) => ({ channel, recording }))).sort((a, b) => a.recording.daysAgo - b.recording.daysAgo).slice(0, 24));

  protected facts(channel: Channel): string {
    const own = this.channels.subscriptions()[channel.id];
    return [channel.viewers ? `Live, ${shortCount(channel.viewers)} watching` : 'Not live', `${shortCount(channel.followers)} followers`, own ? `subscribed for ${own.months} ${own.months === 1 ? 'month' : 'months'}` : null].filter(Boolean).join(' · ');
  }

  protected bell(event: Event, channel: Channel): void {
    this.view.menu.set({ items: this.menus.bell(channel), at: event.currentTarget as HTMLElement });
  }
}
