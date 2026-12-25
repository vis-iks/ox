import { Injectable, computed, signal } from '@angular/core';
import type { SnackbarMessage } from 'optimus-ext/snackbar';
import { LABELS, NOTICES, PEOPLE, STATUSES } from './data';
import type { Label, Notice, Page, Person, Place, Status } from './model';


/** The project around the issues: who works on it, its columns and labels, where you are in it, and what the page tells you. Your router goes here. */
@Injectable()
export class Project {
  readonly people = PEOPLE;
  readonly name = signal('Ferry app');
  readonly id = 'FER';
  /** The columns of the board, in order. */
  readonly statuses = signal<readonly Status[]>(STATUSES);
  readonly labels = signal<readonly Label[]>(LABELS);
  readonly notices = signal<readonly Notice[]>(NOTICES);
  readonly unread = computed(() => this.notices().filter((notice) => !notice.read).length);

  readonly place = signal<Place>({ page: 'board' });
  /** The dialog for a new issue: what it starts with, or `null` when it is closed. */
  readonly creating = signal<{ readonly sprint?: string | null; readonly epic?: string | null; readonly assignee?: string | null; readonly status?: string } | null>(null);
  readonly searching = signal(false);
  /** What was typed and not sent yet, by where it was typed. */
  readonly drafts = new Map<string, string>();
  readonly message = signal<SnackbarMessage | null>(null);

  show(page: Page): void {
    this.place.set({ page });
  }
  /** Opens an issue beside the page, or as a page of its own. */
  open(key: string, whole = this.place().whole): void {
    this.place.update(({ page }) => ({ page, issue: key, whole }));
  }
  close(): void {
    this.place.update(({ page }) => ({ page }));
  }

  person(id: string | null): Person {
    return this.people.find((person) => person.id === id) ?? { id: '', name: 'Nobody', role: '' };
  }
  status(id: string): Status {
    return this.statuses().find((status) => status.id === id) ?? this.statuses()[0];
  }
  label(id: string): Label | undefined {
    return this.labels().find((label) => label.id === id);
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
