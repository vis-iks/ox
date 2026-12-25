import { Injectable, inject, signal } from '@angular/core';
import { TASKS } from './data-work';
import type { Person, Step, Task } from './model';
import { Office, keep } from './office';
import { addDays, today } from './words';

/** What has to be done for somebody who comes, stays or goes. */
@Injectable()
export class Tasks {
  private readonly office = inject(Office);
  readonly all = signal<readonly Task[]>(TASKS);
  private readonly made = signal(0);

  about(person: string): readonly Task[] {
    return this.all().filter((own) => own.person === person).sort((a, b) => a.due.localeCompare(b.due));
  }
  /** What somebody still has to do. */
  of(owner: string): readonly Task[] {
    return this.all().filter((own) => own.owner === owner && !own.done).sort((a, b) => a.due.localeCompare(b.due));
  }
  tick(id: string, done: boolean): void {
    const undo = keep(this.all);
    this.all.update((all) => all.map((own) => (own.id === id ? { ...own, done: done ? new Date().toISOString() : null } : own)));
    if (done) this.office.undoable(`“${this.all().find((own) => own.id === id)!.title}” is done`, undo);
  }
  add(person: string, title: string, owner = this.office.viewer(), due = addDays(today(), 7)): void {
    this.all.update((all) => [...all, { id: `t-${this.next()}`, person, owner, title, due, done: null }]);
  }
  change(id: string, patch: Partial<Task>): void {
    this.all.update((all) => all.map((own) => (own.id === id ? { ...own, ...patch } : own)));
  }
  remove(id: string): void {
    const undo = keep(this.all);
    const { title } = this.all().find((own) => own.id === id)!;
    this.all.update((all) => all.filter((own) => own.id !== id));
    this.office.undoable(`“${title}” deleted`, undo);
  }
  /** Gives everybody their part for a first or a last day. */
  plan(person: Person, steps: readonly Step[], day: string, office: string): void {
    const who = { office, lead: person.lead ?? office, self: person.id };
    this.all.update((all) => [...all, ...steps.map((step) => ({ id: `t-${this.next()}`, person: person.id, owner: who[step.who], title: step.title, due: addDays(day, step.day), done: null }))]);
  }
  private next(): number {
    this.made.update((own) => own + 1);
    return this.made();
  }
}
