import { Injectable, inject, signal } from '@angular/core';
import { COURSES, LEARNING, PAY_STEPS, THANKS, THINGS } from './data-more';
import { PAPERS } from './data-work';
import type { Course, Paper, PayStep, Person, Thanks, Thing } from './model';
import { Office, keep } from './office';
import { Staff } from './staff';
import { dayFromNow, firstName, monthName, monthOf, sum, today } from './words';

/** A certificate is worth a look when it runs out within this many days. */
const SOON = 60;

/** What belongs to somebody beside the job: papers, things of the company, courses, thanks and what they earned. */
@Injectable()
export class Files {
  private readonly office = inject(Office);
  private readonly staff = inject(Staff);
  readonly papers = signal<readonly Paper[]>(PAPERS);
  readonly things = signal<readonly Thing[]>(THINGS);
  readonly courses = signal<readonly Course[]>(COURSES);
  readonly thanks = signal<readonly Thanks[]>(THANKS);
  /** What everybody may spend on courses in a year. */
  readonly learning = signal(LEARNING);
  private readonly made = signal(0);

  /** The papers of somebody. The contract and the payslips are made from what is known. */
  papersOf(person: Person): readonly Paper[] {
    const home = this.staff.may('home', person.id);
    const slips = person.started > today() || person.left ? [] : [1, 2, 3].map((back): Paper => {
      const month = monthOf(today(), -back);
      return { id: `${person.id}-${month}`, person: person.id, name: `Payslip ${monthName(month)}`, kind: 'payslip', at: `${month}-25`, kb: 64 };
    }).filter(({ at }) => at >= person.started);
    const contract: Paper = { id: `${person.id}-contract`, person: person.id, name: 'Contract', kind: 'contract', at: person.started, kb: 212, sign: { at: `${person.started}T08:00:00.000Z`, picture: null } };
    return [...this.papers().filter((own) => own.person === person.id), ...slips, contract].filter(({ kind }) => home || kind === 'certificate').sort((a, b) => b.at.localeCompare(a.at));
  }
  addPaper(person: string, name: string, kb: number, rest: Partial<Paper> = {}): void {
    const undo = keep(this.papers);
    this.papers.update((all) => [{ id: `d-${this.next()}`, person, name, kind: 'other', at: today(), kb, ...rest }, ...all]);
    if (rest.sign) this.office.tell(person, 'file-edit', 'There is something to sign', name, { page: 'people', person, tab: 'papers' });
    this.office.undoable(`${name} added`, undo);
  }
  removePaper(id: string): void {
    const undo = keep(this.papers);
    const { name } = this.papers().find((own) => own.id === id)!;
    this.papers.update((all) => all.filter((own) => own.id !== id));
    this.office.undoable(`${name} deleted`, undo);
  }
  sign(id: string, picture: string): void {
    this.papers.update((all) => all.map((own) => (own.id === id ? { ...own, sign: { at: new Date().toISOString(), picture } } : own)));
    const { name, person } = this.papers().find((own) => own.id === id)!;
    this.staff.note(person, 'file-check', `signed “${name}”`);
    this.office.say(`${name} is signed`);
  }
  toSign(person: string): readonly Paper[] {
    return this.papers().filter((own) => own.person === person && own.sign && !own.sign.at);
  }
  /** Certificates of people who work here that ran out, or will soon. */
  ending(): readonly Paper[] {
    const here = new Set(this.staff.here().map(({ id }) => id));
    return this.papers().filter(({ person, ends }) => ends && ends <= dayFromNow(SOON) && here.has(person)).sort((a, b) => a.ends!.localeCompare(b.ends!));
  }

  thingsOf(person: string): readonly Thing[] {
    return this.things().filter((own) => own.person === person).sort((a, b) => Number(!!a.back) - Number(!!b.back) || a.kind.localeCompare(b.kind));
  }
  give(person: string, thing: Pick<Thing, 'name' | 'kind' | 'number'>): void {
    const undo = keep(this.things);
    this.things.update((all) => [...all, { ...thing, id: `y-${this.next()}`, person, given: today(), back: null }]);
    this.office.undoable(`${thing.name} given to ${firstName(this.staff.person(person).name)}`, undo);
  }
  takeBack(id: string): void {
    const undo = keep(this.things);
    this.things.update((all) => all.map((own) => (own.id === id ? { ...own, back: today() } : own)));
    this.office.undoable(`${this.things().find((own) => own.id === id)!.name} is back`, undo);
  }

  coursesOf(person: string): readonly Course[] {
    return this.courses().filter((own) => own.person === person).sort((a, b) => b.day.localeCompare(a.day));
  }
  /** What is spent and promised this year, of what somebody has for learning. */
  spent(person: string): number {
    const year = today().slice(0, 4);
    return sum(this.coursesOf(person).filter(({ state, day }) => state !== 'asked' && day.slice(0, 4) >= year).map(({ euros }) => euros));
  }
  askCourse(person: string, course: Pick<Course, 'name' | 'by' | 'day' | 'euros'>): void {
    const undo = keep(this.courses);
    const sure = person !== this.office.viewer();
    this.courses.update((all) => [...all, { ...course, id: `q-${this.next()}`, person, state: sure ? 'yes' : 'asked' }]);
    if (sure) this.office.tell(person, 'book', 'A course for you', course.name, { page: 'people', person, tab: 'career' });
    else this.office.tell(this.staff.person(person).lead, 'book', `${this.staff.person(person).name} asks for a course`, course.name, { page: 'people', person, tab: 'career' });
    this.office.undoable(sure ? `${course.name} is planned` : `Asked for ${course.name}`, undo);
  }
  decideCourse(id: string, yes: boolean): void {
    const undo = keep(this.courses);
    const { name, person } = this.courses().find((own) => own.id === id)!;
    this.courses.update((all) => (yes ? all.map((own) => (own.id === id ? { ...own, state: 'yes' } : own)) : all.filter((own) => own.id !== id)));
    this.office.tell(person, yes ? 'check' : 'times', `${name}: ${yes ? 'agreed' : 'not this time'}`, '', { page: 'people', person, tab: 'career' });
    this.office.undoable(`${name} for ${this.staff.person(person).name}: ${yes ? 'agreed' : 'refused'}`, undo);
  }
  finishCourse(id: string): void {
    this.courses.update((all) => all.map((own) => (own.id === id ? { ...own, state: 'done', day: own.day > today() ? today() : own.day } : own)));
  }

  thanksTo(person: string): readonly Thanks[] {
    return this.thanks().filter((own) => own.person === person).sort((a, b) => b.at.localeCompare(a.at));
  }
  thank(person: string, text: string): void {
    const undo = keep(this.thanks);
    this.thanks.update((all) => [{ id: `k-${this.next()}`, person, from: this.office.viewer(), at: new Date().toISOString(), text }, ...all]);
    this.office.tell(person, 'heart', `${this.staff.me().name} thanks you`, text, { page: 'people', person, tab: 'reviews' });
    this.office.undoable(`${firstName(this.staff.person(person).name)} will be happy`, undo);
  }

  /** What somebody earned, oldest first, up to now and with what is planned. */
  pay(person: Person): readonly PayStep[] {
    const steps = PAY_STEPS.filter((own) => own.person === person.id && own.from >= person.started);
    const first = steps.length ? [] : [{ person: person.id, from: person.started, euros: person.pay }];
    const all = [...first, ...steps].sort((a, b) => a.from.localeCompare(b.from));
    if (all.at(-1)!.euros !== person.pay) all.push({ person: person.id, from: today(), euros: person.pay });
    return [...all, ...this.staff.plans().filter((own) => own.person === person.id && own.patch.pay).map((own) => ({ person: person.id, from: own.from, euros: own.patch.pay! }))];
  }

  private next(): number {
    this.made.update((own) => own + 1);
    return this.made();
  }
}
