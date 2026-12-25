import { Injectable, computed, inject, signal } from '@angular/core';
import { Clock } from './clock';
import { SENT } from './data-around';
import { Frame, keep } from './frame';
import type { Sent } from './model';
import { newId, now } from './words';

/** Why a link does not work any more, or `open` when it does. */
export type SentState = 'open' | 'over' | 'used' | 'off';
export const SENT_STATES = {
  open: { name: 'Open', severity: 'success' },
  over: { name: 'Ended', severity: 'secondary' },
  used: { name: 'Opened often enough', severity: 'secondary' },
  off: { name: 'Turned off', severity: 'warn' },
} as const;
export const stateOf = ({ off, ends, most, seen }: Sent, time: number): SentState => (off ? 'off' : Date.parse(ends) <= time ? 'over' : most !== null && seen >= most ? 'used' : 'open');

/**
 * What you sent by a link that ends by itself. The key belongs behind the `#` of the link: a browser never sends that
 * part to the server, so the server keeps something it cannot read. `seal.ts` shows how to lock a text.
 */
@Injectable()
export class Sending {
  private readonly frame = inject(Frame);
  private readonly clock = inject(Clock);
  readonly sent = signal<readonly Sent[]>(SENT);
  /** The form: a new one, or one that is there. */
  readonly editing = signal<Sent | 'new' | null>(null);
  /** The link that was just made. */
  readonly ready = signal<string | null>(null);
  readonly open = computed(() => this.sent().filter((own) => stateOf(own, this.clock.now()) === 'open'));

  get(id: string | null | undefined): Sent | undefined {
    return this.sent().find((own) => own.id === id);
  }
  state(own: Sent): SentState {
    return stateOf(own, this.clock.now());
  }
  link({ id }: Sent): string {
    return `https://send.latchkey.example/${id}#example-key`;
  }
  save(own: Omit<Sent, 'id' | 'made' | 'seen' | 'off'>, id?: string): string {
    const undo = keep(this.sent);
    if (id) {
      this.sent.update((all) => all.map((old) => (old.id === id ? { ...old, ...own } : old)));
      this.frame.undoable(`${own.name} is saved`, undo);
      return id;
    }
    const made = newId('send');
    this.sent.update((all) => [{ ...own, id: made, made: now(), seen: 0, off: false }, ...all]);
    return made;
  }
  turn(id: string, off: boolean): void {
    const undo = keep(this.sent);
    this.sent.update((all) => all.map((own) => (own.id === id ? { ...own, off } : own)));
    this.frame.undoable(off ? 'Nobody can open the link now' : 'The link works again', undo);
  }
  remove(id: string): void {
    const undo = keep(this.sent);
    const name = this.get(id)?.name;
    this.sent.update((all) => all.filter((own) => own.id !== id));
    this.frame.undoable(`${name} is gone, and its link too`, undo);
  }
  /** The receiver looks at it: that is one time less. */
  see(id: string): void {
    this.sent.update((all) => all.map((own) => (own.id === id ? { ...own, seen: own.seen + 1 } : own)));
  }
}
