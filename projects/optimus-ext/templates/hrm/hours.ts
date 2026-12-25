import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { SHEETS } from './data-work';
import { Leaves } from './leaves';
import type { Person, Sheet, Shift } from './model';
import { Office, keep } from './office';
import { Staff } from './staff';
import { addDays, clock, count, firstName, hours, minutesOf, mondayOf, shortDay, sum, today, weekday } from './words';

/** Weeks in the past that have hours in this example. */
const WEEKS = 6;
/** One day of a sheet, in minutes. */
export interface DayHours {
  readonly day: string;
  readonly shifts: readonly Shift[];
  readonly worked: number;
  /** What the contract asks. */
  readonly due: number;
  /** Leave and holidays count as worked. */
  readonly off: number;
  readonly why: string | null;
  readonly warn: string | null;
}
const text = (minutes: number): string => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
export const lengthOf = ({ from, to, rest }: Pick<Shift, 'from' | 'to' | 'rest'>, now = clock()): number => Math.max(0, minutesOf(to ?? now) - minutesOf(from) - rest);
/** The same number for the same words, so the example does not change while you look. */
const chance = (words: string, of: number): number => {
  const all = [...words].reduce((own, sign) => Math.imul(own ^ sign.charCodeAt(0), 16777619), 2166136261);
  return ((all ^ (all >>> 15)) >>> 0) % of;
};

/** What everybody worked: the clock, a sheet a week, and whether it is agreed. */
@Injectable()
export class Hours {
  private readonly office = inject(Office);
  private readonly staff = inject(Staff);
  private readonly leaves = inject(Leaves);
  readonly shifts = signal<readonly Shift[]>([]);
  readonly sheets = signal<readonly Sheet[]>(SHEETS);
  /** The clock on the wall, for work that is going on. */
  readonly now = signal(clock());
  /** When the break began that is going on. */
  readonly resting = signal<string | null>(null);
  readonly going = computed(() => this.shifts().find((own) => own.person === this.office.viewer() && own.day === today() && !own.to));
  private readonly made = signal(0);

  constructor() {
    this.shifts.set(this.example());
    const timer = setInterval(() => this.now.set(clock()), 20_000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  sheet(person: string, week: string): Sheet {
    const own = this.sheets().find((sheet) => sheet.person === person && sheet.week === week);
    // Nobody waits for weeks of long ago.
    return own ?? { person, week, state: week < mondayOf(today()) ? 'yes' : 'open', why: '' };
  }
  week(person: Person, monday: string): readonly DayHours[] {
    return Array.from({ length: 7 }, (_, at) => this.day(person, addDays(monday, at)));
  }
  private day(person: Person, day: string): DayHours {
    const shifts = this.shifts().filter((own) => own.person === person.id && own.day === day).sort((a, b) => a.from.localeCompare(b.from));
    const worked = sum(shifts.map((own) => lengthOf(own, this.now())));
    const employed = person.started <= day && (!person.left || person.left >= day);
    const due = employed && person.days.includes(weekday(day)) ? (person.hours * 60) / person.days.length : 0;
    const holiday = this.office.free().get(day);
    const leave = this.leaves.standing().find((own) => own.person === person.id && own.state === 'yes' && own.from <= day && own.to >= day);
    const off = !due ? 0 : holiday ? due : leave ? (leave.half ? due / 2 : due) : 0;
    return { day, shifts, worked, due, off, why: due ? (holiday ?? (leave ? this.leaves.kindFor(leave).name : null)) : null, warn: this.warn(shifts, worked) };
  }
  /** What the law or common sense says about a day. */
  private warn(shifts: readonly Shift[], worked: number): string | null {
    if (shifts.some((own, at) => at > 0 && shifts[at - 1].to && own.from < shifts[at - 1].to!)) return 'Two pieces of work at the same time';
    if (shifts.some(({ from, to }) => to && to <= from)) return 'Ends before it begins';
    if (worked > 12 * 60) return 'More than 12 hours is not allowed';
    const between = sum(shifts.slice(1).map((own, at) => minutesOf(own.from) - minutesOf(shifts[at].to ?? own.from)));
    return worked > 330 && sum(shifts.map(({ rest }) => rest)) + between < 30 ? 'After 5½ hours there has to be a break of half an hour' : null;
  }
  sum(days: readonly DayHours[]): { readonly worked: number; readonly off: number; readonly due: number; readonly over: number } {
    // What is still to come is not too little yet.
    const past = days.filter(({ day }) => day <= today());
    const total = { worked: sum(days.map((own) => own.worked)), off: sum(days.map((own) => own.off)), due: sum(days.map((own) => own.due)) };
    return { ...total, over: sum(past.map((own) => own.worked + own.off - (own.day === today() ? Math.min(own.due, own.worked + own.off) : own.due))) };
  }
  /** Hours too many or too few in all weeks before this one. */
  balance(person: Person): number {
    const monday = mondayOf(today());
    return sum(Array.from({ length: WEEKS }, (_, back) => this.sum(this.week(person, addDays(monday, -7 * (back + 1)))).over));
  }
  mayEdit(person: string, week: string): boolean {
    const { state } = this.sheet(person, week);
    return week <= mondayOf(today()) && (state === 'open' || state === 'back') && (person === this.office.viewer() || this.office.access() === 'hr');
  }

  add(person: string, day: string, from?: string): void {
    const last = this.shifts().filter((own) => own.person === person && own.day === day).at(-1);
    const begin = from ?? last?.to ?? '08:30';
    const own = this.staff.person(person);
    const long = last ? 60 : (own.hours * 60) / own.days.length + 30;
    this.shifts.update((all) => [...all, { id: `h-${this.next()}`, person, day, from: begin, to: text(Math.min(minutesOf(begin) + long, 1439)), rest: last ? 0 : 30, note: '' }]);
  }
  change(id: string, patch: Partial<Shift>): void {
    this.shifts.update((all) => all.map((own) => (own.id === id ? { ...own, ...patch } : own)));
  }
  remove(id: string): void {
    const undo = keep(this.shifts);
    this.shifts.update((all) => all.filter((own) => own.id !== id));
    this.office.undoable('The hours are gone', undo);
  }
  /** Puts the hours of the week before in the days that are empty. */
  copy(person: Person, week: string): void {
    const undo = keep(this.shifts);
    const days = this.week(person, week).filter((own) => own.day <= today() && own.due && !own.off && !own.shifts.length).map(({ day }) => day);
    const found = days.flatMap((day) => this.shifts().filter((own) => own.person === person.id && own.day === addDays(day, -7) && own.to).map((own) => ({ ...own, id: `h-${this.next()}`, day })));
    this.shifts.update((all) => [...all, ...found]);
    if (found.length) this.office.undoable(`${count(new Set(found.map(({ day }) => day)).size, 'day')} filled in as the week before`, undo);
    else this.office.say('There is nothing to fill in');
  }

  private state(person: string, week: string, state: Sheet['state'], why = ''): void {
    this.sheets.update((all) => [...all.filter((own) => own.person !== person || own.week !== week), { person, week, state, why }]);
  }
  send(person: string, week: string): void {
    const undo = keep(this.sheets);
    this.state(person, week, 'sent');
    const { name, lead } = this.staff.person(person);
    this.office.tell(lead, 'clock', `Hours of ${name}`, `The week of ${shortDay(week)}`, { page: 'hours' });
    this.office.undoable(`Sent to ${firstName(this.staff.person(lead).name)}`, undo);
  }
  decide(sheets: readonly Sheet[], yes: boolean, why = ''): void {
    const undo = keep(this.sheets);
    for (const { person, week } of sheets) {
      this.state(person, week, yes ? 'yes' : 'back', why.trim());
      this.office.tell(person, yes ? 'check' : 'replay', `Your week of ${shortDay(week)} ${yes ? 'is agreed' : 'came back'}`, why.trim() || 'Thank you.', { page: 'hours' });
    }
    this.office.undoable(sheets.length === 1 ? `Hours of ${this.staff.person(sheets[0].person).name} ${yes ? 'agreed' : 'sent back'}` : `Hours of ${count(sheets.length, 'person', 'people')} agreed`, undo);
  }

  start(): void {
    this.now.set(clock());
    this.shifts.update((all) => [...all, { id: `h-${this.next()}`, person: this.office.viewer(), day: today(), from: clock(), to: null, rest: 0, note: '' }]);
  }
  /** Begins or ends a break. */
  rest(): void {
    const [own, from] = [this.going(), this.resting()];
    this.now.set(clock());
    if (own && from) this.change(own.id, { rest: own.rest + minutesOf(clock()) - minutesOf(from) });
    this.resting.set(own && !from ? clock() : null);
  }
  stop(): void {
    if (this.resting()) this.rest();
    const own = this.going();
    if (!own) return;
    this.change(own.id, { to: clock() });
    this.office.undoable(`${hours(lengthOf(this.shifts().find(({ id }) => id === own.id)!))} worked`, () => this.change(own.id, { to: null }));
  }

  /** Hours for the last weeks, as people write them down: a quarter earlier here, half an hour longer there. */
  private example(): readonly Shift[] {
    const monday = mondayOf(today());
    return this.staff.all().flatMap((person) =>
      Array.from({ length: (WEEKS + 1) * 7 }, (_, at) => addDays(monday, at - WEEKS * 7)).flatMap((day) => {
        const { due, off } = this.day(person, day);
        // Who still has to write last week down forgot the last day.
        const forgot = this.sheets().some((own) => own.person === person.id && own.state === 'open' && day === addDays(own.week, person.days.at(-1)! - 1));
        if (!due || off === due || day >= today() || forgot) return [];
        const key = person.id + day;
        const from = (person.team === 'install' ? 450 : 510) + chance(key, 4) * 15 + (off ? due / 2 : 0);
        const rest = off ? 0 : 30 + chance(`${key}r`, 2) * 15;
        return [{ id: key, person: person.id, day, from: text(from), to: text(from + due - off + rest + (chance(`${key}e`, 6) - 2) * 15), rest, note: '' }];
      }),
    );
  }

  private next(): number {
    this.made.update((own) => own + 1);
    return this.made();
  }
}
