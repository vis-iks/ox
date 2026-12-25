import { Injectable, signal } from '@angular/core';
import type { SnackbarMessage } from 'optimus-ext/snackbar';
import type { PageId, Place } from './model';
import { type FeedbackSetup, SETUP } from './widget/model';

/** Where you are, how the button is set up, and what the page says. Your router goes here. */
@Injectable()
export class Desk {
  readonly place = signal<Place>({ page: 'bookings' });
  readonly setup = signal<FeedbackSetup>(SETUP);
  /** To see what the button does when a report does not arrive. */
  readonly failing = signal(false);
  readonly searching = signal(false);
  readonly message = signal<SnackbarMessage | null>(null);
  show(page: PageId, report: string | null = null): void {
    this.place.set({ page, report });
  }
  say(text: string, action?: SnackbarMessage['action']): void {
    this.message.set({ text, action });
  }
  undoable(text: string, run: () => void): void {
    this.say(text, { label: 'Undo', run });
  }
}
