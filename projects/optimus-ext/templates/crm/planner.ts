import { Injectable, computed, inject } from '@angular/core';
import { Book, idOf, kindOf } from './book';
import { Desk } from './desk';
import { Log } from './log';
import type { Activity } from './model';
import { addDays, dayWord, daysBetween, today } from './words';

export interface TodoGroup {
  readonly id: 'late' | 'today' | 'tomorrow' | 'week' | 'later';
  readonly name: string;
  readonly items: readonly Activity[];
}

/** Goes through what has to be done: finishing it, moving it, and seeing to it that a deal always has a next step. */
@Injectable()
export class Planner {
  private readonly log = inject(Log);
  private readonly book = inject(Book);
  private readonly desk = inject(Desk);
  /** Open deals for which nobody planned anything. */
  readonly unplanned = computed(() => this.book.openDeals().filter(({ id }) => !this.log.next(`deal/${id}`)));

  groups(owner: string | null): readonly TodoGroup[] {
    const own = this.log.planned().filter((activity) => !owner || activity.owner === owner);
    const left = ({ due }: Activity) => daysBetween(today(), due!);
    const group = (id: TodoGroup['id'], name: string, fits: (days: number) => boolean): TodoGroup => ({ id, name, items: own.filter((activity) => fits(left(activity))) });
    return [group('late', 'Late', (days) => days < 0), group('today', 'Today', (days) => days === 0), group('tomorrow', 'Tomorrow', (days) => days === 1), group('week', 'In the next week', (days) => days > 1 && days < 8), group('later', 'Later', (days) => days > 7)].filter(({ items }) => items.length);
  }

  finish(activity: Activity): void {
    this.log.change(activity.id, { done: new Date().toISOString() });
    const [first] = activity.about;
    const deal = first && kindOf(first) === 'deal' ? this.book.deal(idOf(first)) : undefined;
    const ask = !!deal && !this.desk.stage(deal.stage).end && !this.log.next(first);
    if (ask) this.desk.next.set(first);
    this.desk.undoable(`“${activity.title}” is done`, () => {
      this.log.change(activity.id, { done: null });
      if (ask) this.desk.next.set(null);
    });
  }
  /** So many days after today; the time of a meeting stays. */
  move(activity: Activity, days: number): void {
    const due = addDays(today(), days) + activity.due!.slice(10);
    this.log.change(activity.id, { due });
    this.desk.undoable(`“${activity.title}” is for ${dayWord(due).replace(/^T/, 't')}`, () => this.log.change(activity.id, { due: activity.due }));
  }
  drop(activity: Activity): void {
    this.desk.undoable(`“${activity.title || 'The note'}” is deleted`, this.log.remove([activity.id]));
  }
}
