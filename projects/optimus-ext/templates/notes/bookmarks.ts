import { Injectable, computed, inject, signal } from '@angular/core';
import { BOOKMARKS } from './data';
import { Desk, type Where } from './desk';
import { Finder } from './finder';
import { keep } from './keep';
import type { Bookmark, NewBookmark } from './model';
import { newId } from './panes';
import { iconOf, titleOf } from './paths';
import { Vault } from './vault';

/** A bookmark as it shows: its name, its picture and what is behind it. */
export interface ShownBookmark {
  readonly mark: Bookmark;
  readonly title: string;
  readonly detail: string;
  readonly icon: string;
}

/** What somebody wants to find back at once: notes, headings, searches and the graph. */
@Injectable()
export class Bookmarks {
  private readonly vault = inject(Vault);
  private readonly desk = inject(Desk);
  private readonly finder = inject(Finder);
  readonly all = signal<readonly Bookmark[]>(BOOKMARKS);
  /** A bookmark to a file that is gone does not show; when the file comes back, so does the bookmark. */
  readonly shown = computed<readonly ShownBookmark[]>(() =>
    this.all().flatMap((mark): readonly ShownBookmark[] => {
      if (mark.kind === 'graph') return [{ mark, title: mark.title ?? 'The graph', detail: '', icon: 'pi pi-share-alt' }];
      if (mark.kind === 'search') return [{ mark, title: mark.title ?? mark.query, detail: mark.title ? mark.query : '', icon: 'pi pi-search' }];
      const file = this.vault.file(mark.file);
      if (!file) return [];
      const name = [titleOf(file), mark.heading].filter(Boolean).join(' › ');
      return [{ mark, title: mark.title ?? name, detail: mark.title ? name : file.folder, icon: mark.heading ? 'pi pi-hashtag' : iconOf(file) }];
    }),
  );

  of(file: string, heading?: string): Bookmark | undefined {
    return this.all().find((own) => own.kind === 'file' && own.file === file && own.heading === heading);
  }
  toggle(mark: NewBookmark): void {
    const same = this.all().find((own) => own.kind === mark.kind && (own.kind === 'graph' || (own.kind === 'search' ? own.query === (mark as typeof own).query : own.file === (mark as typeof own).file && own.heading === (mark as typeof own).heading)));
    if (same) return this.remove(same.id);
    this.all.update((all) => [...all, { ...mark, id: newId('mark') } as Bookmark]);
    this.desk.say('Bookmarked', { label: 'Show', run: () => this.desk.panel('left', 'bookmarks', true) });
  }
  remove(id: string): void {
    const undo = keep(this.all);
    this.all.update((all) => all.filter((own) => own.id !== id));
    this.desk.undoable('The bookmark is removed', undo);
  }
  rename(id: string, title: string): void {
    this.all.update((all) => all.map((own) => (own.id === id ? { ...own, title: title.trim() || undefined } : own)));
  }
  open(mark: Bookmark, where: Where = 'here'): void {
    if (mark.kind === 'graph') this.desk.open({ kind: 'graph' }, where);
    else if (mark.kind === 'search') this.finder.ask(mark.query);
    else this.desk.openFile(mark.file, where, { heading: mark.heading });
  }
}
