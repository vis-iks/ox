import { Injectable, type WritableSignal, computed, signal } from '@angular/core';
import type { SnackbarMessage } from 'optimus-ext/snackbar';
import { NOTICES, TEAM } from './data';
import type { Member, Notice, Page, Place } from './model';
import { newId } from './words';

/** The way back to how these are now. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function keep(...all: readonly WritableSignal<any>[]): () => void {
  const were = all.map((own) => own());
  return () => all.forEach((own, at) => own.set(were[at]));
}

/** Where you are, who you are, and what the page says. Your router and sign-in go here. */
@Injectable()
export class Desk {
  readonly viewer = signal<string>(TEAM[0].id);
  readonly me = computed(() => this.member(this.viewer()));
  /** Whether this person may change dashboards and alerts. */
  readonly edits = computed(() => this.me().access !== 'viewer');
  /** Whether this person may change where the numbers come from. */
  readonly manages = computed(() => this.me().access === 'admin');

  readonly place = signal<Place>({ page: 'boards', board: 'shop' });
  /** Where somebody wants to go while something is not saved. */
  readonly leaving = signal<Place | null>(null);
  /** Says whether going there would lose something. The open dashboard fills it in. */
  holds: (to: Place) => boolean = () => false;
  readonly searching = signal(false);
  /** The folder that gets a new dashboard; `''` is wherever you are. */
  readonly adding = signal<string | null>(null);
  /** The dashboards after each other on the whole screen: which playlist, and how far it is. */
  readonly playing = signal<{ readonly playlist: string | null; readonly at: number; readonly paused: boolean } | null>(null);

  readonly notices = signal<readonly Notice[]>(NOTICES);
  readonly unread = computed(() => this.notices().filter(({ read }) => !read).length);
  readonly message = signal<SnackbarMessage | null>(null);

  member(id: string): Member {
    return TEAM.find((own) => own.id === id) ?? { id, name: 'Somebody who left', role: '', access: 'viewer' };
  }
  /** Whether you may see a page at all. */
  sees(page: Page): boolean {
    return page === 'sources' ? this.manages() : page !== 'explore' || this.edits();
  }
  /** Goes somewhere, or asks first when something is not saved. */
  go(to: Place): void {
    if (!this.sees(to.page)) return;
    if (this.holds(to)) this.leaving.set(to);
    else this.place.set(to);
  }
  show(page: Page): void {
    this.go({ page });
  }
  open(board: string): void {
    this.go({ page: 'boards', board });
  }
  /** Looks through somebody else's eyes. What they may not do closes. */
  become(viewer: string): void {
    this.viewer.set(viewer);
    this.message.set(null);
    const { page, board } = this.place();
    this.place.set(page === 'boards' ? { page, board } : { page: this.sees(page) ? page : 'boards' });
  }

  /** The line at the bottom: what just happened, and what you can do about it. */
  say(text: string, action?: SnackbarMessage['action']): void {
    this.message.set({ text, action });
  }
  undoable(text: string, run: () => void): void {
    this.say(text, { label: 'Undo', run });
  }
  /** Puts text on the clipboard, and says so. */
  copy(text: string, done: string): void {
    navigator.clipboard?.writeText(text).then(() => this.say(done), () => this.say('This browser does not let the page copy'));
  }
  read(ids?: readonly string[], read = true): void {
    this.notices.update((all) => all.map((own) => (!ids || ids.includes(own.id) ? { ...own, read } : own)));
  }
  tell(notice: Omit<Notice, 'id' | 'at' | 'read'>): void {
    this.notices.update((all) => [{ ...notice, id: newId('notice'), at: new Date().toISOString(), read: false }, ...all]);
  }
}
