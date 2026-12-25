import { Injectable, computed, inject, linkedSignal, signal } from '@angular/core';
import { Clock } from './clock';
import { CONTACTS, ROUTES, RULES, SILENCES } from './data-alerts';
import { Desk, keep } from './desk';
import type { Known } from './matcher-row';
import type { Alert, Contact, Matcher, Route, Rule, Severity, Silence, Span, Stretch } from './model';
import { Numbers } from './numbers';
import { type Watched, isOn, routesFor, silenceFor, watch, watchSpan } from './watch';
import { count, newId } from './words';

/** Something that went off, and when. */
export interface Went {
  readonly id: string;
  readonly alert: Alert;
  readonly stretch: Stretch;
}
const ORDER: Readonly<Record<Severity, number>> = { critical: 0, warning: 1, info: 2 };

/** The rules, what they see, who hears about it and what is kept quiet. */
@Injectable()
export class Alerts {
  private readonly clock = inject(Clock);
  private readonly desk = inject(Desk);
  private readonly numbers = inject(Numbers);
  readonly rules = signal<readonly Rule[]>(RULES);
  readonly contacts = signal<readonly Contact[]>(CONTACTS);
  readonly routes = signal<readonly Route[]>(ROUTES);
  readonly silences = signal<readonly Silence[]>(SILENCES);
  /** The rule in the editor: one that exists, or the beginning of a new one. */
  readonly editing = signal<Partial<Rule> | null>(null);
  readonly silencing = signal<Partial<Silence> | null>(null);

  /** Rules look once in a few minutes, however often the page is refreshed. */
  readonly span = computed<Span>(() => watchSpan(this.clock.now()), { equal: (a, b) => Math.floor(a.to / a.step) === Math.floor(b.to / b.step) });
  private readonly watched = computed<ReadonlyMap<string, Watched>>(() => new Map(this.rules().filter(({ paused }) => !paused).map((own) => [own.id, this.look(own, this.span())])));
  readonly all = computed<readonly Alert[]>(() => {
    const [silences, now] = [this.silences(), this.clock.now()];
    return [...this.watched().values()].flatMap(({ alerts }) => alerts).map((own) => ({ ...own, silence: silenceFor(own.labels, silences, now)?.id ?? null }));
  });
  /** What needs somebody, the worst first. */
  readonly open = computed(() => this.all().filter(({ state }) => state === 'firing' || state === 'waiting').sort((a, b) => Number(!!a.silence) - Number(!!b.silence) || ORDER[a.rule.severity] - ORDER[b.rule.severity] || Number(a.state === 'waiting') - Number(b.state === 'waiting') || b.since - a.since));
  readonly loud = computed(() => this.open().filter(({ state, silence }) => state === 'firing' && !silence));
  readonly active = computed(() => this.silences().filter((own) => isOn(own, this.clock.now())));
  /** Every label that an alert has now, with its values. */
  readonly known = computed<Known>(() => {
    const all: Record<string, string[]> = {};
    for (const { labels } of this.all()) for (const [name, value] of Object.entries(labels)) (all[name] ??= []).push(value);
    return Object.fromEntries(Object.entries(all).map(([name, values]) => [name, [...new Set(values)].sort()]));
  });
  /** Everything that went off in the last day, newest first. */
  readonly went = computed<readonly Went[]>(() => this.all().flatMap((alert) => alert.stretches.filter(({ state }) => state === 'firing').map((stretch) => ({ id: `${alert.id} ${stretch.from}`, alert, stretch }))).sort((a, b) => b.stretch.from - a.stretch.from));

  look(rule: Rule, span: Span): Watched {
    return watch(rule, this.numbers.ask([{ id: 'A', text: rule.query, name: '' }], span, {}), span);
  }
  of(rule: string): readonly Alert[] {
    return this.all().filter((own) => own.rule.id === rule);
  }
  rule(id: string | null | undefined): Rule | undefined {
    return this.rules().find((own) => own.id === id);
  }
  troubleOf(rule: string): string | null {
    return this.watched().get(rule)?.trouble?.text ?? null;
  }
  contact(id: string): Contact | undefined {
    return this.contacts().find((own) => own.id === id);
  }
  /** Who hears about an alert with these labels. */
  toldAbout(alert: Pick<Alert, 'labels'>): readonly Contact[] {
    return routesFor(alert.labels, this.routes()).map(({ contact }) => this.contact(contact)).filter((own) => !!own);
  }

  saveRule(own: Rule): void {
    const known = !!this.rule(own.id);
    const undo = keep(this.rules);
    this.rules.update((all) => (known ? all.map((one) => (one.id === own.id ? own : one)) : [...all, own]));
    this.desk.undoable(known ? `${own.name} is saved` : `${own.name} is on`, undo);
  }
  pause(ids: readonly string[], paused: boolean): void {
    const undo = keep(this.rules);
    this.rules.update((all) => all.map((own) => (ids.includes(own.id) ? { ...own, paused } : own)));
    this.desk.undoable(`${ids.length === 1 ? this.rule(ids[0])!.name : count(ids.length, 'rule')} ${paused ? 'paused' : 'watching again'}`, undo);
  }
  removeRule(id: string): void {
    const undo = keep(this.rules);
    const { name } = this.rule(id)!;
    this.rules.update((all) => all.filter((own) => own.id !== id));
    if (this.desk.place().rule === id) this.desk.place.set({ page: 'alerts', tab: 'rules' });
    this.desk.undoable(`${name} is deleted`, undo);
  }

  /** Keeps everything quiet that has these labels. */
  saveSilence(own: Omit<Silence, 'id' | 'by'> & { readonly id?: string }): void {
    const undo = keep(this.silences);
    const { id } = own;
    if (id) this.silences.update((all) => all.map((one) => (one.id === id ? { ...one, ...own, id } : one)));
    else this.silences.update((all) => [{ ...own, id: newId('silence'), by: this.desk.viewer() }, ...all]);
    this.desk.undoable(id ? 'The silence is saved' : 'It is quiet now', undo);
  }
  endSilence(id: string): void {
    const undo = keep(this.silences);
    this.silences.update((all) => all.map((own) => (own.id === id ? { ...own, to: new Date(this.clock.now()).toISOString() } : own)));
    this.desk.undoable('The silence is over', undo);
  }
  quieted(matchers: readonly Matcher[]): readonly Alert[] {
    return this.all().filter(({ labels }) => silenceFor(labels, [{ id: '', matchers, from: new Date(0).toISOString(), to: new Date(8.64e15).toISOString(), by: '', why: '' }], this.clock.now()));
  }

  saveContact(own: Contact): void {
    this.contacts.update((all) => (all.some(({ id }) => id === own.id) ? all.map((one) => (one.id === own.id ? own : one)) : [...all, own]));
    this.desk.say(`${own.name} is saved`);
  }
  /** Only when no route goes to them. */
  removeContact(id: string): void {
    const undo = keep(this.contacts);
    const name = this.contact(id)?.name;
    this.contacts.update((all) => all.filter((own) => own.id !== id));
    this.desk.undoable(`${name} is deleted`, undo);
  }
  /** A new route comes before the last, which takes whatever is left. */
  saveRoute(own: Route): void {
    this.routes.update((all) => (all.some(({ id }) => id === own.id) ? all.map((one) => (one.id === own.id ? own : one)) : [...all.slice(0, -1), own, ...all.slice(-1)]));
    this.desk.say('The route is saved');
  }
  removeRoute(id: string): void {
    const undo = keep(this.routes);
    this.routes.update((all) => all.filter((own) => own.id !== id));
    this.desk.undoable('The route is deleted', undo);
  }
  orderRoutes(ids: readonly string[]): void {
    const undo = keep(this.routes);
    this.routes.update((all) => [...ids.map((id) => all.find((own) => own.id === id)!), ...all.filter(({ id }) => !ids.includes(id))]);
    this.desk.undoable('The routes are in another order', undo);
  }
  readonly tab = linkedSignal(() => this.desk.place().tab ?? 'now');
}
