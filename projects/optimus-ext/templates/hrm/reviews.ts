import { Injectable, computed, inject, signal } from '@angular/core';
import { GOALS, REVIEWS } from './data-work';
import type { Answers, Goal, Review } from './model';
import { Office, keep } from './office';
import { Staff } from './staff';
import { addDays, dayFromNow, daysBetween, firstName, sum, today } from './words';

const NOTHING: Answers = { marks: {}, texts: {}, sent: false };
/** Who begins has this many days before the first review. */
const FIRST = 90;
export type Stage = 'self' | 'lead' | 'talk' | 'share' | 'done';

/** Twice a year: what somebody thinks of their own work, what their lead thinks, a talk, and goals. */
@Injectable()
export class Reviews {
  private readonly office = inject(Office);
  private readonly staff = inject(Staff);
  readonly all = signal<readonly Review[]>(REVIEWS);
  readonly goals = signal<readonly Goal[]>(GOALS);
  readonly round = { name: `Winter ${today().slice(5, 7) < '07' ? Number(today().slice(0, 4)) - 1 : today().slice(0, 4)}`, due: dayFromNow(24) };
  private readonly made = signal(0);

  /** Everybody who is here long enough and has somebody who leads them. */
  readonly due = computed(() => this.staff.here().filter(({ lead, started }) => lead && daysBetween(started, today()) > FIRST).map(({ id }) => this.of(id)));

  of(person: string): Review {
    return this.all().find((own) => own.person === person) ?? { person, lead: this.staff.person(person).lead ?? '', self: NOTHING, other: NOTHING, talk: null, shared: false };
  }
  /** Who may read what the lead wrote: the lead and the office at once, the person when it is shared. */
  maySee(review: Review): boolean {
    return review.person !== this.office.viewer() || review.shared;
  }
  /** What it waits for. */
  stage({ self, other, talk, shared }: Review): Stage {
    if (shared) return 'done';
    if (!self.sent) return 'self';
    if (!other.sent) return 'lead';
    return talk && talk <= today() ? 'share' : 'talk';
  }
  mark({ marks }: Answers): number | null {
    const all = Object.values(marks);
    return all.length ? Math.round((sum(all) / all.length) * 10) / 10 : null;
  }

  private patch(person: string, patch: Partial<Review>): void {
    const now = this.of(person);
    this.all.update((all) => [...all.filter((own) => own.person !== person), { ...now, ...patch }]);
  }
  /** Keeps what is written; the other reads it only once it is sent. */
  write(person: string, side: 'self' | 'other', patch: Partial<Answers>): void {
    this.patch(person, { [side]: { ...this.of(person)[side], ...patch } });
  }
  send(person: string, side: 'self' | 'other'): void {
    const undo = keep(this.all);
    this.write(person, side, { sent: true });
    const { name, lead } = this.staff.person(person);
    if (side === 'self') this.office.tell(lead, 'star', `${name} filled in the review`, 'Now it is your turn.', { page: 'reviews' });
    this.office.undoable(side === 'self' ? `Sent to ${firstName(this.staff.person(lead).name)}` : 'Kept. Plan the talk, then share it', undo);
  }
  plan(person: string, day: string): void {
    this.patch(person, { talk: day });
  }
  share(person: string): void {
    const undo = keep(this.all);
    this.patch(person, { shared: true, talk: this.of(person).talk ?? today() });
    this.office.tell(person, 'star', 'Your review is there', `${this.staff.me().name} shared it with you.`, { page: 'reviews' });
    this.office.undoable(`${firstName(this.staff.person(person).name)} can read it now`, undo);
  }
  /** Asks everybody who did not begin yet. */
  remind(people: readonly string[]): void {
    for (const person of people) this.office.tell(person, 'star', `${this.round.name}: your review waits`, 'It takes about a quarter of an hour.', { page: 'reviews' });
    this.office.say(people.length === 1 ? `${this.staff.person(people[0]).name} gets a reminder` : `${people.length} people get a reminder`);
  }

  goalsOf(person: string): readonly Goal[] {
    return this.goals().filter((own) => own.person === person).sort((a, b) => a.due.localeCompare(b.due));
  }
  addGoal(person: string, title: string, due = addDays(today(), 90)): void {
    this.goals.update((all) => [...all, { id: `g-${this.next()}`, person, title, due, far: 0 }]);
  }
  changeGoal(id: string, patch: Partial<Goal>): void {
    this.goals.update((all) => all.map((own) => (own.id === id ? { ...own, ...patch } : own)));
  }
  removeGoal(id: string): void {
    const undo = keep(this.goals);
    this.goals.update((all) => all.filter((own) => own.id !== id));
    this.office.undoable('The goal is gone', undo);
  }

  private next(): number {
    this.made.update((own) => own + 1);
    return this.made();
  }
}
