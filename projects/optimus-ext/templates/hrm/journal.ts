import { Injectable, inject, signal } from '@angular/core';
import { DEALS, TALKS } from './data-more';
import type { Deal, Talk } from './model';
import { Office, keep } from './office';
import { Staff } from './staff';
import { addDays, dayWord, firstName, today, weekday } from './words';

/** The talks of two people: what to talk about, what was said, and what they agreed on until it is done. */
@Injectable()
export class Journal {
  private readonly office = inject(Office);
  private readonly staff = inject(Staff);
  readonly talks = signal<readonly Talk[]>(TALKS);
  readonly deals = signal<readonly Deal[]>(DEALS);
  private readonly made = signal(0);

  /** Only the two of them, whatever else somebody may see. */
  mayRead(person: string): boolean {
    const viewer = this.office.viewer();
    return viewer === person || viewer === this.staff.person(person).lead;
  }
  /** Newest first. A lead who came later does not read what was said before. */
  of(person: string): readonly Talk[] {
    const viewer = this.office.viewer();
    return this.talks().filter((own) => own.person === person && (viewer === person || viewer === own.lead)).sort((a, b) => b.at.localeCompare(a.at));
  }
  next(person: string): Talk | undefined {
    return this.of(person).filter(({ held }) => !held).at(-1);
  }
  /** What is agreed and not done, from all talks. */
  open(person: string): readonly Deal[] {
    return this.deals().filter((own) => own.person === person && !own.done).sort((a, b) => a.due.localeCompare(b.due));
  }
  dealsOf(talk: string): readonly Deal[] {
    return this.deals().filter((own) => own.talk === talk);
  }
  /** What somebody still has to do from all their talks. */
  owed(owner: string): readonly Deal[] {
    return this.deals().filter((own) => own.owner === owner && !own.done).sort((a, b) => a.due.localeCompare(b.due));
  }

  plan(person: string, at: string): void {
    const undo = keep(this.talks);
    const { lead, name } = this.staff.person(person);
    if (!lead) return;
    this.talks.update((all) => [...all, { id: `w-${this.count()}`, person, lead, at, held: false, mood: null, points: [], notes: '', secret: {} }]);
    const other = this.office.viewer() === person ? lead : person;
    this.office.tell(other, 'comments', `A talk with ${this.staff.me().name}`, dayWord(at), { page: 'people', person, tab: 'journal' });
    this.office.undoable(`Talk with ${firstName(other === person ? name : this.staff.person(lead).name)}: ${dayWord(at)}`, undo);
  }
  change(id: string, patch: Partial<Talk>): void {
    this.talks.update((all) => all.map((own) => (own.id === id ? { ...own, ...patch } : own)));
  }
  /** Writes down what only this viewer can read. */
  whisper(id: string, html: string): void {
    this.talks.update((all) => all.map((own) => (own.id === id ? { ...own, secret: { ...own.secret, [this.office.viewer()]: html } } : own)));
  }
  point(id: string, text: string): void {
    const by = this.office.viewer();
    this.talks.update((all) => all.map((own) => (own.id === id ? { ...own, points: [...own.points, { id: `o-${this.count()}`, by, text, done: false }] } : own)));
  }
  tick(id: string, point: string, done: boolean): void {
    this.talks.update((all) => all.map((own) => (own.id === id ? { ...own, points: own.points.map((item) => (item.id === point ? { ...item, done } : item)) } : own)));
  }
  drop(id: string, point: string): void {
    this.talks.update((all) => all.map((own) => (own.id === id ? { ...own, points: own.points.filter((item) => item.id !== point) } : own)));
  }
  /** The talk is over. What was not talked about goes to the next one, four weeks later. */
  finish(id: string): void {
    const undo = keep(this.talks);
    const talk = this.talks().find((own) => own.id === id)!;
    const left = talk.points.filter(({ done }) => !done);
    this.change(id, { held: true, points: talk.points.filter(({ done }) => done), at: talk.at.slice(0, 10) > today() ? `${today()}T${talk.at.slice(11)}` : talk.at });
    let next = this.next(talk.person);
    if (!next) {
      let day = addDays(today(), 28);
      while (weekday(day) > 5) day = addDays(day, 1);
      next = { ...talk, id: `w-${this.count()}`, at: `${day}T${talk.at.slice(11)}`, held: false, mood: null, points: left, notes: '', secret: {} };
      this.talks.update((all) => [...all, next!]);
    } else this.change(next.id, { points: [...left, ...next.points] });
    this.office.undoable(`Kept. The next talk is ${dayWord(next.at)}${left.length ? ', with what is left' : ''}`, undo);
  }
  remove(id: string): void {
    const undo = keep(this.talks);
    this.talks.update((all) => all.filter((own) => own.id !== id));
    this.office.undoable('The talk is off', undo);
  }

  agree(talk: string, person: string, text: string, owner: string, due: string): void {
    this.deals.update((all) => [...all, { id: `z-${this.count()}`, talk, person, text, owner, due, done: null }]);
  }
  settle(id: string, done: boolean): void {
    this.deals.update((all) => all.map((own) => (own.id === id ? { ...own, done: done ? new Date().toISOString() : null } : own)));
  }
  changeDeal(id: string, patch: Partial<Deal>): void {
    this.deals.update((all) => all.map((own) => (own.id === id ? { ...own, ...patch } : own)));
  }
  removeDeal(id: string): void {
    this.deals.update((all) => all.filter((own) => own.id !== id));
  }

  private count(): number {
    this.made.update((own) => own + 1);
    return this.made();
  }
}
