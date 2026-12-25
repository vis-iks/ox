import { Injectable, computed, inject, signal } from '@angular/core';
import { EVENTS, PEOPLE, REQUESTS } from './data-people';
import type { Event, OwnField, Person, Request } from './model';
import { CONTRACTS, OWN_FIELDS } from './names';
import { type Adding, Office, keep } from './office';
import { Tasks } from './tasks';
import { addDays, count, firstName, longDay, money, shortDay, today, weekday } from './words';

/** A change that begins later. */
export interface Plan {
  readonly id: string;
  readonly person: string;
  readonly from: string;
  readonly patch: Partial<Person>;
}
/** `work`: leave, hours, reviews and certificates. `home`: address, own phone, bank and what they earn. `change`: everything about the job. */
export type Right = 'work' | 'home' | 'change';

const EMPTY: Person = { id: '', name: 'Nobody', role: '', team: '', lead: null, picture: null, parts: [], groups: [], where: {}, email: '', phone: '', privateEmail: '', privatePhone: '', born: '', started: '2000-01-01', left: null, contract: 'permanent', until: null, trial: null, hours: 40, days: [1, 2, 3, 4, 5], pay: 0, address: '', spot: null, bank: '', emergency: '', about: '', speaks: [], vehicle: null, allergies: [], shares: false, sizes: null, before: [], schools: [], skills: {}, growth: null, aims: [] };

/** Everybody who works here, who may see what of them, and what changed. */
@Injectable()
export class Staff {
  private readonly office = inject(Office);
  private readonly tasks = inject(Tasks);
  readonly all = signal<readonly Person[]>(PEOPLE);
  readonly events = signal<readonly Event[]>(EVENTS);
  readonly requests = signal<readonly Request[]>(REQUESTS);
  readonly plans = signal<readonly Plan[]>([]);
  /** Who works here now, or begins soon. */
  readonly here = computed(() => this.all().filter(({ left }) => !left || left >= today()));
  readonly working = computed(() => this.at(today()));
  readonly me = computed(() => this.person(this.office.viewer()));
  private readonly made = signal(0);

  person(id: string | null | undefined): Person {
    return this.all().find((own) => own.id === id) ?? EMPTY;
  }
  /** Who worked here on a day. */
  at(day: string): readonly Person[] {
    return this.all().filter(({ started, left }) => started <= day && (!left || left >= day));
  }
  /** Who somebody leads, and with `deep` who those lead as well. */
  under(lead: string, deep = false): readonly Person[] {
    const own = this.here().filter((person) => person.lead === lead);
    return deep ? own.flatMap((person) => [person, ...this.under(person.id, true)]) : own;
  }
  leads(viewer: string, id: string): boolean {
    for (let lead = this.person(id).lead; lead; lead = this.person(lead).lead) if (lead === viewer) return true;
    return false;
  }
  /** Ask this before you show or change something; the server has to ask it again. */
  may(right: Right, id: string): boolean {
    const viewer = this.office.viewer();
    if (this.office.access() === 'hr') return true;
    if (right === 'change') return false;
    return id === viewer || (right === 'work' && this.leads(viewer, id));
  }
  /** Whose leave, hours and reviews this viewer decides on. */
  readonly mine = computed(() => this.under(this.office.viewer()));

  note(person: string, icon: string, text: string, secret = false): void {
    this.events.update((all) => [{ id: `e-${this.next()}`, person, by: this.office.viewer(), at: new Date().toISOString(), icon: `pi pi-${icon}`, text, secret }, ...all]);
  }
  eventsOf(id: string): readonly Event[] {
    const { started, left } = this.person(id);
    const own = this.events().filter((event) => event.person === id && (!event.secret || this.may('home', id)));
    const fixed: Event[] = [{ id: `${id}-start`, person: id, by: id, at: `${started}T07:00:00.000Z`, icon: 'pi pi-sign-in', text: started > today() ? 'begins' : 'began' }];
    if (left) fixed.push({ id: `${id}-end`, person: id, by: id, at: `${left}T16:00:00.000Z`, icon: 'pi pi-sign-out', text: left < today() ? 'left' : 'has the last day' });
    return [...own, ...fixed].sort((a, b) => b.at.localeCompare(a.at));
  }

  /** Changes people and writes down what changed. Gives the way back. */
  change(ids: readonly string[], patch: Partial<Person>): () => void {
    const undo = keep(this.all, this.events);
    for (const id of ids) {
      for (const [icon, text, secret] of this.describe(this.person(id), patch)) this.note(id, icon, text, secret);
      this.all.update((all) => all.map((own) => (own.id === id ? { ...own, ...patch } : own)));
    }
    return undo;
  }
  set(ids: readonly string[], patch: Partial<Person>, text: string): void {
    this.office.undoable(text, this.change(ids, patch));
  }
  /** Another job, team, contract or pay. When it begins later it waits until that day. */
  changeFrom(id: string, patch: Partial<Person>, from: string): void {
    const { name } = this.person(id);
    if (from <= today()) return this.set([id], patch, `Changed for ${name}`);
    const undo = keep(this.plans);
    this.plans.update((all) => [...all, { id: `p-${this.next()}`, person: id, from, patch }]);
    this.office.undoable(`${name}: changes on ${shortDay(from)}`, undo);
  }
  cancelPlan(id: string): void {
    const undo = keep(this.plans);
    this.plans.update((all) => all.filter((own) => own.id !== id));
    this.office.undoable('The change is off', undo);
  }
  /** What somebody decides about themselves, without anybody saying yes: the picture, the text, languages, what they want to achieve. */
  own(id: string, patch: Partial<Pick<Person, 'picture' | 'about' | 'speaks' | 'allergies' | 'shares' | 'sizes' | 'aims' | 'skills' | 'before' | 'schools' | 'growth'>>, text?: string): void {
    const undo = keep(this.all);
    this.all.update((all) => all.map((own) => (own.id === id ? { ...own, ...patch } : own)));
    if (text) this.office.undoable(text, undo);
  }
  /** The team somebody is in and all others they work for. */
  inTeam(team: string): readonly Person[] {
    return this.here().filter((own) => own.parts.some((part) => part.team === team));
  }
  /** Where somebody works on a day: nothing when it is not one of their days. */
  whereOn(person: Person, day: string): string | null {
    const at = weekday(day);
    return person.days.includes(at) ? (person.where[at] ?? null) : null;
  }
  /** What changes, in words. */
  describe(before: Person, patch: Partial<Person>): readonly (readonly [string, string, boolean?])[] {
    const now = { ...before, ...patch };
    const changed = (key: keyof Person): boolean => key in patch && patch[key] !== before[key];
    const lines: (readonly [string, string, boolean?])[] = [];
    if (changed('role')) lines.push(['briefcase', `changed the job from ${before.role || 'nothing'} to ${now.role}`]);
    if (changed('team')) lines.push(['sitemap', `moved them from ${this.office.team(before.team).name} to ${this.office.team(now.team).name}`]);
    if (changed('lead')) lines.push(['user', now.lead ? `made ${this.person(now.lead).name} their lead` : 'took the lead off']);
    if (changed('hours')) lines.push(['clock', `changed the hours from ${before.hours} to ${now.hours} a week`]);
    if (changed('pay')) lines.push(['euro', `changed the pay from ${money(before.pay)} to ${money(now.pay)} a month`, true]);
    if (changed('contract') || changed('until')) lines.push(['file-check', now.contract === 'permanent' ? 'made the contract permanent' : `made the contract ${CONTRACTS[now.contract].toLowerCase()}${now.until ? `, until ${shortDay(now.until)}` : ''}`]);
    if (changed('where')) lines.push(['map-marker', 'changed where they work']);
    if (changed('parts')) lines.push(['sitemap', `changed the teams: ${now.parts.map(({ team, share }) => `${this.office.team(team).name} ${share}%`).join(', ')}`]);
    if (changed('vehicle')) lines.push(['car', now.vehicle ? `changed how they travel: ${now.vehicle.model}${now.vehicle.plate ? `, ${now.vehicle.plate}` : ''}` : 'took the vehicle off']);
    if (changed('name')) lines.push(['pencil', `changed the name, it was ${before.name}`]);
    if (changed('left')) lines.push(['sign-out', now.left ? `wrote down that ${longDay(now.left)} is the last day` : 'wrote down that they stay']);
    for (const field of Object.keys(OWN_FIELDS) as OwnField[]) if (changed(field)) lines.push(['pencil', `changed ${OWN_FIELDS[field].name.toLowerCase()}`, true]);
    return lines;
  }

  /** Somebody asks for a change about themselves. The office can do it at once. */
  ask(person: string, field: OwnField, value: string): void {
    const text = value.trim();
    if (!text || text === this.person(person)[field]) return;
    const name = OWN_FIELDS[field].name;
    if (this.office.access() === 'hr') return this.set([person], { [field]: text }, `${name} of ${this.person(person).name} changed`);
    const undo = keep(this.requests);
    this.requests.update((all) => [...all.filter((own) => own.person !== person || own.field !== field), { id: `r-${this.next()}`, person, field, value: text, made: new Date().toISOString() }]);
    this.office.undoable(`${name}: the office looks at it first`, undo);
  }
  decide(id: string, yes: boolean): void {
    const { person, field, value } = this.requests().find((own) => own.id === id)!;
    const undo = keep(this.requests, this.all, this.events);
    this.requests.update((all) => all.filter((own) => own.id !== id));
    if (yes) this.change([person], { [field]: value });
    this.office.tell(person, yes ? 'check' : 'times', `${OWN_FIELDS[field].name} ${yes ? 'is changed' : 'stays as it was'}`, value, { page: 'people', person });
    this.office.undoable(`${OWN_FIELDS[field].name} of ${this.person(person).name} ${yes ? 'changed' : 'left as it was'}`, undo);
  }
  requestOf(person: string, field: OwnField): Request | undefined {
    return this.requests().find((own) => own.person === person && own.field === field);
  }

  /** Somebody new, with everything that has to be ready on the first day. */
  add(draft: Adding & Pick<Person, 'name' | 'role' | 'team' | 'started' | 'contract' | 'until' | 'hours' | 'pay'>): string {
    const base = draft.name.trim().split(/\s+/)[0].toLowerCase().normalize('NFD').replace(/[^a-z]/g, '') || 'new';
    const taken = (id: string): boolean => this.all().some((own) => own.id === id);
    let id = base;
    for (let more = 2; taken(id); more++) id = `${base}${more}`;
    const { name, role, team, started, contract, until, hours, pay } = draft;
    const days = [1, 2, 3, 4, 5].slice(0, Math.max(1, Math.ceil(hours / 8)));
    const person: Person = { ...EMPTY, id, name: name.trim(), role: role.trim(), team, started, contract, until, hours, pay, lead: draft.lead ?? null, parts: [{ team, share: 100, as: role.trim() }], where: Object.fromEntries(days.map((day) => [day, draft.place ?? this.office.sites()[0].id])), email: draft.email || `${id}@zonnekade.example`, phone: draft.phone ?? '', privateEmail: draft.privateEmail ?? '', trial: addDays(started, contract === 'permanent' ? 60 : 30), days };
    this.all.update((all) => [...all, person]);
    this.tasks.plan(person, this.office.first(), started, this.office.viewer());
    this.office.tell(person.lead, 'user-plus', `${name} joins your team`, `${role}, from ${shortDay(started)}`, { page: 'people', person: id });
    return id;
  }
  /** Somebody goes. Who they lead goes to their own lead. */
  leave(id: string, day: string, why: string): void {
    const undo = keep(this.all, this.events, this.tasks.all);
    const { name, lead } = this.person(id);
    const led = this.under(id).map((own) => own.id);
    this.change([id], { left: day });
    if (why.trim()) this.note(id, 'comment', `wrote down why: ${why.trim()}`);
    this.change(led, { lead });
    this.tasks.plan(this.person(id), this.office.last(), day, this.office.viewer());
    this.office.undoable(`${name} leaves on ${shortDay(day)}${led.length ? `, and ${count(led.length, 'person', 'people')} get another lead` : ''}`, undo);
  }
  stay(id: string): void {
    this.set([id], { left: null }, `${firstName(this.person(id).name)} stays`);
  }

  private next(): number {
    this.made.update((own) => own + 1);
    return this.made();
  }
}
