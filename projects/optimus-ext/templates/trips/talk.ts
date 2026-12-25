import { Injectable, inject, signal } from '@angular/core';
import { REMARKS } from './data';
import { Desk, keep } from './desk';
import type { Remark, Stop } from './model';
import { Plan } from './plan';
import { Trips } from './trips';
import { firstName } from './words';

/** What people say about the places in the plan. */
@Injectable()
export class Talk {
  private readonly desk = inject(Desk);
  private readonly plan = inject(Plan);
  private readonly trips = inject(Trips);
  readonly all = signal<readonly Remark[]>(REMARKS);

  of(stop: string): readonly Remark[] {
    return this.all().filter((own) => own.stop === stop);
  }
  /** Everybody in the trip may write, who may only look as well. */
  say(stop: Stop, text: string): void {
    const words = text.trim();
    const trip = this.trips.get(stop.trip);
    if (!words || !trip) return;
    this.all.update((all) => [...all, { id: this.desk.id('remark'), stop: stop.id, by: this.desk.viewer(), at: this.desk.now().toISOString(), text: words }]);
    this.desk.tell(trip.members.map(({ person }) => person), 'comment', `${firstName(this.desk.me().name)} wrote about ${this.plan.titleOf(stop)}`, words, { page: 'trip', trip: trip.id, tab: 'plan' });
  }
  remove(remark: Remark): void {
    const undo = keep(this.all);
    this.all.update((all) => all.filter(({ id }) => id !== remark.id));
    this.desk.undoable('What you wrote is gone', undo);
  }
}
