import { Injectable, computed, inject, signal } from '@angular/core';
import { LEAVES } from './data-work';
import { cost, workdays } from './days';
import type { Leave, LeaveKind, LeaveKindId, Person } from './model';
import { AWAY } from './names';
import { type Asking, Office, keep } from './office';
import { Staff } from './staff';
import { addDays, count, daysBetween, firstName, span, sum, today, weekday } from './words';

/** What somebody has of one kind in a year, in days. */
export interface Balance {
  readonly kind: LeaveKind;
  readonly given: number;
  /** Kept from the year before. */
  readonly kept: number;
  readonly taken: number;
  readonly planned: number;
  readonly asked: number;
  readonly left: number;
}
/** A day on which too few of a team would be there. */
export interface Tight {
  readonly day: string;
  readonly there: number;
  readonly of: number;
}
const half = (days: number): number => Math.round(days * 2) / 2;

/** Who is away and why, what everybody has left, and who says yes. */
@Injectable()
export class Leaves {
  private readonly office = inject(Office);
  private readonly staff = inject(Staff);
  readonly all = signal<readonly Leave[]>(LEAVES);
  /** What counts: refused leave does not. */
  readonly standing = computed(() => this.all().filter(({ state }) => state !== 'no'));
  private readonly made = signal(0);

  get(id: string | null | undefined): Leave | undefined {
    return this.all().find((own) => own.id === id);
  }
  of(person: string): readonly Leave[] {
    return this.all().filter((own) => own.person === person).sort((a, b) => b.from.localeCompare(a.from));
  }
  days(leave: Pick<Leave, 'person' | 'from' | 'to' | 'half'>): number {
    return cost(leave.from, leave.to, leave.half, this.staff.person(leave.person).days, this.office.free());
  }
  /** What the viewer may know: the kind, or only that somebody is away. */
  kindFor(leave: Pick<Leave, 'person' | 'kind'>): LeaveKind {
    return this.staff.may('work', leave.person) ? this.office.kind(leave.kind) : AWAY;
  }

  balance(person: Person, id: LeaveKindId, year = Number(today().slice(0, 4))): Balance {
    const kind = this.office.kind(id);
    const [first, last] = [`${year}-01-01`, `${year}-12-31`];
    // Who begins or leaves during the year gets a part of it, and so does who works less.
    const [from, to] = [person.started > first ? person.started : first, person.left && person.left < last ? person.left : last];
    const share = from > to ? 0 : (daysBetween(from, to) + 1) / 365;
    const days = (kind.days ?? 0) * (person.days.length / 5) * Math.min(1, share);
    const inYear = this.standing().filter((own) => own.person === person.id && own.kind === id && own.from <= last && own.to >= first)
      .map((own) => ({ ...own, from: own.from < first ? first : own.from, to: own.to > last ? last : own.to }));
    const total = (own: readonly Leave[]): number => sum(own.map((leave) => this.days(leave)));
    const [asked, sure] = [inYear.filter(({ state }) => state === 'asked'), inYear.filter(({ state }) => state === 'yes')];
    const taken = total(sure.filter((own) => own.from <= today()));
    const planned = total(sure.filter((own) => own.from > today()));
    const kept = id === 'holiday' && person.started < first ? (person.id.length % 4) + 1 : 0;
    const given = half(days);
    return { kind, given, kept, taken, planned, asked: total(asked), left: given + kept - taken - planned - total(asked) };
  }

  /** Who is away on a day; without `asked` only those who are sure. */
  away(day: string, asked = false): readonly Leave[] {
    return this.standing().filter((own) => own.from <= day && own.to >= day && (asked || own.state === 'yes'));
  }
  /** The leave somebody has today. */
  now(person: string): Leave | undefined {
    return this.away(today()).find((own) => own.person === person);
  }
  /** The days on which too few of somebody's team are there when they are away as well. */
  tight({ person, from, to }: Pick<Leave, 'person' | 'from' | 'to'>, except?: string): readonly Tight[] {
    const own = this.staff.person(person);
    const team = this.office.team(own.team);
    return workdays(from, to, own.days, this.office.free()).flatMap((day) => {
      const due = this.staff.at(day).filter((mate) => mate.team === own.team && mate.days.includes(weekday(day)));
      const away = new Set([person, ...this.away(day).filter(({ id }) => id !== except).map((leave) => leave.person)]);
      const there = due.filter(({ id }) => !away.has(id)).length;
      return there < team.least ? [{ day, there, of: due.length }] : [];
    });
  }
  overlap({ person, from, to }: Pick<Leave, 'person' | 'from' | 'to'>, except?: string): Leave | undefined {
    return this.standing().find((own) => own.person === person && own.id !== except && own.from <= to && own.to >= from);
  }

  mayDecide(leave: Leave): boolean {
    const viewer = this.office.viewer();
    return leave.state === 'asked' && (this.office.access() === 'hr' ? leave.person !== viewer : this.staff.leads(viewer, leave.person));
  }
  mayChange(leave: Leave): boolean {
    return this.office.access() === 'hr' || (leave.person === this.office.viewer() && (leave.to >= today() || leave.state === 'asked'));
  }
  /** Whoever leads somebody, or keeps the office, puts it in at once. */
  sureAt(person: string, kind: LeaveKindId): boolean {
    const viewer = this.office.viewer();
    return !this.office.kind(kind).ask || (person !== viewer && this.staff.may('work', person));
  }

  /** Asks for leave, or changes what was asked. Another date has to be looked at again. */
  ask(draft: Required<Omit<Asking, 'id'>> & Pick<Asking, 'id'>): void {
    const undo = keep(this.all);
    const sure = this.sureAt(draft.person, draft.kind);
    const viewer = this.office.viewer();
    const { person, kind, from, to, note } = draft;
    const leave: Leave = { id: draft.id ?? `v-${this.next()}`, person, kind, from, to, half: from === to ? draft.half : null, note: note.trim(), state: sure ? 'yes' : 'asked', by: sure ? viewer : null, why: '', made: new Date().toISOString() };
    this.all.update((all) => (draft.id ? all.map((own) => (own.id === draft.id ? leave : own)) : [leave, ...all]));
    const own = this.staff.person(person);
    const { name } = this.office.kind(kind);
    const days = count(this.days(leave), 'day');
    if (person === viewer) this.office.tell(own.lead, sure ? 'heart' : 'calendar', `${own.name} ${sure ? 'is away' : 'asks for leave'}`, `${name}, ${span(from, to)}`, { page: 'leave' });
    else this.office.tell(person, 'calendar', `${name}, ${span(from, to)}`, `${this.staff.me().name} put it in for you.`, { page: 'leave' });
    this.office.undoable(sure ? `${name} for ${person === viewer ? 'you' : own.name}: ${days}` : `Asked ${firstName(this.staff.person(own.lead).name)} for ${days}`, undo);
  }
  decide(ids: readonly string[], yes: boolean, why = ''): void {
    const undo = keep(this.all);
    const all = ids.map((id) => this.get(id)!);
    this.all.update((own) => own.map((leave) => (ids.includes(leave.id) ? { ...leave, state: yes ? 'yes' : 'no', by: this.office.viewer(), why: why.trim() } : leave)));
    for (const { person, from, to } of all) this.office.tell(person, yes ? 'check' : 'times', `${span(from, to)}: ${yes ? 'agreed' : 'not this time'}`, why.trim() || (yes ? 'Have a good time.' : 'Ask your lead about it.'), { page: 'leave' });
    this.office.undoable(all.length === 1 ? `${this.staff.person(all[0].person).name}, ${span(all[0].from, all[0].to)}: ${yes ? 'agreed' : 'refused'}` : `${count(all.length, 'request')} ${yes ? 'agreed' : 'refused'}`, undo);
  }
  remove(id: string): void {
    const undo = keep(this.all);
    const { person, from, to } = this.get(id)!;
    this.all.update((all) => all.filter((own) => own.id !== id));
    this.office.undoable(`${person === this.office.viewer() ? 'Your leave' : `Leave of ${this.staff.person(person).name}`}, ${span(from, to)}, is off`, undo);
  }
  /** Moves a leave so many days, and gives it as a draft to look at again. */
  moved(leave: Leave, days: number): Asking {
    return { ...leave, from: addDays(leave.from, days), to: addDays(leave.to, days) };
  }

  private next(): number {
    this.made.update((own) => own + 1);
    return this.made();
  }
}
