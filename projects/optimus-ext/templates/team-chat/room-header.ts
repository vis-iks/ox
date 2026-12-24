import { Component, computed, inject } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { OxPageBack } from 'optimus-ext/page-layout';
import { Menus } from './menus';
import { Messages } from './messages';
import { Face, Tool } from './parts';
import { FRIENDS_PAGE, Places } from './places';
import { View } from './view';
import { Voice } from './voice';

/** Above the messages: where you are, what it is for, and the panels. */
@Component({
  selector: 'ox-team-chat-header',
  imports: [Face, OxPageBack, Tool],
  template: `
    @let room = places.room();
    <button type="button" oxPageBack aria-label="Back to the channels"><i class="pi pi-arrow-left" aria-hidden="true"></i></button>
    @if (friends()) {
      <i class="pi pi-users" aria-hidden="true"></i>
      <h2>Friends</h2>
    } @else if (room) {
      @if (room.kind === 'person') {
        <button type="button" class="who" (click)="profile(room.id, $event)"><ox-team-chat-face [id]="room.id" size="1.75rem" [presence]="true" /><h2>{{ room.name }}</h2></button>
      } @else {
        <i [class]="room.icon" [attr.aria-label]="room.locked ? 'Private channel' : null"></i>
        <h2>{{ room.name }}</h2>
      }
      @if (subject(); as subject) {
        <span class="topic" [attr.title]="subject">{{ subject }}</span>
      }
    }
    <span class="room"></span>
    @if (room && !friends()) {
      @if (room.kind === 'person') {
        <ox-team-chat-tool icon="pi pi-phone" label="Call" [disabled]="voice.roomId() === room.id" (click)="voice.join(room.id)" />
      }
      @if (room.kind === 'text') {
        <ox-team-chat-tool class="wide" icon="pi pi-comments" label="Threads" [on]="view.panel()?.kind === 'threads'" (click)="view.toggle('threads')" />
        <ox-team-chat-tool class="wide" [icon]="room.muted ? 'pi pi-bell-slash' : 'pi pi-bell'" [label]="room.muted ? 'Unmute this channel' : 'Mute this channel'" (click)="places.editRoom(room.id, { muted: !room.muted })" />
      }
      @if (room.kind !== 'voice') {
        <ox-team-chat-tool class="wide" icon="pi pi-thumbtack" label="Pinned messages" [on]="view.panel()?.kind === 'pins'" (click)="view.toggle('pins')" />
      }
      @if (!places.atHome()) {
        <ox-team-chat-tool class="wide" icon="pi pi-users" label="Members" [on]="view.panel()?.kind === 'members'" (click)="view.toggle('members')" />
      }
    }
    <span class="inbox"><ox-team-chat-tool icon="pi pi-inbox" [label]="messages.newMentions() ? 'Mentions, ' + messages.newMentions() + ' new' : 'Mentions'" [on]="view.panel()?.kind === 'inbox'" (click)="view.toggle('inbox')" />@if (messages.newMentions()) {<span class="dot"></span>}</span>
    <ox-team-chat-tool icon="pi pi-search" label="Search" [on]="view.panel()?.kind === 'search'" (click)="view.toggle('search')" />
    @if (room && !friends()) {
      <ox-team-chat-tool class="narrow" icon="pi pi-ellipsis-v" label="More" (click)="more($event)" />
    }
  `,
  host: { role: 'banner' },
  styles: `
    :host { display: flex; flex: none; align-items: center; gap: 0.25rem; box-sizing: border-box; height: 3.5rem; padding: 0 0.75rem 0 1rem; border-bottom: 1px solid var(--p-content-border-color); container-type: inline-size; }
    :host > .pi { color: var(--p-text-muted-color); }
    h2 { margin: 0 0.25rem; overflow: hidden; font-size: 1rem; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
    .who { display: flex; align-items: center; gap: 0.375rem; min-width: 0; padding: 0; border: 0; border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; cursor: pointer; }
    .who:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .topic { flex: 0 1 auto; min-width: 0; margin-inline-start: 0.5rem; padding-inline-start: 0.75rem; overflow: hidden; border-inline-start: 1px solid var(--p-content-border-color); color: var(--p-text-muted-color); font-size: 0.875rem; text-overflow: ellipsis; white-space: nowrap; }
    .room { flex: 1; }
    .inbox { position: relative; display: inline-flex; }
    .dot { position: absolute; top: 0.25rem; right: 0.25rem; width: 0.5rem; height: 0.5rem; border-radius: 50%; background: var(--p-red-500); pointer-events: none; }
    .narrow { display: none; }
    @container (max-width: 40rem) { .wide, .topic { display: none; } .narrow { display: inline-flex; } }
  `,
})
export class RoomHeader {
  protected readonly places = inject(Places);
  protected readonly messages = inject(Messages);
  protected readonly view = inject(View);
  protected readonly voice = inject(Voice);
  private readonly menus = inject(Menus);
  protected readonly friends = computed(() => this.places.roomId() === FRIENDS_PAGE);
  protected readonly subject = computed(() => {
    const room = this.places.room();
    return room?.kind === 'person' ? this.places.person(room.id).status : room?.topic;
  });

  protected profile(id: string, event: Event): void {
    this.view.profile.set({ id, at: event.currentTarget as HTMLElement });
  }

  /** What a narrow window has no place for. */
  protected more(event: Event): void {
    const room = this.places.room();
    if (!room) return;
    const person = room.kind === 'person';
    const panels: MenuItem[] = [
      ...(person ? [] : [{ label: 'Members', icon: 'pi pi-users', command: () => this.view.show({ kind: 'members' }) }]),
      ...(room.kind === 'text' ? [{ label: 'Threads', icon: 'pi pi-comments', command: () => this.view.show({ kind: 'threads' }) }] : []),
      ...(room.kind === 'voice' ? [] : [{ label: 'Pinned messages', icon: 'pi pi-thumbtack', command: () => this.view.show({ kind: 'pins' }) }]),
      { separator: true },
    ];
    this.view.menu.set({ items: [...panels, ...(person ? this.menus.person(room.id) : this.menus.room(room))], at: event.currentTarget as HTMLElement });
  }
}
