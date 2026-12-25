import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { Clock } from './clock';
import { HELP } from './data-around';
import { Frame, keep } from './frame';
import type { Help } from './model';
import { DAY, count, firstName, newId, now } from './words';

/** When somebody who asked gets in, unless they are refused before that. */
export const opensAt = ({ asked, days }: Help): string => new Date(Date.parse(asked ?? now()) + days * DAY).toISOString();

/** Who can get into whose vault when something happens, and how long that takes. */
@Injectable()
export class Helping {
  private readonly frame = inject(Frame);
  private readonly clock = inject(Clock);
  readonly all = signal<readonly Help[]>(HELP);
  /** The form: somebody new, or somebody who is there. */
  readonly editing = signal<Help | 'new' | null>(null);
  readonly mine = computed(() => this.all().filter(({ way }) => way === 'out'));
  readonly theirs = computed(() => this.all().filter(({ way }) => way === 'in'));
  readonly asking = computed(() => this.mine().filter(({ state }) => state === 'asked'));

  constructor() {
    // The time does the rest: whoever waited long enough is in. Your server decides this, not the page.
    effect(() => {
      const late = this.all().filter((own) => own.state === 'asked' && Date.parse(opensAt(own)) <= this.clock.now());
      if (late.length) untracked(() => this.all.update((all) => all.map((own) => (late.includes(own) ? { ...own, state: 'given' } : own))));
    });
  }

  private set(id: string, patch: Partial<Help>, text: string): void {
    const undo = keep(this.all);
    this.all.update((all) => all.map((own) => (own.id === id ? { ...own, ...patch } : own)));
    this.frame.undoable(text, undo);
  }
  save(own: Pick<Help, 'name' | 'email' | 'right' | 'days'>, id?: string): void {
    if (id) return this.set(id, own, `${own.name} is saved`);
    const undo = keep(this.all);
    this.all.update((all) => [...all, { ...own, id: newId('help'), way: 'out', state: 'invited', asked: null }]);
    this.frame.undoable(`Invited ${own.email}`, undo);
  }
  refuse(own: Help): void {
    this.set(own.id, { state: 'ready', asked: null }, `${firstName(own.name)} does not get in. They can ask again`);
  }
  allow(own: Help): void {
    this.set(own.id, { state: 'given' }, `${firstName(own.name)} can open your vault now`);
  }
  takeBack(own: Help): void {
    this.set(own.id, { state: 'ready', asked: null }, own.way === 'out' ? `${firstName(own.name)} cannot open your vault any more` : `You left the vault of ${firstName(own.name)}`);
  }
  ask(own: Help): void {
    this.set(own.id, { state: 'asked', asked: now() }, `Asked ${firstName(own.name)}. Without an answer it opens in ${count(own.days, 'day')}`);
  }
  remove(own: Help): void {
    const undo = keep(this.all);
    this.all.update((all) => all.filter(({ id }) => id !== own.id));
    this.frame.undoable(own.way === 'out' ? `${firstName(own.name)} cannot help you any more` : `You cannot help ${firstName(own.name)} any more`, undo);
  }
}
