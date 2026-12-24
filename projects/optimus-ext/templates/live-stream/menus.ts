import { Injectable, inject } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { type Bell, Channels } from './channels';
import { Chat } from './chat';
import { type Channel, type Line, ME, type Recording } from './model';
import { View } from './view';
import { Whispers } from './whispers';

const LINE: MenuItem = { separator: true };
/** Lines only between things: menus leave out what you may not do. */
const tidy = (items: readonly (MenuItem | false)[]): MenuItem[] => items.filter((item): item is MenuItem => item !== false).filter((item, i, all) => !item.separator || (i > 0 && i < all.length - 1 && !all[i + 1].separator));
/** How long somebody can be kept quiet. */
const TIMEOUTS: readonly (readonly [label: string, seconds: number])[] = [['1 minute', 60], ['10 minutes', 600], ['1 hour', 3600], ['1 day', 86_400]];
const BELLS: readonly { readonly bell: Bell; readonly label: string; readonly icon: string }[] = [
  { bell: 'all', label: 'Tell me every time', icon: 'pi pi-bell' },
  { bell: 'some', label: 'Only what I often watch', icon: 'pi pi-bell' },
  { bell: 'off', label: 'Do not tell me', icon: 'pi pi-bell-slash' },
];

/** What you can do with a channel, video, message and person: the same behind a right click and a button. */
@Injectable()
export class Menus {
  private readonly channels = inject(Channels);
  private readonly chat = inject(Chat);
  private readonly view = inject(View);
  private readonly whispers = inject(Whispers);

  channel(channel: Channel): MenuItem[] {
    const followed = channel.id in this.channels.followed();
    const other = channel.id !== ME;
    return tidy([
      { label: channel.viewers ? 'Watch' : 'Go to the channel', icon: 'pi pi-play', command: () => this.view.channel(channel.id) },
      { label: 'Go to the videos', icon: 'pi pi-history', command: () => this.view.channel(channel.id, 'videos') },
      LINE,
      other && { label: followed ? 'Stop following' : 'Follow', icon: followed ? 'pi pi-heart-fill' : 'pi pi-heart', command: () => (followed ? this.unfollow(channel) : this.follow(channel)) },
      other && followed && { label: 'Tell me when it is live', icon: 'pi pi-bell', items: this.bell(channel) },
      { label: 'Share', icon: 'pi pi-share-alt', command: () => this.view.dialog.set({ kind: 'share', name: channel.name, path: channel.id }) },
      LINE,
      other && !followed && { label: 'Not interested', icon: 'pi pi-eye-slash', command: () => this.view.undo(`You will not see ${channel.name} in the lists`, this.channels.hide(channel.id)) },
      other && { label: 'Report', icon: 'pi pi-flag', command: () => this.view.dialog.set({ kind: 'report', name: channel.name }) },
    ]);
  }

  bell(channel: Channel): MenuItem[] {
    const now = this.channels.followed()[channel.id];
    return BELLS.map(({ bell, label, icon }) => ({ label, icon: bell === now ? 'pi pi-check' : icon, command: () => {
      this.channels.follow(channel.id, bell);
      this.view.say(bell === 'off' ? `${channel.name} stays quiet` : `You hear when ${channel.name} goes live`);
    } }));
  }

  follow(channel: Channel): void {
    this.channels.follow(channel.id, 'some');
    this.view.say(`You follow ${channel.name}`, { label: 'Undo', run: () => this.channels.follow(channel.id, null) });
  }

  unfollow(channel: Channel): void {
    this.view.undo(`You no longer follow ${channel.name}`, this.channels.follow(channel.id, null));
  }

  recording(channel: Channel, recording: Recording): MenuItem[] {
    const mine = channel.id === ME || recording.by === ME;
    const started = recording.id in this.channels.seen();
    return tidy([
      { label: 'Play', icon: 'pi pi-play', command: () => this.view.go({ page: 'channel', id: channel.id, recording: recording.id }) },
      started && { label: 'Start from the beginning', icon: 'pi pi-replay', command: () => {
        this.channels.seen.update(({ [recording.id]: _, ...rest }) => rest);
        this.view.go({ page: 'channel', id: channel.id, recording: recording.id });
      } },
      { label: 'Share', icon: 'pi pi-share-alt', command: () => this.view.dialog.set({ kind: 'share', name: recording.title, path: `${channel.id}/${recording.id}` }) },
      LINE,
      mine && { label: 'Delete', icon: 'pi pi-trash', command: () => this.view.undo(`“${recording.title}” is deleted`, this.channels.erase(channel.id, recording.id)) },
      !mine && { label: 'Report', icon: 'pi pi-flag', command: () => this.view.dialog.set({ kind: 'report', name: recording.title }) },
    ]);
  }

  line(line: Line, at?: HTMLElement): MenuItem[] {
    const id = this.chat.channelId() ?? '';
    const moderates = this.channels.moderates(id);
    const mine = line.author === ME;
    return tidy([
      !this.chat.closed() && { label: 'Reply', icon: 'pi pi-reply', command: () => this.reply(line) },
      { label: 'Copy text', icon: 'pi pi-copy', command: () => this.view.copy(line.text, 'Text copied') },
      moderates && { label: 'Pin', icon: 'pi pi-thumbtack', command: () => this.pin(line.text) },
      LINE,
      at !== undefined && !mine && { label: `About ${line.author}`, icon: 'pi pi-user', command: () => this.view.person.set({ name: line.author, at }) },
      !mine && { label: 'Whisper', icon: 'pi pi-envelope', command: () => this.whispers.open(line.author) },
      LINE,
      (moderates || mine) && { label: 'Delete message', icon: 'pi pi-trash', command: () => this.remove(line) },
      ...(mine ? [] : this.moderation(line.author)),
      !mine && !moderates && { label: 'Report message', icon: 'pi pi-flag', command: () => this.view.dialog.set({ kind: 'report', name: `the message of ${line.author}` }) },
    ]);
  }

  /** What a moderator can do about a person; everybody else can only stop reading them. */
  moderation(name: string): MenuItem[] {
    const id = this.chat.channelId() ?? '';
    const quiet = this.chat.isSilenced(name);
    const blocked = this.chat.blocked().has(name);
    const badges = this.chat.voice(name).badges;
    const own = id === ME;
    const may = this.may(name);
    return tidy([
      may && !quiet && { label: 'Time out', icon: 'pi pi-clock', items: TIMEOUTS.map(([label, seconds]) => ({ label, command: () => this.silence(name, seconds, label) })) },
      may && !quiet && { label: 'Ban', icon: 'pi pi-ban', command: () => this.silence(name, Infinity) },
      may && quiet && { label: 'Let them write again', icon: 'pi pi-check', command: () => this.release(name) },
      own && { label: badges.includes('moderator') ? 'Take away moderator' : 'Make moderator', icon: 'pi pi-shield', command: () => this.chat.toggleBadge(name, 'moderator') },
      own && { label: badges.includes('vip') ? 'Take away guest of honour' : 'Make guest of honour', icon: 'pi pi-star', command: () => this.chat.toggleBadge(name, 'vip') },
      LINE,
      { label: blocked ? 'Unblock' : 'Block', icon: 'pi pi-eye-slash', command: () => (blocked ? this.chat.unblock(name) : this.view.undo(`You no longer see ${name}`, this.chat.block(name))) },
    ]);
  }

  /** Moderators keep the chat pleasant, but not each other quiet: only the channel itself does that. */
  may(name: string): boolean {
    const id = this.chat.channelId() ?? '';
    return name !== ME && this.channels.moderates(id) && (id === ME || !this.chat.voice(name).badges.includes('moderator'));
  }

  reply(line: Line): void {
    this.chat.replying.set(line);
    this.view.focus.update((count) => count + 1);
  }

  /** Puts somebody's name in the field. */
  mention(name: string): void {
    const before = this.chat.drafts()[this.chat.channelId() ?? ''] ?? '';
    this.chat.draft(before.endsWith('</p>') ? `${before.slice(0, -4)} @${name}&nbsp;</p>` : `<p>@${name}&nbsp;</p>`);
    this.view.person.set(null);
    this.view.focus.update((count) => count + 1);
  }

  pin(text: string): void {
    const before = this.chat.pinned();
    this.chat.pin(text);
    this.view.undo('Message pinned', () => this.chat.pin(before));
  }

  remove(line: Line): void {
    this.view.undo('Message deleted', this.chat.remove(line));
  }

  silence(name: string, seconds: number, label = ''): void {
    const id = this.chat.channelId() ?? '';
    const undo = this.chat.silence(name, seconds);
    const text = seconds === Infinity ? `${name} is banned from this chat` : `${name} cannot write for ${label}`;
    this.chat.tell(id, text);
    this.view.person.set(null);
    this.view.undo(text, () => {
      undo();
      this.chat.tell(id, `${name} may write again`);
    });
  }

  release(name: string): void {
    this.chat.release(name);
    this.chat.tell(this.chat.channelId() ?? '', `${name} may write again`);
    this.view.person.set(null);
  }
}
