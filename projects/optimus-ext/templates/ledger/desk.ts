import { Injectable, type WritableSignal, signal } from '@angular/core';
import type { SnackbarMessage } from 'optimus-ext/snackbar';
import type { InvoiceStatus, Page, Place } from './model';

/** The way back to how these are now. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function keep(...all: readonly WritableSignal<any>[]): () => void {
  const were = all.map((own) => own());
  return () => all.forEach((own, at) => own.set(were[at]));
}

/** Which invoices the list shows. */
export type Shown = 'all' | 'draft' | 'open' | 'late' | 'paid';
export const SHOWN: Readonly<Record<Shown, readonly InvoiceStatus[]>> = { all: [], draft: ['draft'], open: ['open', 'partly', 'late'], late: ['late'], paid: ['paid', 'credited', 'credit'] };

/** Everything around the books: where you are, which question is open, and what the page tells you. Your router goes here. */
@Injectable()
export class Desk {
  readonly place = signal<Place>({ page: 'invoices' });
  readonly searching = signal(false);
  readonly message = signal<SnackbarMessage | null>(null);
  /** The invoice that is about to be sent, and the one that is being paid. */
  readonly sending = signal<string | null>(null);
  readonly paying = signal<string | null>(null);
  /** The invoice that needs a customer who is not there yet. */
  readonly meeting = signal<string | null>(null);
  readonly booking = signal(false);
  readonly shown = signal<Shown>('all');
  readonly query = signal('');

  show(page: Page, id?: string): void {
    this.place.set(id ? { page, id } : { page });
  }
  /** The line at the bottom: what just happened, and what you can do about it. */
  say(text: string, action?: SnackbarMessage['action']): void {
    this.message.set({ text, action });
  }
  undoable(text: string, run: () => void): void {
    this.say(text, { label: 'Undo', run });
  }
}
