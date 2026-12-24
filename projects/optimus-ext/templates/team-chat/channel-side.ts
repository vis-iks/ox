import { Component, inject } from '@angular/core';
import { Badge } from '@openng/optimus-ui/badge';
import { type Channel, OxChannelEnd, OxChannelGroupEnd, OxChannelList, OxChannelUnder } from 'optimus-ext/channel-list';
import { OxContextMenuTrigger } from 'optimus-ext/context-menu';
import type { Room } from './model';
import { Menus } from './menus';
import { Messages } from './messages';
import { Face, Tool } from './parts';
import { Places } from './places';
import { View } from './view';
import { Voice } from './voice';

/** The channels of the open space: fold, drag, right click; a voice channel lists who is in it. */
@Component({
  selector: 'ox-team-chat-channels',
  imports: [Badge, Face, OxChannelEnd, OxChannelGroupEnd, OxChannelList, OxChannelUnder, OxContextMenuTrigger, Tool],
  template: `
    @if (places.space(); as space) {
      <button type="button" class="title" aria-haspopup="menu" (click)="openSpace($event)"><strong>{{ space.name }}</strong><i class="pi pi-chevron-down" aria-hidden="true"></i></button>
      <div class="list" [oxContextMenuTrigger]="menu">
        <ox-channel-list [reorderable]="places.can('channels')" [groups]="messages.groups()" [selectedId]="places.roomId()" [(folded)]="places.folded" [ariaLabel]="'Channels of ' + space.name" (onSelect)="open($event)" (onMove)="places.move($event)">
          <ng-template oxChannelGroupEnd let-group>
            @if (places.can('channels')) {
              <ox-team-chat-tool class="add" icon="pi pi-plus" [label]="'New channel in ' + group.label" (click)="view.dialog.set({ kind: 'channel', groupId: group.id })" />
            }
          </ng-template>
          <ng-template oxChannelEnd let-channel>
            @if (channel.muted) {
              <i class="pi pi-bell-slash" aria-hidden="true"></i>
            } @else if (channel.mentions) {
              <p-badge severity="danger" [value]="channel.mentions" />
            } @else if (channel.unread) {
              <span class="dot"></span>
            }
          </ng-template>
          <ng-template oxChannelUnder let-channel>
            @if (voice.peopleIn(channel.id); as people) {
              @if (people.length) {
                <ul class="inside" [attr.aria-label]="'In ' + channel.name">
                  @for (id of people; track id) {
                    <li>
                      <button type="button" (click)="profile(id, $event)">
                        <ox-team-chat-face [id]="id" size="1.5rem" [class.speaks]="voice.speaking() === id && voice.roomId() === channel.id" /><span class="name">{{ places.person(id).name }}</span>
                        @if (voice.screens()[id]) {
                          <i class="pi pi-desktop" role="img" aria-label="Shares a screen"></i>
                        }
                        @if (id === 'me' ? voice.muted() : voice.silent().includes(id)) {
                          <i class="pi pi-volume-off" role="img" aria-label="Microphone off"></i>
                        }
                      </button>
                    </li>
                  }
                </ul>
              }
            }
          </ng-template>
        </ox-channel-list>
      </div>
    }
  `,
  styles: `
    :host { display: flex; flex: 1; flex-direction: column; min-height: 0; }
    .title { display: flex; flex: none; align-items: center; justify-content: space-between; gap: 0.5rem; box-sizing: border-box; width: 100%; height: 3.5rem; padding: 0 1rem; border: 0; border-bottom: 1px solid var(--p-content-border-color); background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
    .title:hover { background: var(--p-content-hover-background); }
    .title strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .title .pi { color: var(--p-text-muted-color); font-size: 0.75rem; }
    .list { flex: 1; padding: 0.75rem 0.5rem; overflow-y: auto; }
    button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: -2px; }
    .add { --p-button-sm-icon-only-width: 1.5rem; --p-button-icon-only-width: 1.5rem; margin-inline-end: 0.25rem; }
    .dot { width: 0.5rem; height: 0.5rem; border-radius: 50%; background: var(--p-primary-color); }
    .pi-bell-slash { font-size: 0.8125rem; }
    .inside { display: grid; margin: 0.125rem 0 0.375rem 1.5rem; padding: 0; list-style: none; }
    .inside button { display: flex; align-items: center; gap: 0.5rem; width: 100%; padding: 0.25rem 0.5rem; border: 0; border-radius: var(--p-content-border-radius); background: none; color: var(--p-text-muted-color); font: inherit; font-size: 0.875rem; cursor: pointer; }
    .inside button:hover { background: var(--p-content-hover-background); color: var(--p-text-color); }
    .inside .name { flex: 1; overflow: hidden; text-align: start; text-overflow: ellipsis; white-space: nowrap; }
    .inside .pi { font-size: 0.8125rem; }
    .speaks { border-radius: 50%; box-shadow: 0 0 0 2px var(--p-green-500); }
  `,
})
export class ChannelSide {
  protected readonly places = inject(Places);
  protected readonly messages = inject(Messages);
  protected readonly view = inject(View);
  protected readonly voice = inject(Voice);
  private readonly menus = inject(Menus);

  /** The menu of the channel under the pointer, or of the space beside them. */
  protected readonly menu = {
    show: (at: MouseEvent) => {
      const row = (at.target as HTMLElement | null)?.closest?.('li')?.querySelector<HTMLElement>('[data-channel]') ?? (document.activeElement as HTMLElement | null);
      const room = this.places.rooms().find((own) => own.id === row?.dataset['channel']);
      const space = this.places.space();
      if (!space) return false;
      at.preventDefault();
      this.view.menu.set({ items: room ? this.menus.room(room) : this.menus.space(space, true), at });
      return true;
    },
  };

  protected open(channel: Channel): void {
    const room = channel as Room;
    // A voice channel you are not in yet is joined; once you are, it opens.
    if (room.kind === 'voice') this.voice.join(room.id);
    this.view.go(room.id);
  }

  protected openSpace(event: Event): void {
    const space = this.places.space();
    if (space) this.view.menu.set({ items: this.menus.space(space, true), at: event.currentTarget as HTMLElement });
  }

  protected profile(id: string, event: Event): void {
    this.view.profile.set({ id, at: event.currentTarget as HTMLElement });
  }
}
