import { Injectable, computed, signal } from '@angular/core';
import type { SnackbarMessage } from 'optimus-ext/snackbar';
import { NOTICES, REASONS, STAGES, TEAM, TEMPLATES } from './data';
import type { DealView, Notice, Page, Place, RecordKind, Ref, Seller, Stage, Template } from './model';
import { RECORDS } from './names';

/** The form for a new record, with what is known already. */
export interface Creating {
  readonly kind: RecordKind;
  readonly company?: string | null;
  readonly person?: string | null;
  readonly stage?: string;
  readonly name?: string;
}

/** Everything around the records: who sells, the steps of a deal, where you are, and what the page tells you. Your router goes here. */
@Injectable()
export class Desk {
  readonly team = TEAM;
  readonly stages = signal<readonly Stage[]>(STAGES);
  readonly reasons = signal<readonly string[]>(REASONS);
  readonly templates = signal<readonly Template[]>(TEMPLATES);
  readonly notices = signal<readonly Notice[]>(NOTICES);
  readonly unread = computed(() => this.notices().filter(({ read }) => !read).length);
  /** The steps before won or lost. */
  readonly openStages = computed(() => this.stages().filter(({ end }) => !end));

  readonly place = signal<Place>({ page: 'deals' });
  readonly dealView = signal<DealView>('board');
  readonly creating = signal<Creating | null>(null);
  /** The deal that is about to be won or lost. */
  readonly closing = signal<{ readonly deal: string; readonly end: 'won' | 'lost' } | null>(null);
  /** The deal that has nothing planned any more. */
  readonly next = signal<Ref | null>(null);
  readonly importing = signal(false);
  readonly searching = signal(false);
  /** What was typed and not sent yet, by where it was typed. */
  readonly drafts = new Map<string, string>();
  readonly message = signal<SnackbarMessage | null>(null);

  show(page: Page): void {
    this.place.set({ page });
  }
  /** Opens a record; it belongs to the page of its own kind, except from the to-do list. */
  open(record: Ref): void {
    this.place.update(({ page }) => ({ page: page === 'todo' ? page : RECORDS[record.split('/')[0] as RecordKind].page, record }));
  }
  close(): void {
    this.place.update(({ page }) => ({ page }));
  }

  seller(id: string | null): Seller {
    return this.team.find((own) => own.id === id) ?? { id: '', name: 'Nobody', role: '', target: 0 };
  }
  stage(id: string): Stage {
    return this.stages().find((own) => own.id === id) ?? this.stages()[0];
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
}
