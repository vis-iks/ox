import { Injectable, inject } from '@angular/core';
import { Desk, type Where } from './desk';
import { Filing } from './filing';
import { Finder } from './finder';
import { Links } from './links';

export type Goal = { readonly target: string; readonly heading: string } | { readonly tag: string };
/** What the keys say about where to open: Ctrl or Command a new tab, with Alt beside this one. */
export function whereOf(event?: { readonly ctrlKey?: boolean; readonly metaKey?: boolean; readonly altKey?: boolean; readonly button?: number }): Where {
  if (!event || !(event.ctrlKey || event.metaKey || event.button === 1)) return 'here';
  return event.altKey ? 'beside' : 'tab';
}

/** Goes where a link points. */
@Injectable()
export class Walk {
  private readonly desk = inject(Desk);
  private readonly links = inject(Links);
  private readonly filing = inject(Filing);
  private readonly finder = inject(Finder);

  to(goal: Goal, event?: MouseEvent | KeyboardEvent, from = ''): void {
    if ('tag' in goal) return this.finder.ask(`tag:#${goal.tag}`);
    const where = whereOf(event);
    const id = goal.target ? this.links.find(goal.target) : from || this.desk.shown()?.id;
    if (id) return this.desk.openFile(id, where, { heading: goal.heading || undefined });
    // Nobody wrote it yet: now it is there, and empty.
    const file = this.filing.addNamed(goal.target);
    this.desk.openFile(file.id, where);
    this.desk.undoable(`“${file.name}” is a new note`, () => this.filing.forget(file.id));
  }
}
