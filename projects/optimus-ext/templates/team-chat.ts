import { Component, computed, effect, inject, untracked, viewChild } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { ContextMenu } from '@openng/optimus-ui/contextmenu';
import { OxLightbox } from 'optimus-ext/lightbox';
import { OX_PAGE_LAYOUT_IMPORTS } from 'optimus-ext/page-layout';
import { CallView } from './team-chat/call-view';
import { ChannelSide } from './team-chat/channel-side';
import { Commands } from './team-chat/commands';
import { Conversation } from './team-chat/conversation';
import { Dialogs } from './team-chat/dialogs';
import { FriendsPage } from './team-chat/friends-page';
import { Gallery } from './team-chat/gallery';
import { HomeSide } from './team-chat/home-side';
import { Menus } from './team-chat/menus';
import { Messages } from './team-chat/messages';
import { ME, named } from './team-chat/model';
import { FRIENDS_PAGE, Places, roomsOf } from './team-chat/places';
import { Prefs } from './team-chat/prefs';
import { ProfileCard } from './team-chat/profile-card';
import { Rail } from './team-chat/rail';
import { RoomHeader } from './team-chat/room-header';
import { SidePanel } from './team-chat/side-panel';
import { Switcher } from './team-chat/switcher';
import { Timers } from './team-chat/timers';
import { UserBar } from './team-chat/user-bar';
import { View } from './team-chat/view';
import { Voice } from './team-chat/voice';

/**
 * Team chat
 * Spaces with text and voice channels, direct messages and friends: threads, polls, pins, search, roles and calls. Everything
 * lives in memory in `team-chat/`: replace `data.ts` with your own, and call your API in `places.ts`, `messages.ts` and `voice.ts`.
 */
@Component({
  selector: 'ox-team-chat-page',
  imports: [ButtonModule, CallView, ChannelSide, ContextMenu, Conversation, Dialogs, FriendsPage, HomeSide, OX_PAGE_LAYOUT_IMPORTS, OxLightbox, ProfileCard, Rail, RoomHeader, SidePanel, Switcher, UserBar],
  providers: [Commands, Gallery, Menus, Messages, Places, Prefs, Timers, View, Voice],
  template: `
    <ox-page-layout side="wide" narrow="one" [(view)]="view.pane">
      <div oxPageSide class="side">
        <ox-team-chat-rail />
        <div class="lists">
          @if (places.atHome()) {
            <ox-team-chat-home />
          } @else {
            <ox-team-chat-channels />
          }
          <ox-team-chat-you />
        </div>
      </div>
      <section oxPageMain flush class="main" [attr.aria-label]="places.nameOf(places.roomId())">
        <ox-team-chat-header />
        @if (places.roomId() === friends) {
          <ox-team-chat-friends />
        } @else if (places.room()?.kind === 'voice') {
          <ox-team-chat-call [roomId]="places.roomId()" />
        } @else if (places.room()) {
          @if (calling()) {
            <ox-team-chat-call [roomId]="places.roomId()" [strip]="true" />
          }
          <ox-team-chat-conversation />
        } @else {
          <div class="nothing"><p>This space has no channels yet.</p></div>
        }
        @if (view.notice(); as notice) {
          <div class="notice" role="status">
            <span>{{ notice.text }}</span>
            @if (notice.action; as action) {
              <p-button size="small" [text]="true" [label]="action.label" (onClick)="view.notice.set(null); action.run()" />
            }
          </div>
        }
      </section>
      @if (panel()) {
        <ox-team-chat-panel />
      }
    </ox-page-layout>
    <p-contextmenu #menu appendTo="body" [model]="view.menu()?.items ?? []" />
    <ox-team-chat-profile />
    <ox-team-chat-switcher />
    <ox-team-chat-dialogs />
    <ox-lightbox [items]="gallery.items()" [(index)]="gallery.index" [(open)]="gallery.open" [infoOpen]="false" />
  `,
  host: { '(document:keydown)': 'keys($event)' },
  styles: `
    :host { position: relative; display: flex; flex-direction: column; height: 100%; min-height: 0; }
    .side { flex-direction: row; overflow: hidden; }
    .lists { display: flex; flex: 1; flex-direction: column; min-width: 0; min-height: 0; }
    .main { position: relative; overflow: hidden; }
    ox-team-chat-panel { flex: none; box-sizing: border-box; width: 21rem; border-inline-start: 1px solid var(--p-content-border-color); }
    .nothing { display: grid; flex: 1; place-content: center; color: var(--p-text-muted-color); }
    .notice { position: absolute; z-index: 5; bottom: 5.5rem; left: 50%; display: flex; align-items: center; gap: 0.5rem; box-sizing: border-box; max-width: calc(100% - 2rem); min-height: 2.75rem; padding: 0.375rem 0.5rem 0.375rem 1rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: var(--p-overlay-popover-background); box-shadow: var(--p-overlay-popover-shadow); transform: translateX(-50%); }
    .notice span { display: -webkit-box; overflow: hidden; padding-inline-end: 0.5rem; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
    .notice p-button { flex: none; }
    @media (max-width: 72rem) { ox-team-chat-panel { position: absolute; z-index: 4; inset: 0 0 0 auto; width: min(24rem, 100%); box-shadow: var(--p-overlay-popover-shadow); } }
    @media (max-width: 48rem) { ox-team-chat-panel { width: 100%; border: 0; box-shadow: none; } }
  `,
})
export class TeamChatPage {
  protected readonly places = inject(Places);
  protected readonly view = inject(View);
  protected readonly gallery = inject(Gallery);
  private readonly messages = inject(Messages);
  private readonly voice = inject(Voice);
  private readonly menu = viewChild.required<ContextMenu>('menu');
  protected readonly friends = FRIENDS_PAGE;
  protected readonly calling = computed(() => this.places.atHome() && this.voice.roomId() === this.places.roomId());
  /** Home has no members to show. */
  protected readonly panel = computed(() => this.view.panel() !== null && !(this.places.atHome() && this.view.panel()?.kind === 'members'));

  constructor() {
    effect(() => {
      const open = this.view.menu();
      if (open) untracked(() => this.openMenu(open.at));
    });
    // The page is alive: somebody needs you while you look around.
    this.messages.hear('volunteers', 'cleo', `<p>${named(ME, 'You')} can you bring the big pan on Thursday?</p>`, { after: 16_000 });
    this.messages.hear('ada', 'ada', '<p>I sent you the new poster. Do you like the date like this?</p>', { after: 42_000 });
  }

  protected keys(event: KeyboardEvent): void {
    const mod = event.ctrlKey || event.metaKey;
    const key = event.key.toLowerCase();
    if (mod && key === 'k') this.view.switcher.set(!this.view.switcher());
    else if (mod && event.shiftKey && key === 'f') this.view.show({ kind: 'search' });
    else if (mod && event.shiftKey && key === 'm') this.voice.toggleMuted();
    else if (event.altKey && (key === 'arrowup' || key === 'arrowdown')) this.step(key === 'arrowup' ? -1 : 1);
    else return;
    event.preventDefault();
  }

  /** The next channel of the list, or the one before. */
  private step(by: number): void {
    const space = this.places.space();
    const ids = space ? roomsOf(space).filter((room) => room.kind === 'text').map((room) => room.id) : [FRIENDS_PAGE, ...this.places.directs()];
    this.view.go(ids[(ids.indexOf(this.places.roomId()) + by + ids.length) % ids.length]);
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
