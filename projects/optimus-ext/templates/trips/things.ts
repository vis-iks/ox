import { Injectable, computed, inject, signal } from '@angular/core';
import { THINGS } from './data';
import { Desk, keep } from './desk';
import type { Thing } from './model';
import { daysBetween } from './words';

/** What to pack and what to do before you go, by person. */
@Injectable()
export class Things {
  private readonly desk = inject(Desk);
  readonly all = signal<readonly Thing[]>(THINGS);
  readonly current = computed(() => this.all().filter((own) => own.trip === this.desk.place().trip));
  /** What this viewer still has to do soon, with a day on it. */
  readonly due = computed(() => this.current().filter((own) => own.list === 'do' && !own.done && own.due && (own.who === this.desk.viewer() || own.who === null) && daysBetween(this.desk.today(), own.due) < 15).sort((a, b) => a.due!.localeCompare(b.due!)));

  add(draft: Pick<Thing, 'trip' | 'list' | 'who' | 'group' | 'text'>): void {
    this.all.update((all) => [...all, { ...draft, id: this.desk.id('thing'), done: false }]);
  }
  update(id: string, patch: Partial<Thing>): void {
    this.all.update((all) => all.map((own) => (own.id === id ? { ...own, ...patch } : own)));
  }
  remove(id: string): void {
    const [own, undo] = [this.all().find((one) => one.id === id), keep(this.all)];
    this.all.update((all) => all.filter((one) => one.id !== id));
    if (own) this.desk.undoable(`${own.text} is gone`, undo);
  }
  /** Puts these in this order; everything else stays where it is. */
  order(ids: readonly string[]): void {
    this.all.update((all) => { const own = ids.map((id) => all.find((one) => one.id === id)!); let at = 0; return all.map((one) => (ids.includes(one.id) ? own[at++] : one)); });
  }
  /** What people take along, for a trip like this one; without what is on the list already. */
  suggest(trip: string, who: string | null, warm: boolean): readonly string[] {
    const has = new Set(this.all().filter((own) => own.trip === trip && own.list === 'pack' && own.who === who).map(({ text }) => text.toLowerCase()));
    const all = who === null ? ['First aid kit', 'Plug adapters', 'Power bank', 'Pack of cards'] : ['Passport', 'Phone charger', 'Toothbrush', 'Pyjamas', 'Underwear', 'Medicine', warm ? 'Sun cream' : 'Gloves', warm ? 'Swimsuit' : 'Scarf', 'Rain jacket', 'Reading glasses'];
    return all.filter((own) => ![...has].some((one) => one.startsWith(own.toLowerCase()))).slice(0, 6);
  }
}
