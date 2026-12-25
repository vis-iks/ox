import { DestroyRef, Injectable, type WritableSignal, computed, inject, signal } from '@angular/core';
import type { SnackbarMessage } from 'optimus-ext/snackbar';
import { NOTICES } from './data-around';
import type { Folder, Item, Kind, Notice, Page, Place, View } from './model';
import { newId } from './words';

/** The form for something to keep: a new one with what is known already, or one that is there. */
export interface Editing {
  readonly id?: string;
  readonly kind: Kind;
  readonly start?: Partial<Pick<Item, 'name' | 'vault' | 'folder' | 'facts' | 'sites'>>;
}

/** The way back to how these are now. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function keep(...all: readonly WritableSignal<any>[]): () => void {
  const were = all.map((own) => own());
  return () => all.forEach((own, at) => own.set(were[at]));
}

/** Where you are, which form is open and what the page says. Your router goes here. */
@Injectable()
export class Frame {
  readonly place = signal<Place>({ page: 'vault', view: 'all', item: 'postduif' });
  /** Where you were in the vault, to come back to. */
  private readonly vault = signal<Place>(this.place());

  readonly editing = signal<Editing | null>(null);
  /** The folder that gets a name; a new one has no `id` yet. */
  readonly naming = signal<Folder | null>(null);
  /** What is about to go to another vault or folder. */
  readonly moving = signal<readonly string[] | null>(null);
  /** The login that gets a new password. */
  readonly fixing = signal<string | null>(null);
  /** A text in letters so large that you can read them out. */
  readonly large = signal<{ readonly title: string; readonly text: string } | null>(null);
  readonly searching = signal(false);

  readonly notices = signal<readonly Notice[]>(NOTICES);
  readonly unread = computed(() => this.notices().filter(({ read }) => !read).length);
  readonly message = signal<SnackbarMessage | null>(null);

  /** What had the keyboard last, outside of dialogs and menus. */
  private readonly last = signal<HTMLElement | null>(null);

  constructor() {
    const remember = ({ target }: FocusEvent) => {
      if (target instanceof HTMLElement && !target.closest('.p-dialog, .p-popover, .p-menu, .p-contextmenu, [role=listbox]')) this.last.set(target);
    };
    document.addEventListener('focusin', remember);
    inject(DestroyRef).onDestroy(() => {
      document.removeEventListener('focusin', remember);
    });
  }
  /** Gives the keyboard back after a dialog, unless it went somewhere else already. */
  focusBack(): void {
    const now = document.activeElement;
    const last = this.last();
    if ((!now || now === document.body) && last?.isConnected) last.focus({ preventScroll: true });
  }

  go(place: Place): void {
    if (this.place().page === 'vault') this.vault.set(this.place());
    this.place.set(place);
  }
  show(page: Page, part?: string): void {
    this.go(page === 'vault' && this.place().page !== 'vault' ? this.vault() : { page, part });
  }
  see(view: View): void {
    this.go({ page: 'vault', view });
  }
  /** Opens something of the vault, in the list you are looking at or in the one you name. */
  open(item: string, view: View = this.place().page === 'vault' ? (this.place().view ?? 'all') : 'all'): void {
    this.go({ page: 'vault', view, item });
  }
  close(): void {
    this.place.update((place) => ({ ...place, item: undefined, circle: undefined, send: undefined }));
  }
  /** Takes away what is open in front of the page, when it locks. */
  clear(): void {
    this.editing.set(null);
    this.naming.set(null);
    this.moving.set(null);
    this.fixing.set(null);
    this.large.set(null);
    this.searching.set(false);
    this.message.set(null);
  }

  /** The line at the bottom: what just happened, and what you can do about it. */
  say(text: string, action?: SnackbarMessage['action']): void {
    this.message.set({ text, action });
  }
  undoable(text: string, run: () => void): void {
    this.say(text, { label: 'Undo', run });
  }
  read(ids?: readonly string[], read = true): void {
    this.notices.update((all) => all.map((own) => (!ids || ids.includes(own.id) ? { ...own, read } : own)));
  }
  tell(icon: string, title: string, body: string, place: Place): void {
    this.notices.update((all) => [{ id: newId('notice'), title, body, icon: `pi pi-${icon}`, place, at: new Date().toISOString(), read: false }, ...all]);
  }
}
