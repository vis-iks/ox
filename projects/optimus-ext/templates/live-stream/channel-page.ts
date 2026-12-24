import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { TabsModule } from '@openng/optimus-ui/tabs';
import { ChannelHead } from './channel-head';
import { AboutTab, ChannelHome, ScheduleTab, VideosTab } from './channel-tabs';
import { Channels } from './channels';
import { Chat } from './chat';
import { ChatPanel } from './chat-panel';
import { type ChannelTab, ME } from './model';
import { Tool, slotDate } from './parts';
import { scene } from './pictures';
import { Playback } from './playback';
import { Player } from './player';
import { Points } from './points';
import { Timers } from './timers';
import { View } from './view';

const TABS: readonly { readonly id: ChannelTab; readonly label: string }[] = [{ id: 'home', label: 'Home' }, { id: 'about', label: 'About' }, { id: 'schedule', label: 'Schedule' }, { id: 'videos', label: 'Videos' }, { id: 'clips', label: 'Clips' }];
/** Channels that take their viewers somewhere else while you watch: from, to, and after how many seconds. */
const RAIDS: Readonly<Record<string, { readonly to: string; readonly after: number }>> = { soup: { to: 'dough', after: 20 } };

/** One channel: the stream with its chat, or what to do while it is not live, and everything it made before. */
@Component({
  selector: 'ox-live-stream-channel',
  imports: [AboutTab, ButtonModule, ChannelHead, ChannelHome, ChatPanel, Player, ScheduleTab, TabsModule, Tool, VideosTab],
  template: `
    <div class="watch">
      @if (channel().viewers) {
        <div class="screen">
          <ox-live-stream-player [channelId]="id()" />
          @if (raid(); as going) {
            <div class="raid" role="status"><span><strong>{{ channel().name }} goes over to {{ channels.of(going.to).name }}</strong>You come along in {{ going.left }} s</span><p-button size="small" label="Go now" (onClick)="follow(going.to)" /><p-button size="small" severity="secondary" label="Stay here" (onClick)="raid.set(null)" /></div>
          }
        </div>
      } @else if (host(); as other) {
        <div class="screen">
          <div class="hosting"><span>{{ channel().name }} is not live, and shows <button type="button" (click)="view.channel(other.id)">{{ other.name }}</button></span></div>
          <ox-live-stream-player [channelId]="other.id" />
        </div>
      } @else {
        <div class="off" [style.background-image]="'linear-gradient(rgb(0 0 0 / 0.55), rgb(0 0 0 / 0.75)), url(&quot;' + picture() + '&quot;)'">
          <span class="tag">Not live</span>
          <strong>{{ next() ?? (id() === me ? 'You are not live now' : 'Nothing planned yet') }}</strong>
          <div class="buttons">
            @if (id() === me) { <p-button icon="pi pi-video" label="Go live" (onClick)="view.go({ page: 'dashboard' })" /> }
            @if (channel().recordings[0]; as last) { <p-button severity="secondary" icon="pi pi-play" label="Watch the last one" (onClick)="view.go({ page: 'channel', id: id(), recording: last.id })" /> }
          </div>
        </div>
      }
      @if (!playback.theatre() || !channel().viewers) {
        <ox-live-stream-head [id]="id()" [class.brief]="chatFirst()" />
        <p-tabs [value]="shown()" (valueChange)="choose($event)" [scrollable]="true">
          <p-tablist>
            @if (channel().viewers) { <p-tab class="narrow" value="chat">Chat</p-tab> }
            @for (item of tabs; track item.id) { <p-tab [value]="item.id">{{ item.label }}</p-tab> }
          </p-tablist>
        </p-tabs>
        <div class="content" [class.wide]="chatFirst()">
          @switch (content()) {
            @case ('about') { <ox-live-stream-about [id]="id()" /> }
            @case ('schedule') { <ox-live-stream-schedule [id]="id()" /> }
            @case ('videos') { <ox-live-stream-videos [id]="id()" /> }
            @case ('clips') { <ox-live-stream-videos [id]="id()" [clips]="true" /> }
            @default { <ox-live-stream-channel-home [id]="id()" /> }
          }
        </div>
      }
    </div>
    @if (channel().viewers) {
      @if (playback.chat()) {
        <ox-live-stream-chat role="complementary" aria-label="Chat" [folds]="true" [class.behind]="!chatFirst()" />
      } @else {
        <div class="open"><ox-live-stream-tool side="bottom" icon="pi pi-comments" label="Show the chat" (click)="playback.chat.set(true)" /></div>
      }
    }
  `,
  host: { '[class.theatre]': 'playback.theatre()' },
  styles: `
    :host { display: flex; height: 100%; min-height: 0; }
    .watch { flex: 1; min-width: 0; overflow-y: auto; container: watch / inline-size; }
    .screen { position: relative; background: #000; }
    /* Wide enough to be big, low enough to see whose stream it is. */
    ox-live-stream-player { max-width: calc((100vh - 15rem) * 16 / 9); margin: 0 auto; }
    :host(.theatre) .watch { display: flex; background: #000; }
    :host(.theatre) .screen { flex: 1; }
    :host(.theatre) ox-live-stream-player { max-width: none; height: 100%; aspect-ratio: auto; }
    ox-live-stream-chat { flex: none; width: 21rem; border-inline-start: 1px solid var(--p-content-border-color); }
    .open { position: absolute; z-index: 2; top: 0.625rem; right: 0.625rem; border-radius: 50%; background: var(--p-content-background); }
    .raid, .hosting { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; padding: 0.75rem 1rem; background: var(--p-content-background); color: var(--p-text-color); }
    .raid { position: absolute; z-index: 2; inset: auto 1rem 4rem; border-radius: var(--p-content-border-radius); box-shadow: var(--p-overlay-popover-shadow); }
    .raid span { display: grid; flex: 1; }
    .hosting { background: var(--p-highlight-background); color: var(--p-highlight-color); }
    .hosting button { padding: 0; border: 0; background: none; color: inherit; font: inherit; font-weight: 600; text-decoration: underline; cursor: pointer; }
    .off { display: grid; place-content: center; justify-items: center; gap: 0.75rem; box-sizing: border-box; min-height: min(24rem, 50vh); padding: 2rem 1rem; background-position: center; background-size: cover; color: #fff; text-align: center; }
    .off strong { font-size: 1.25rem; }
    .tag { padding: 0.125rem 0.625rem; border-radius: 4px; background: rgb(255 255 255 / 0.2); font-weight: 600; }
    .buttons { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.5rem; margin-top: 0.5rem; }
    p-tabs { display: block; padding: 0 0.75rem; }
    .narrow { display: none; }
    @media (max-width: 62rem) {
      :host { flex-direction: column; }
      .watch { flex: 0 1 auto; overflow: visible; }
      :host:has(.behind), :host:not(:has(ox-live-stream-chat)) { overflow-y: auto; }
      .narrow { display: inline-flex; }
      .content.wide, .behind, .open { display: none; }
      ox-live-stream-player { max-width: calc(45vh * 16 / 9); }
      ox-live-stream-chat { flex: 1 1 0; width: 100%; min-height: 16rem; border: 0; }
      p-tabs { padding: 0; }
    }
  `,
})
export class ChannelPage {
  protected readonly channels = inject(Channels);
  protected readonly view = inject(View);
  protected readonly playback = inject(Playback);
  private readonly chat = inject(Chat);
  private readonly points = inject(Points);
  private readonly timers = inject(Timers);
  readonly id = input.required<string>();
  readonly tab = input<ChannelTab | undefined>(undefined);
  protected readonly me = ME;
  protected readonly tabs = TABS;
  protected readonly raid = signal<{ readonly to: string; readonly left: number } | null>(null);
  protected readonly channel = computed(() => this.channels.of(this.id()));
  protected readonly live = computed(() => this.channel().viewers > 0);
  protected readonly host = computed(() => {
    const other = this.channel().hosts;
    return other && this.channels.of(other).viewers ? this.channels.of(other) : null;
  });
  protected readonly picture = computed(() => scene(this.channels.category(this.channel().categoryId).scene, this.channel().hue));
  protected readonly content = computed(() => this.tab() ?? 'home');
  /** In a narrow window the chat is one of the tabs, and the first. */
  protected readonly chatFirst = computed(() => this.live() && !this.tab());
  protected readonly narrow = signal(typeof matchMedia === 'function' && matchMedia('(max-width: 62rem)').matches);
  protected readonly shown = computed(() => (this.chatFirst() && this.narrow() ? 'chat' : this.content()));
  protected readonly next = computed(() => {
    const slot = this.channel().schedule.find((own) => slotDate(own.day, own.hour).getTime() > Date.now());
    if (!slot) return null;
    const date = slotDate(slot.day, slot.hour);
    const day = slot.day === 0 ? 'today' : slot.day === 1 ? 'tomorrow' : `on ${date.toLocaleDateString('en-GB', { weekday: 'long' })}`;
    return `Live again ${day} at ${date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
  });

  constructor() {
    effect((onCleanup) => {
      const id = this.id();
      const live = this.live();
      const host = this.host()?.id;
      onCleanup(untracked(() => this.enter(id, live, host)));
    });
    if (typeof matchMedia === 'function') {
      const query = matchMedia('(max-width: 62rem)');
      effect((onCleanup) => {
        const change = (): void => this.narrow.set(query.matches);
        query.addEventListener('change', change);
        onCleanup(() => query.removeEventListener('change', change));
      });
    }
  }

  protected choose(tab: unknown): void {
    if (tab === 'chat') this.view.place.set({ page: 'channel', id: this.id() });
    else this.view.tab(tab as ChannelTab);
  }

  protected follow(id: string): void {
    this.raid.set(null);
    this.view.channel(id);
    this.view.say('You came along with everybody');
  }

  private enter(id: string, live: boolean, host: string | undefined): () => void {
    this.raid.set(null);
    this.playback.open(live ? id : (host ?? id));
    this.chat.open(live ? id : null);
    if (live) this.points.enter(id);
    const raid = RAIDS[id];
    const stop = live && raid ? this.timers.after(raid.after * 1000, () => this.leaveFor(raid.to, 15)) : undefined;
    return () => {
      stop?.();
      // Who left already does not go along.
      this.raid.set(null);
    };
  }

  /** Counts down before everybody goes. */
  private leaveFor(to: string, left: number): void {
    this.raid.set({ to, left });
    const stop = this.timers.every(1000, () => {
      const now = this.raid();
      if (!now) return stop();
      if (now.left > 1) return this.raid.set({ to, left: now.left - 1 });
      stop();
      this.follow(to);
    });
  }
}
