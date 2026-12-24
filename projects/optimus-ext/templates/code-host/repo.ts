import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { hoursAgo } from './data-code';
import { PEOPLE } from './data-people';
import type { Person, Place, Tab } from './model';

export type MemberRole = 'Admin' | 'Write' | 'Read';
/** Something that happened and that you may want to know. */
export interface Notice {
  readonly id: string;
  readonly author: string;
  readonly at: string;
  readonly title: string;
  readonly body: string;
  readonly icon: string;
  readonly read: boolean;
  readonly place: Place;
}
const notice = (id: string, author: string, hours: number, icon: string, title: string, body: string, place: Place, read = false): Notice => ({ id, author, at: hoursAgo(hours), icon: `pi pi-${icon}`, title, body, place, read });
const NOTICES: readonly Notice[] = [
  notice('n1', 'mei', 3, 'eye', 'Mei asks you for a review', 'Keep the search in view #58', { tab: 'pulls', topic: 58 }),
  notice('n2', 'mei', 3, 'times-circle', 'The unit tests failed', 'On sticky-search, for #58', { tab: 'pulls', topic: 58, view: 'checks' }),
  notice('n3', 'iris', 9, 'at', 'Iris opened a bug in the list', 'Arrow keys jump two places in the list #62', { tab: 'issues', topic: 62 }),
  notice('n4', 'ada', 26, 'at', 'Ada asks which width you keep', 'The panel as a sheet at the bottom of a phone #60', { tab: 'pulls', topic: 60 }),
  notice('n5', 'noor', 28, 'comments', 'Noor answered in #59', 'Measured on my laptop: from 41 ms to 6 ms per frame.', { tab: 'pulls', topic: 59 }, true),
  notice('n6', 'bo', 149, 'tag', 'Version 1.4.0 is out', 'Routes and a panel that folds', { tab: 'code', view: 'releases' }, true),
];

/** The repository itself, where you are in it, and what the page tells you. Your API and your router go here. */
@Injectable()
export class Repo {
  readonly people = PEOPLE;
  readonly owner = 'canal-street';
  readonly name = signal('town-map');
  readonly about = signal('A map of your town with places, routes and a search box, in one small package.');
  readonly topics = signal<readonly string[]>(['map', 'typescript', 'canvas', 'accessible']);
  readonly secret = signal(false);
  readonly deleted = signal(false);
  /** Who may do what. */
  readonly members = signal<readonly { readonly id: string; readonly role: MemberRole }[]>([{ id: 'robin', role: 'Admin' }, { id: 'bo', role: 'Admin' }, { id: 'ada', role: 'Write' }, { id: 'mei', role: 'Write' }, { id: 'noor', role: 'Write' }, { id: 'jules', role: 'Write' }, { id: 'iris', role: 'Read' }]);
  /** What a pull request needs before it can be merged. */
  readonly rules = signal({ reviews: 1, checks: true, tidy: false });

  readonly starred = signal(false);
  readonly stars = computed(() => 1284 + Number(this.starred()));
  readonly watching = signal<'all' | 'mine' | 'none'>('mine');
  readonly watchers = computed(() => 41 + Number(this.watching() === 'all'));
  readonly forked = signal(false);
  readonly forks = computed(() => 96 + Number(this.forked()));

  readonly place = signal<Place>({ tab: 'code' });
  readonly notices = signal<readonly Notice[]>(NOTICES);
  /** What was typed and not sent yet, by where it was typed. It is there when you come back. */
  readonly drafts = new Map<string, string>();
  /** The line at the bottom: what just happened, and a way back. */
  readonly message = signal<{ readonly text: string; readonly undo?: () => void } | null>(null);
  private readonly timers = new Set<ReturnType<typeof setTimeout>>();
  private hiding: ReturnType<typeof setTimeout> | undefined;
  private made = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.hiding);
      this.timers.forEach(clearTimeout);
    });
  }

  go(place: Place): void {
    this.place.set(place);
  }
  show(tab: Tab): void {
    this.go({ tab });
  }
  person(id: string): Person {
    return PEOPLE.find((person) => person.id === id) ?? { id, name: id, role: '' };
  }

  say(text: string, undo?: () => void): void {
    clearTimeout(this.hiding);
    this.message.set({ text, undo });
    this.hold(false);
  }
  /** Keeps the message while the pointer or the focus is on it. */
  hold(on: boolean): void {
    clearTimeout(this.hiding);
    if (!on) this.hiding = setTimeout(() => this.message.set(null), 7000);
  }
  notify(author: string, icon: string, title: string, body: string, place: Place): void {
    this.notices.update((all) => [notice(`own${++this.made}`, author, 0, icon, title, body, place), ...all]);
  }
  read(ids?: readonly string[], read = true): void {
    this.notices.update((all) => all.map((own) => (!ids || ids.includes(own.id) ? { ...own, read } : own)));
  }

  /** Does something after a while, as a server would; not any more when the page is gone. */
  later(ms: number, run: () => void): void {
    const timer = setTimeout(() => {
      this.timers.delete(timer);
      run();
    }, ms);
    this.timers.add(timer);
  }
  /** The time a server takes to answer. */
  wait(ms = 500): Promise<void> {
    return new Promise((done) => this.later(ms, done));
  }
}
