import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { EMPTY_QUERY, type Query } from 'optimus-ext/query';
import { Messages, type Found, gist } from './messages';
import { type Dialog, type Panel, namesMe } from './model';
import { Places } from './places';
import { Prefs } from './prefs';
import { Timers } from './timers';

/** A line at the bottom, with one thing to do about it. */
export interface Notice {
  readonly text: string;
  readonly action?: { readonly label: string; readonly run: () => void };
}
/** Where a menu or card opens: where the pointer was, or under the button. */
export type Anchor = MouseEvent | HTMLElement;

const wide = (): boolean => typeof matchMedia !== 'function' || matchMedia('(min-width: 72rem)').matches;

/** What is open on the screen: the panel, the dialog, a menu, and which message to show. */
@Injectable()
export class View {
  private readonly places = inject(Places);
  private readonly messages = inject(Messages);
  private readonly timers = inject(Timers);
  private readonly prefs = inject(Prefs);

  /** Which part a narrow window shows. */
  readonly pane = signal<'side' | 'main'>('side');
  readonly panel = signal<Panel | null>(wide() ? { kind: 'members' } : null);
  readonly dialog = signal<Dialog | null>(null);
  readonly switcher = signal(false);
  readonly query = signal<Query>(EMPTY_QUERY);
  readonly notice = signal<Notice | null>(null);
  /** The message to bring into view. */
  readonly spot = signal<{ readonly id: string; readonly at: number } | null>(null);
  readonly answerSpot = signal<{ readonly id: string; readonly at: number } | null>(null);
  readonly menu = signal<{ readonly items: MenuItem[]; readonly at: Anchor } | null>(null);
  readonly profile = signal<{ readonly id: string; readonly at: HTMLElement } | null>(null);
  /** Goes up when the field under the messages should get focus. */
  readonly focus = signal(0);
  readonly threadId = computed(() => {
    const panel = this.panel();
    return panel?.kind === 'thread' ? panel.id : null;
  });
  private members = wide();
  private jumps = 0;
  private hide: (() => void) | undefined;

  constructor() {
    // Somebody named you, or wrote to you, in a channel that is not open.
    effect(() => {
      const heard = this.messages.heard();
      if (heard) untracked(() => this.notify(heard));
    });
  }

  go(roomId: string): void {
    this.messages.open(roomId);
    this.pane.set('main');
    this.spot.set(null);
    if (this.panel()?.kind !== 'search') this.close();
    this.focus.update((count) => count + 1);
  }

  /** Opens a space where you left it. */
  enter(spaceId: string): void {
    this.messages.markRead(this.places.roomId());
    this.places.spaceId.set(spaceId);
    this.messages.open(this.places.roomId());
    this.close();
  }

  /** Brings a message into view, in its channel and its thread. */
  jump({ roomId, message, rootId }: Found): void {
    if (roomId !== this.places.roomId()) this.messages.open(roomId);
    this.pane.set('main');
    this.spot.set({ id: rootId ?? message.id, at: ++this.jumps });
    if (rootId) {
      this.panel.set({ kind: 'thread', id: rootId });
      this.answerSpot.set({ id: message.id, at: ++this.jumps });
    } else if (!wide()) this.panel.set(null);
  }

  show(panel: Panel): void {
    this.answerSpot.set(null);
    this.panel.set(panel);
  }

  toggle(kind: 'members' | 'pins' | 'threads' | 'search' | 'inbox'): void {
    const open = this.panel()?.kind === kind;
    if (kind === 'members') this.members = !open;
    this.panel.set(open ? (kind === 'members' || !this.members ? null : { kind: 'members' }) : { kind });
  }

  /** Closes the panel; the members come back when they were there. */
  close(): void {
    this.panel.set(this.members ? { kind: 'members' } : null);
  }

  say(text: string, action?: Notice['action']): void {
    this.hide?.();
    this.notice.set({ text, action });
    this.hide = this.timers.after(action ? 7000 : 3500, () => this.notice.set(null));
  }

  undo(text: string, run: () => void): void {
    this.say(text, { label: 'Undo', run });
  }

  copy(text: string, said: string): void {
    // A page without the right to the clipboard says so.
    const copied = navigator.clipboard?.writeText(text) ?? Promise.reject(new Error('No clipboard'));
    copied.then(
      () => this.say(said),
      () => this.say('Your browser does not let this page copy'),
    );
  }

  private notify(found: Found): void {
    const { roomId, message } = found;
    const room = this.places.roomOf(roomId);
    const wanted = this.prefs.notify();
    if (roomId === this.places.roomId() || room?.muted || this.places.me().presence === 'busy' || wanted === 'nothing') return;
    if (wanted === 'mentions' && room?.kind !== 'person' && !namesMe(message)) return;
    const { name } = this.places.person(message.authorId);
    this.say(`${name}${room?.kind === 'person' ? '' : ` in ${this.places.nameOf(roomId)}`}: ${gist(message)}`, { label: 'Open', run: () => this.jump(found) });
  }
}
