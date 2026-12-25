import { Injectable, computed, inject } from '@angular/core';
import { Files } from './files';
import { Hiring } from './hiring';
import { Hours } from './hours';
import { Journal } from './journal';
import { Leaves } from './leaves';
import type { Place } from './model';
import { OWN_FIELDS } from './names';
import { Office } from './office';
import { Reviews } from './reviews';
import { Staff } from './staff';
import { Tasks } from './tasks';
import { addDays, count, dayFromNow, dayWord, daysBetween, firstName, hours, mondayOf, shortDay, span, sum, today } from './words';

/** Something that waits for the viewer. */
export interface Item {
  readonly id: string;
  readonly icon: string;
  /** Who it is about. */
  readonly person: string | null;
  readonly title: string;
  readonly detail: string;
  /** Something to know before you say yes. */
  readonly warn?: string;
  readonly due?: string;
  readonly place: Place;
  readonly yes?: () => void;
  readonly no?: (why: string) => void;
  /** The word for a no; `Refuse` without. */
  readonly refuse?: string;
  /** Tick it off here. */
  readonly tick?: () => void;
}
/** How many days ahead something that ends is worth a look. */
const AHEAD = { contract: 60, trial: 21, lease: 100 } as const;

/** Everything that waits for the viewer, from all over the app, in one list. */
@Injectable()
export class Inbox {
  private readonly files = inject(Files);
  private readonly hiring = inject(Hiring);
  private readonly hours = inject(Hours);
  private readonly journal = inject(Journal);
  private readonly leaves = inject(Leaves);
  private readonly office = inject(Office);
  private readonly reviews = inject(Reviews);
  private readonly staff = inject(Staff);
  private readonly tasks = inject(Tasks);

  /** A yes or a no is enough. */
  readonly decide = computed<readonly Item[]>(() => {
    const hr = this.office.access() === 'hr';
    const mine = new Set(this.staff.mine().map(({ id }) => id));
    const leaves = this.leaves.all().filter((own) => this.leaves.mayDecide(own)).sort((a, b) => a.from.localeCompare(b.from)).map((own): Item => {
      const tight = this.leaves.tight(own);
      const kind = this.office.kind(own.kind);
      return {
        id: `leave:${own.id}`, icon: kind.icon, person: own.person, title: `${kind.name}, ${span(own.from, own.to)}`, detail: `${own.half ? `Only the ${own.half}` : count(this.leaves.days(own), 'day')}${own.note ? `. ${own.note}` : ''}`,
        warn: tight.length ? `${tight[0].there} of ${tight[0].of} left on ${shortDay(tight[0].day)}` : undefined, place: { page: 'leave' },
        yes: () => this.leaves.decide([own.id], true), no: (why) => this.leaves.decide([own.id], false, why),
      };
    });
    const sheets = this.hours.sheets().filter(({ state, person }) => state === 'sent' && mine.has(person)).map((own): Item => {
      const person = this.staff.person(own.person);
      const week = this.hours.week(person, own.week);
      const { worked, off, over } = this.hours.sum(week);
      const warn = week.find((day) => day.warn)?.warn;
      return { id: `sheet:${own.person}:${own.week}`, icon: 'pi pi-clock', person: own.person, title: `Hours, week of ${shortDay(own.week)}`, detail: `${hours(worked + off)}, ${over === 0 ? 'as agreed' : `${hours(Math.abs(over))} too ${over > 0 ? 'many' : 'few'}`}`, warn: warn ?? undefined, place: { page: 'hours' }, yes: () => this.hours.decide([own], true), no: (why) => this.hours.decide([own], false, why), refuse: 'Send back' };
    });
    const requests = !hr ? [] : this.staff.requests().map((own): Item => ({ id: `request:${own.id}`, icon: OWN_FIELDS[own.field].icon, person: own.person, title: `${OWN_FIELDS[own.field].name} changes`, detail: `${own.value}, was ${this.staff.person(own.person)[own.field] || 'empty'}`, place: { page: 'people', person: own.person }, yes: () => this.staff.decide(own.id, true), no: () => this.staff.decide(own.id, false) }));
    const courses = this.files.courses().filter(({ state, person }) => state === 'asked' && mine.has(person)).map((own): Item => {
      const after = this.files.spent(own.person) + own.euros;
      return { id: `course:${own.id}`, icon: 'pi pi-book', person: own.person, title: `Course: ${own.name}`, detail: `€${own.euros}, ${own.by}, ${dayWord(own.day)}`, warn: after > this.files.learning() ? `€${after - this.files.learning()} more than there is for a year` : undefined, place: { page: 'people', person: own.person, tab: 'career' }, yes: () => this.files.decideCourse(own.id, true), no: () => this.files.decideCourse(own.id, false) };
    });
    return [...leaves, ...sheets, ...requests, ...courses];
  });

  /** Work to do, the first to come on top. */
  readonly todo = computed<readonly Item[]>(() => {
    const viewer = this.office.viewer();
    const me = this.staff.me();
    const monday = addDays(mondayOf(today()), -7);
    const all: Item[] = this.tasks.of(viewer).map((own) => ({ id: `task:${own.id}`, icon: 'pi pi-check-circle', person: own.person === viewer ? null : own.person, title: own.title, detail: own.person === viewer ? '' : this.staff.person(own.person).name, due: own.due, place: { page: 'people', person: own.person, tab: 'tasks' }, tick: () => this.tasks.tick(own.id, true) }));
    for (const own of this.journal.owed(viewer)) all.push({ id: `deal:${own.id}`, icon: 'pi pi-comments', person: null, title: own.text, detail: `Agreed with ${this.staff.person(own.person === viewer ? me.lead : own.person).name}`, due: own.due, place: { page: 'people', person: own.person, tab: 'journal' }, tick: () => this.journal.settle(own.id, true) });
    for (const own of this.files.toSign(viewer)) all.push({ id: `sign:${own.id}`, icon: 'pi pi-pen-to-square', person: null, title: `Sign: ${own.name}`, detail: '', due: addDays(own.at, 7), place: { page: 'people', person: viewer, tab: 'papers' } });
    const sheet = this.hours.sheet(viewer, monday);
    if (me.lead && (sheet.state === 'open' || sheet.state === 'back')) all.push({ id: 'hours', icon: 'pi pi-clock', person: null, title: sheet.state === 'back' ? 'Your hours came back' : 'Send your hours of last week', detail: sheet.why, due: mondayOf(today()), place: { page: 'hours' } });
    const own = this.reviews.of(viewer);
    if (me.lead && !own.self.sent && this.reviews.due().includes(own)) all.push({ id: 'review', icon: 'pi pi-star', person: null, title: 'Fill in your review', detail: this.reviews.round.name, due: this.reviews.round.due, place: { page: 'reviews' } });
    for (const { person, talk } of this.reviews.due().filter((review) => review.lead === viewer && this.reviews.stage(review) === 'lead')) all.push({ id: `review:${person}`, icon: 'pi pi-star', person, title: `Write the review of ${this.staff.person(person).name}`, detail: talk ? `The talk is ${dayWord(talk).toLowerCase()}` : 'No day for the talk yet', due: talk ?? this.reviews.round.due, place: { page: 'reviews', person } });
    for (const candidate of this.hiring.candidates().filter(({ step }) => step !== 'no' && step !== 'hired')) {
      if (this.hiring.waiting(candidate.id).includes(viewer)) all.push({ id: `score:${candidate.id}`, icon: 'pi pi-user-plus', person: null, title: `Say what you think of ${candidate.name}`, detail: this.hiring.job(candidate.job).title, due: today(), place: { page: 'hiring', candidate: candidate.id } });
    }
    return all.sort((a, b) => (a.due ?? '9').localeCompare(b.due ?? '9'));
  });

  /** What ends by itself if nobody looks at it: contracts, trials, certificates and cars. */
  readonly watch = computed<readonly Item[]>(() => {
    const hr = this.office.access() === 'hr';
    const own = hr ? this.staff.here() : this.staff.under(this.office.viewer(), true);
    const ids = new Set(own.map(({ id }) => id));
    const within = (day: string | null, days: number): day is string => !!day && day >= today() && day <= dayFromNow(days);
    const all: Item[] = [];
    for (const person of own) {
      const place: Place = { page: 'people', person: person.id };
      if (within(person.until, AHEAD.contract)) all.push({ id: `contract:${person.id}`, icon: 'pi pi-file', person: person.id, title: `Contract of ${person.name} ends`, detail: 'Make it longer, or permanent', due: person.until, place });
      if (within(person.trial, AHEAD.trial)) all.push({ id: `trial:${person.id}`, icon: 'pi pi-hourglass', person: person.id, title: `Trial of ${person.name} ends`, detail: 'Until then either can stop at once', due: person.trial, place });
      if (person.vehicle && within(person.vehicle.until || null, AHEAD.lease)) all.push({ id: `lease:${person.id}`, icon: 'pi pi-car', person: person.id, title: `Lease of ${firstName(person.name)}’s ${person.vehicle.model} ends`, detail: person.vehicle.company, due: person.vehicle.until, place });
      if (person.left && person.left >= today()) all.push({ id: `end:${person.id}`, icon: 'pi pi-sign-out', person: person.id, title: `Last day of ${person.name}`, detail: '', due: person.left, place: { ...place, tab: 'tasks' } });
      const sick = this.leaves.now(person.id);
      if (sick?.kind === 'sick' && daysBetween(sick.from, today()) > 0) all.push({ id: `sick:${person.id}`, icon: 'pi pi-heart', person: person.id, title: `${person.name} is sick`, detail: `Since ${shortDay(sick.from)}: call and ask how it goes`, due: today(), place: { ...place, tab: 'leave' } });
    }
    for (const paper of this.files.ending().filter(({ person }) => ids.has(person))) all.push({ id: `paper:${paper.id}`, icon: 'pi pi-verified', person: paper.person, title: `${paper.name} of ${this.staff.person(paper.person).name} ${paper.ends! < today() ? 'has run out' : 'runs out'}`, detail: '', due: paper.ends, place: { page: 'people', person: paper.person, tab: 'papers' } });
    return all.sort((a, b) => a.due!.localeCompare(b.due!));
  });

  readonly total = computed(() => sum([this.decide().length, this.todo().filter(({ due }) => !!due && due <= today()).length]));
}
