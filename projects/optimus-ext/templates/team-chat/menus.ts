import { Injectable, inject } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { DEFAULT_REACTIONS, hasReacted } from 'optimus-ext/reactions';
import { richTextToPlain } from 'optimus-ext/rich-text';
import { HOME, ME, type ChatMessage, type Room, type Space, named } from './model';
import { Messages } from './messages';
import { Places, roomsOf } from './places';
import { View } from './view';
import { Voice } from './voice';

const LINE: MenuItem = { separator: true };
/** Lines only between things: menus leave out what you may not do. */
const tidy = (items: readonly (MenuItem | false)[]): MenuItem[] => items.filter((item): item is MenuItem => item !== false).filter((item, i, all) => !item.separator || (i > 0 && i < all.length - 1 && !all[i + 1].separator));

/** What you can do with a message, channel, person and space: the same behind a right click and a button. */
@Injectable()
export class Menus {
  private readonly places = inject(Places);
  private readonly messages = inject(Messages);
  private readonly view = inject(View);
  private readonly voice = inject(Voice);

  message(message: ChatMessage, inThread: boolean): MenuItem[] {
    const mine = message.authorId === ME;
    const roomId = this.places.roomId();
    const direct = this.places.atHome();
    return tidy([
      { label: 'React', icon: 'pi pi-face-smile', items: DEFAULT_REACTIONS.map((emoji) => ({ label: emoji, command: () => this.messages.react(message.id, { emoji, on: !hasReacted(message.reactions ?? [], emoji) }) })) },
      !inThread && { label: 'Reply', icon: 'pi pi-reply', command: () => this.reply(message) },
      !inThread && !direct && { label: message.answers?.length ? 'Open the thread' : 'Start a thread', icon: 'pi pi-comments', command: () => this.view.show({ kind: 'thread', id: message.id }) },
      !message.poll && { label: 'Forward', icon: 'pi pi-share-alt', command: () => this.view.dialog.set({ kind: 'forward', message }) },
      LINE,
      Boolean(message.html) && { label: 'Copy text', icon: 'pi pi-copy', command: () => this.view.copy(richTextToPlain(message.html), 'Text copied') },
      { label: 'Copy link', icon: 'pi pi-link', command: () => this.view.copy(`https://chat.example.test/${roomId}/${message.id}`, 'Link copied') },
      !inThread && !mine && { label: 'Mark as unread', icon: 'pi pi-envelope', command: () => this.messages.markUnread(message) },
      !inThread && (direct || this.places.can('pin')) && { label: message.pinned ? 'Unpin' : 'Pin', icon: 'pi pi-thumbtack', command: () => this.pin(message) },
      LINE,
      mine && !message.poll && { label: 'Edit', icon: 'pi pi-pencil', command: () => this.messages.editing.set(message.id) },
      (mine || (!direct && this.places.can('remove'))) && { label: 'Delete', icon: 'pi pi-trash', command: () => this.remove(message) },
    ]);
  }

  reply(message: ChatMessage): void {
    this.messages.reply(this.places.roomId(), message.id);
    this.view.focus.update((count) => count + 1);
  }

  pin(message: ChatMessage): void {
    this.messages.change(message.id, { pinned: !message.pinned });
    if (message.pinned) this.view.undo('Message unpinned', () => this.messages.change(message.id, { pinned: true }));
    else this.view.say('Message pinned', { label: 'Show pins', run: () => this.view.show({ kind: 'pins' }) });
  }

  remove(message: ChatMessage): void {
    if (this.view.threadId() === message.id) this.view.close();
    this.view.undo('Message deleted', this.messages.remove(message.id));
  }

  room(room: Room): MenuItem[] {
    const channels = this.places.can('channels');
    const text = room.kind === 'text';
    const group = this.places.space()?.groups.find((own) => own.channels.some((other) => other.id === room.id));
    const place = group?.channels.findIndex((other) => other.id === room.id) ?? 0;
    return tidy([
      text ? { label: 'Mark as read', icon: 'pi pi-check', disabled: !this.messages.news(room.id).unread, command: () => this.messages.markRead(room.id) } : { label: 'Join', icon: 'pi pi-volume-up', command: () => this.voice.join(room.id) },
      text && { label: room.muted ? 'Unmute' : 'Mute', icon: room.muted ? 'pi pi-bell' : 'pi pi-bell-slash', command: () => this.places.editRoom(room.id, { muted: !room.muted }) },
      LINE,
      this.places.can('invite') && { label: 'Invite people', icon: 'pi pi-user-plus', command: () => this.view.dialog.set({ kind: 'invite' }) },
      { label: 'Copy link', icon: 'pi pi-link', command: () => this.view.copy(`https://chat.example.test/${room.id}`, 'Link copied') },
      LINE,
      channels && { label: 'Move up', icon: 'pi pi-arrow-up', disabled: place === 0, command: () => this.places.nudge(room.id, -1) },
      channels && { label: 'Move down', icon: 'pi pi-arrow-down', disabled: place === (group?.channels.length ?? 1) - 1, command: () => this.places.nudge(room.id, 1) },
      channels && { label: 'Edit channel', icon: 'pi pi-pencil', command: () => this.view.dialog.set({ kind: 'channel', groupId: group?.id ?? '', roomId: room.id }) },
      channels && { label: 'Delete channel', icon: 'pi pi-trash', command: () => this.view.dialog.set({ kind: 'delete-channel', roomId: room.id }) },
    ]);
  }

  person(id: string, at?: HTMLElement): MenuItem[] {
    const space = this.places.space();
    const { name } = this.places.person(id);
    const own = id === ME;
    const friend = this.places.friends()[id];
    return tidy([
      at !== undefined && { label: 'Profile', icon: 'pi pi-user', command: () => this.view.profile.set({ id, at }) },
      own && { label: 'Set a status', icon: 'pi pi-face-smile', command: () => this.view.dialog.set({ kind: 'status' }) },
      !own && { label: 'Message', icon: 'pi pi-envelope', command: () => this.write(id) },
      !own && { label: 'Call', icon: 'pi pi-phone', command: () => this.call(id) },
      space !== null && !own && { label: 'Mention', icon: 'pi pi-at', command: () => this.mention(id) },
      LINE,
      !own && friend === 'friend' && { label: 'Remove friend', icon: 'pi pi-user-minus', command: () => this.unfriend(id) },
      !own && !friend && { label: 'Add friend', icon: 'pi pi-user-plus', command: () => this.befriend(id) },
      space === null && { label: 'Close conversation', icon: 'pi pi-times', command: () => this.places.closeDirect(id) },
      LINE,
      space !== null && space.roles.length > 0 && this.places.can('members') && {
        label: 'Roles',
        icon: 'pi pi-shield',
        items: space.roles.map((role) => ({ label: role.name, icon: space.members[id]?.includes(role.id) ? 'pi pi-check' : 'pi', command: () => this.places.toggleRole(id, role.id) })),
      },
      space !== null && !own && id !== space.ownerId && this.places.can('members') && { label: 'Remove from space', icon: 'pi pi-ban', command: () => this.view.undo(`${name} was removed`, this.places.removeMember(id)) },
    ]);
  }

  space(space: Space, open: boolean): MenuItem[] {
    const mine = space.ownerId === ME;
    const go = (run: () => void) => () => {
      if (!open) this.view.enter(space.id);
      run();
    };
    return tidy([
      { label: 'Mark all as read', icon: 'pi pi-check', command: () => roomsOf(space).forEach((room) => this.messages.markRead(room.id)) },
      LINE,
      { label: 'Invite people', icon: 'pi pi-user-plus', command: go(() => this.view.dialog.set({ kind: 'invite' })) },
      open && this.places.can('channels') && { label: 'New channel', icon: 'pi pi-plus', command: () => this.view.dialog.set({ kind: 'channel', groupId: space.groups[0]?.id ?? '' }) },
      open && this.places.can('channels') && { label: 'New category', icon: 'pi pi-folder-plus', command: () => this.view.dialog.set({ kind: 'group' }) },
      { label: mine ? 'Space settings' : 'About this space', icon: 'pi pi-cog', command: go(() => this.view.dialog.set({ kind: 'space-settings', section: 'overview' })) },
      LINE,
      { label: mine ? 'Delete space' : 'Leave space', icon: mine ? 'pi pi-trash' : 'pi pi-sign-out', command: go(() => this.view.dialog.set({ kind: 'leave' })) },
    ]);
  }

  /** Opens the conversation with one person. */
  write(personId: string): void {
    this.places.raise(personId);
    this.view.profile.set(null);
    this.view.go(personId);
  }

  call(personId: string): void {
    this.write(personId);
    this.voice.join(personId);
  }

  /** Puts somebody's name in the field. */
  mention(personId: string): void {
    const key = this.places.roomId();
    const name = named(personId, this.places.person(personId).name);
    const before = this.messages.drafts()[key] ?? '';
    this.messages.draft(key, before.endsWith('</p>') ? `${before.slice(0, -4)} ${name}&nbsp;</p>` : `<p>${name}&nbsp;</p>`);
    this.view.profile.set(null);
    this.view.pane.set('main');
    this.view.focus.update((count) => count + 1);
  }

  befriend(personId: string): void {
    this.places.befriend(personId, 'outgoing');
    this.view.undo(`Request sent to ${this.places.person(personId).name}`, () => this.places.befriend(personId, null));
  }

  unfriend(personId: string): void {
    this.places.befriend(personId, null);
    this.view.undo(`${this.places.person(personId).name} is no longer a friend`, () => this.places.befriend(personId, 'friend'));
  }

  home(): void {
    this.view.enter(HOME);
  }
}
