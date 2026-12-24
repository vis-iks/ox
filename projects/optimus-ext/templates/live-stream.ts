import { Component, computed, effect, inject, untracked, viewChild } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { ContextMenu } from '@openng/optimus-ui/contextmenu';
import { Broadcast } from './live-stream/broadcast';
import { BrowsePage } from './live-stream/browse-page';
import { CategoryPage } from './live-stream/category-page';
import { ChannelPage } from './live-stream/channel-page';
import { Channels } from './live-stream/channels';
import { Chat } from './live-stream/chat';
import { Dashboard } from './live-stream/dashboard';
import { Dialogs } from './live-stream/dialogs';
import { FollowingPage } from './live-stream/following-page';
import { HomePage } from './live-stream/home-page';
import { Menus } from './live-stream/menus';
import { ME } from './live-stream/model';
import { Playback } from './live-stream/playback';
import { Player } from './live-stream/player';
import { Points } from './live-stream/points';
import { Prefs } from './live-stream/prefs';
import { RecordingPage } from './live-stream/recording-page';
import { SearchPage } from './live-stream/search-page';
import { Side } from './live-stream/side';
import { Timers } from './live-stream/timers';
import { Places, TopBar } from './live-stream/top-bar';
import { UserCard } from './live-stream/user-card';
import { View } from './live-stream/view';
import { WhisperBox } from './live-stream/whisper-box';
import { Whispers } from './live-stream/whispers';

/**
 * Live stream
 * Live video with a chat: browse who is on, watch, follow and subscribe, vote, predict, make clips, moderate, and go live yourself.
 * Everything lives in memory in `live-stream/`: replace `data.ts` with your own, put your `<video>` in `player.ts`, and feed `chat.ts`
 * from your socket instead of its timer.
 */
@Component({
  selector: 'ox-live-stream-page',
  imports: [BrowsePage, ButtonModule, CategoryPage, ChannelPage, ContextMenu, Dashboard, Dialogs, FollowingPage, HomePage, Places, Player, RecordingPage, SearchPage, Side, TopBar, UserCard, WhisperBox],
  providers: [Broadcast, Channels, Chat, Menus, Playback, Points, Prefs, Timers, View, Whispers],
  template: `
    @if (!theatre()) { <ox-live-stream-top /> }
    <div class="body">
      @if (!theatre()) { <ox-live-stream-side /> }
      <main>
        @for (now of [{ key: key() }]; track now.key) {
          @switch (view.place().page) {
            @case ('home') { <ox-live-stream-home /> }
            @case ('following') { <ox-live-stream-following /> }
            @case ('dashboard') { <ox-live-stream-dashboard /> }
            @case ('browse') { <ox-live-stream-browse [tab]="browse()" /> }
            @case ('category') { <ox-live-stream-category [id]="id()" /> }
            @case ('search') { <ox-live-stream-found [words]="words()" /> }
            @case ('channel') {
              @if (recording(); as own) { <ox-live-stream-recording [channelId]="id()" [id]="own" /> } @else { <ox-live-stream-channel [id]="id()" [tab]="tab()" /> }
            }
          }
        }
      </main>
      <div class="corner">
        @if (view.whisper() !== null) { <ox-live-stream-whispers /> }
        @if (corner(); as channelId) { <ox-live-stream-player [small]="true" [channelId]="channelId" /> }
      </div>
      @if (view.notice(); as notice) {
        <div class="notice" role="status">
          <span>{{ notice.text }}</span>
          @if (notice.action; as action) { <p-button size="small" [text]="true" [label]="action.label" (onClick)="view.notice.set(null); action.run()" /> }
        </div>
      }
    </div>
    @if (!theatre() && !watching()) { <ox-live-stream-places class="bottom" /> }
    <p-contextmenu #menu appendTo="body" [model]="view.menu()?.items ?? []" />
    <ox-live-stream-person />
    <ox-live-stream-dialogs />
  `,
  host: { '(document:keydown)': 'keys($event)' },
  styles: `
    :host { position: relative; display: flex; flex-direction: column; height: 100%; min-height: 0; }
    .body { position: relative; display: flex; flex: 1; min-height: 0; }
    main { position: relative; flex: 1; min-width: 0; overflow-y: auto; }
    .corner { position: absolute; z-index: 6; right: 1rem; bottom: 1rem; display: flex; flex-direction: column; justify-content: flex-end; gap: 0.75rem; width: min(20rem, calc(100% - 2rem)); height: calc(100% - 2rem); pointer-events: none; }
    .corner > * { pointer-events: auto; }
    .corner ox-live-stream-player { flex: none; border-radius: var(--p-content-border-radius); box-shadow: var(--p-overlay-popover-shadow); }
    .notice { position: absolute; z-index: 7; bottom: 1.5rem; left: 50%; display: flex; align-items: center; gap: 0.5rem; box-sizing: border-box; max-width: calc(100% - 2rem); min-height: 2.75rem; padding: 0.375rem 0.5rem 0.375rem 1rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: var(--p-overlay-popover-background); box-shadow: var(--p-overlay-popover-shadow); transform: translateX(-50%); }
    .notice span { display: -webkit-box; overflow: hidden; padding-inline-end: 0.5rem; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
    .notice p-button { flex: none; }
    .bottom { display: none; }
    @media (max-width: 48rem) {
      ox-live-stream-side { display: none; }
      .bottom { display: flex; flex: none; }
      .notice { bottom: 1rem; width: max-content; }
      .corner { right: 0.75rem; bottom: 0.75rem; }
      .corner ox-live-stream-player { align-self: flex-end; width: 14rem; }
    }
  `,
})
export class LiveStreamPage {
  protected readonly view = inject(View);
  private readonly channels = inject(Channels);
  private readonly chat = inject(Chat);
  private readonly playback = inject(Playback);
  private readonly prefs = inject(Prefs);
  private readonly broadcast = inject(Broadcast);
  private readonly timers = inject(Timers);
  private readonly menu = viewChild.required<ContextMenu>('menu');
  private readonly top = viewChild(TopBar);
  protected readonly id = computed(() => {
    const place = this.view.place();
    return place.page === 'channel' || place.page === 'category' ? place.id : '';
  });
  protected readonly tab = computed(() => {
    const place = this.view.place();
    return place.page === 'channel' ? place.tab : undefined;
  });
  protected readonly recording = computed(() => {
    const place = this.view.place();
    return place.page === 'channel' ? place.recording : undefined;
  });
  protected readonly browse = computed(() => {
    const place = this.view.place();
    return place.page === 'browse' ? place.tab : 'categories';
  });
  protected readonly words = computed(() => {
    const place = this.view.place();
    return place.page === 'search' ? place.words : '';
  });
  /** Another key is another page, which starts at its top. */
  protected readonly key = computed(() => [this.view.place().page, this.id(), this.recording(), this.words()].join('/'));
  protected readonly watching = computed(() => this.view.place().page === 'channel');
  protected readonly theatre = computed(() => this.playback.theatre() && this.watching() && !this.recording());
  /** The stream that goes on while you are somewhere else. */
  protected readonly corner = computed(() => {
    const id = this.playback.channelId();
    const place = this.view.place();
    const here = place.page === 'channel' && !place.recording && (place.id === id || this.channels.of(place.id).hosts === id);
    return here ? null : id;
  });

  constructor() {
    effect(() => {
      const open = this.view.menu();
      if (open) untracked(() => this.openMenu(open.at));
    });
    effect(() => {
      const place = this.view.place();
      untracked(() => this.arrive(place.page === 'channel' && !place.recording, place.page === 'dashboard'));
    });
    // Somebody you follow starts while you look around.
    this.timers.after(25_000, () => this.starts('train'));
  }

  protected keys(event: KeyboardEvent): void {
    const target = event.target as HTMLElement;
    if (event.key !== '/' || this.view.dialog() || target.closest?.('input, textarea, [contenteditable]')) return;
    event.preventDefault();
    this.top()?.search();
  }

  /** Elsewhere the stream goes on in the corner, if you like that; a chat only runs where you see it. */
  private arrive(watching: boolean, hosting: boolean): void {
    if (watching) return;
    this.chat.open(hosting && this.broadcast.state() === 'live' ? ME : null);
    this.playback.theatre.set(false);
    const recording = Boolean(this.recording());
    if (recording || !this.prefs.corner() || !this.playback.playing()) this.playback.close();
  }

  private starts(id: string): void {
    const channel = this.channels.of(id);
    this.channels.edit(id, { viewers: 212, minutes: 0 });
    const bell = this.channels.followed()[id];
    if (!bell || bell === 'off') return;
    this.channels.tell({ icon: 'pi pi-video', text: `${channel.name} is live: ${channel.title}`, channelId: id });
    if (this.prefs.tellLive()) this.view.say(`${channel.name} is live`, { label: 'Watch', run: () => this.view.channel(id) });
  }

  /** One menu for everything: at the pointer, or under the button that asked. */
  private openMenu(at: MouseEvent | HTMLElement): void {
    const menu = this.menu();
    menu.hide();
    if (at instanceof MouseEvent) return menu.show(at);
    const box = at.getBoundingClientRect();
    // After the click that asked for it, which would close it again.
    setTimeout(() => menu.show({ pageX: box.left + window.scrollX, pageY: box.bottom + 4 + window.scrollY, stopPropagation: () => undefined, preventDefault: () => undefined }));
  }
}
