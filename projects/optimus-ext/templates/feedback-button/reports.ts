import { Injectable, computed, inject, signal } from '@angular/core';
import { HELP, PEOPLE, RECEIVED, STATES, TEAM_YOU, YOU } from './data';
import { Desk } from './desk';
import { mostLike } from './likeness';
import type { Person, Received, State, StateId } from './model';
import type { FeedbackApi, KindId } from './widget/model';
import { newId } from './widget/words';

export const stateOf = (id: StateId): State => STATES.find((own) => own.id === id)!;
export const personOf = (id: string): Person => PEOPLE.find((own) => own.id === id) ?? { id, name: 'Somebody', team: false };
const textOf = ({ title, answers }: Received): string => `${title} ${Object.values(answers).filter((own) => typeof own === 'string').join(' ')}`;
const OPEN: readonly StateId[] = ['new', 'looking', 'planned', 'busy'];

/** All that came in. The team reads and changes it; `api` is the side of the visitor. Your server goes here. */
@Injectable()
export class Reports {
  private readonly desk = inject(Desk);
  readonly all = signal<readonly Received[]>(RECEIVED);
  readonly view = signal<'list' | 'board'>('list');
  readonly words = signal('');
  readonly kinds = signal<readonly KindId[]>([]);
  readonly who = signal<string | null>(null);
  readonly closed = signal(false);

  readonly unread = computed(() => this.all().filter(({ unread }) => unread).length);
  readonly filtered = computed(() => !!this.words().trim() || !!this.kinds().length || !!this.who());
  /** Those that fit what you look for, the newest first. A double is under the one it doubles. */
  readonly shown = computed(() => {
    const words = this.words().toLowerCase().split(/\s+/).filter(Boolean);
    return this.all().filter((own) => {
      const text = `${own.number} ${textOf(own)} ${personOf(own.by).name}`.toLowerCase();
      return !own.doubleOf && (!this.kinds().length || this.kinds().includes(own.kind)) && (!this.who() || (this.who() === 'none' ? !own.who : own.who === this.who())) && words.every((word) => text.includes(word));
    }).sort((a, b) => b.at.localeCompare(a.at));
  });
  /** In the list what is done is out of the way, unless you look for it. */
  readonly listed = computed(() => (this.closed() || this.words().trim() ? this.shown() : this.shown().filter(({ state }) => OPEN.includes(state))));
  readonly put = computed(() => this.shown().length - this.shown().filter(({ state }) => OPEN.includes(state)).length);

  one(id: string | null | undefined): Received | undefined {
    return this.all().find((own) => own.id === id);
  }
  doubles(id: string): readonly Received[] {
    return this.all().filter(({ doubleOf }) => doubleOf === id);
  }
  /** Everybody who asked for it, voted for it or sent a double. */
  wanted(own: Received): readonly string[] {
    return [...new Set([own.by, ...own.votes, ...this.doubles(own.id).flatMap(({ by, votes }) => [by, ...votes])])];
  }
  /** Others that may say the same. */
  alike(own: Received): readonly Received[] {
    return mostLike(own.title, this.all().filter(({ id, kind, doubleOf, state }) => id !== own.id && kind === own.kind && !doubleOf && OPEN.includes(state)), textOf).slice(0, 3);
  }

  private change(ids: readonly string[], change: (own: Received) => Received): void {
    this.all.update((all) => all.map((own) => (ids.includes(own.id) ? change(own) : own)));
  }
  private undoable(text: string, run: () => void): void {
    const were = this.all();
    run();
    this.desk.undoable(text, () => this.all.set(were));
  }
  read(id: string): void {
    if (this.one(id)?.unread) this.change([id], (own) => ({ ...own, unread: false }));
  }
  /** Those who sent it, or a double of it, see the new state. */
  move(id: string, state: StateId): void {
    if (this.one(id)?.state === state) return;
    this.undoable(`Number ${this.one(id)!.number} is now “${stateOf(state).name}”`, () => this.change([id, ...this.doubles(id).map((own) => own.id)], (own) => ({ ...own, state, news: true, unread: false })));
  }
  give(id: string, who: string | null): void {
    this.undoable(who ? `${personOf(who).name} looks after it` : 'Nobody looks after it now', () => this.change([id], (own) => ({ ...own, who })));
  }
  say(id: string, text: string, inside: boolean): void {
    this.change([id], (own) => ({ ...own, news: own.news || !inside, state: own.state === 'new' && !inside ? 'looking' : own.state, who: own.who ?? TEAM_YOU, talk: [...own.talk, { id: newId('said'), by: TEAM_YOU, at: new Date().toISOString(), text, inside }] }));
  }
  /** One goes under the other. Its votes count there, and its sender hears what happens. */
  merge(id: string, into: string): void {
    const target = this.one(into)!;
    this.undoable(`Number ${this.one(id)!.number} is under number ${target.number} now`, () => {
      this.change([id, ...this.doubles(id).map((own) => own.id)], (own) => ({ ...own, doubleOf: into, state: target.state, unread: false, news: own.state !== target.state || own.news }));
      if (this.desk.place().report === id) this.desk.show('reports', into);
    });
  }
  split(id: string): void {
    this.undoable(`Number ${this.one(id)!.number} stands on its own again`, () => this.change([id], (own) => ({ ...own, doubleOf: null })));
  }

  /** What the button asks and sends, for the one who is signed in. */
  readonly api: FeedbackApi = {
    send: async (report) => {
      await new Promise((resolve) => setTimeout(resolve, 700));
      if (this.desk.failing()) throw new Error('The server does not answer.');
      if (!navigator.onLine) throw new Error('There is no connection.');
      const number = Math.max(...this.all().map((own) => own.number)) + 1;
      const id = `r${number}`;
      this.all.update((all) => [...all, { ...report, id, number, by: YOU, at: new Date().toISOString(), state: 'new', who: null, votes: [], talk: [], doubleOf: null, unread: true, news: false }]);
      return { id, number };
    },
    mine: computed(() => this.all().filter(({ by }) => by === YOU).sort((a, b) => b.at.localeCompare(a.at)).map((own) => {
      const { told, tone } = stateOf(own.state);
      // What is said at the one it doubles counts for this one too.
      const talk = [...own.talk, ...(this.one(own.doubleOf)?.talk.filter(({ by }) => personOf(by).team) ?? [])].filter(({ inside }) => !inside);
      return { id: own.id, number: own.number, kind: own.kind, title: own.title, at: own.at, news: own.news, state: { name: told, tone }, talk: talk.map(({ id, by, at, text }) => ({ id, by: personOf(by).name, mine: by === YOU, at, text })) };
    })),
    seen: (id) => this.change([id], (own) => ({ ...own, news: false })),
    answer: (id, text) => this.change([id], (own) => ({ ...own, unread: true, talk: [...own.talk, { id: newId('said'), by: YOU, at: new Date().toISOString(), text }] })),
    ideas: (words) => mostLike(words, this.all().filter(({ kind, doubleOf, state }) => kind === 'idea' && !doubleOf && OPEN.includes(state)), textOf).map((own) => ({ id: own.id, title: own.title, text: String(own.answers['why'] ?? ''), votes: this.wanted(own).length, voted: own.votes.includes(YOU), state: stateOf(own.state).told })),
    vote: (id) => this.change([id], (own) => ({ ...own, votes: own.votes.includes(YOU) ? own.votes.filter((who) => who !== YOU) : [...own.votes, YOU] })),
    help: (words) => mostLike(words, HELP, ({ title, text }) => `${title} ${text}`),
  };
}
