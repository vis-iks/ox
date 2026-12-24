import { Injectable, inject, signal } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import type { ChannelTab, Place } from './model';
import { Timers } from './timers';

/** The window over the page. */
export type Dialog =
  | { readonly kind: 'subscribe' | 'gift' | 'clip' | 'poll' | 'predict' | 'raid'; readonly channelId: string }
  | { readonly kind: 'share'; readonly name: string; readonly path: string }
  | { readonly kind: 'report'; readonly name: string }
  | { readonly kind: 'info' | 'settings' | 'end' };
export interface Notice {
  readonly text: string;
  readonly action?: { readonly label: string; readonly run: () => void };
}
/** Where a menu or card opens: where the pointer was, or under the button. */
export type Anchor = MouseEvent | HTMLElement;

/** Where you are and what is open over it. */
@Injectable()
export class View {
  private readonly timers = inject(Timers);
  readonly place = signal<Place>({ page: 'home' });
  readonly dialog = signal<Dialog | null>(null);
  readonly notice = signal<Notice | null>(null);
  readonly menu = signal<{ readonly items: MenuItem[]; readonly at: Anchor } | null>(null);
  /** Whose card is open, and beside what. */
  readonly person = signal<{ readonly name: string; readonly at: HTMLElement } | null>(null);
  /** The conversation that is open in the corner; an empty name is the list. */
  readonly whisper = signal<string | null>(null);
  /** Goes up when the field of the chat should get focus. */
  readonly focus = signal(0);
  private before: readonly Place[] = [];
  private hide: (() => void) | undefined;

  go(place: Place): void {
    this.before = [...this.before, this.place()].slice(-30);
    this.leave(place);
  }

  /** Where you were before, or home. */
  back(): void {
    const last = this.before.at(-1) ?? { page: 'home' };
    this.before = this.before.slice(0, -1);
    this.leave(last);
  }

  channel(id: string, tab?: ChannelTab): void {
    this.go({ page: 'channel', id, tab });
  }

  /** Another tab of the same channel is not a step back. */
  tab(tab: ChannelTab): void {
    const place = this.place();
    if (place.page === 'channel') this.place.set({ page: 'channel', id: place.id, tab });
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

  private leave(place: Place): void {
    this.person.set(null);
    this.menu.set(null);
    this.place.set(place);
  }
}
