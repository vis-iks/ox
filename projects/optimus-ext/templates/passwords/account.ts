import { Injectable, inject, signal } from '@angular/core';
import { DEVICES, KNOCKING } from './data-around';
import { lettersOf } from './codes';
import { Frame, keep } from './frame';
import { Lock } from './lock';
import type { Device, Match } from './model';
import { count, newId, now } from './words';

export interface SecurityKey {
  readonly id: string;
  readonly name: string;
  readonly made: string;
}

/** You, where you are signed in, and what signing in takes. */
@Injectable()
export class Account {
  private readonly frame = inject(Frame);
  private readonly lock = inject(Lock);
  readonly name = signal('Mila Verhoeven');
  readonly email = signal('mila.verhoeven@postduif.example');
  readonly devices = signal<readonly Device[]>(DEVICES);
  /** A device that wants in and shows the same words as this page, when it is yours. */
  readonly knocking = signal<Device | null>(KNOCKING);
  readonly words = 'maple violin harbor candle';

  readonly keys = signal<readonly SecurityKey[]>([{ id: 'blue', name: 'Blue key on my key ring', made: DEVICES[3].seen }]);
  /** Opens the account when you lost everything else. */
  readonly recovery = signal('EXAMPLE1 EXAMPLE2 EXAMPLE3 EXAMPLE4');

  /** How a new address is compared with the page you are on. */
  readonly match = signal<Match>('domain');
  readonly pictures = signal(true);

  answer(yes: boolean): void {
    const undo = keep(this.devices, this.knocking);
    const device = this.knocking()!;
    if (yes) this.devices.update((all) => [...all, { ...device, seen: now() }]);
    this.knocking.set(null);
    this.frame.undoable(yes ? `${device.name} is signed in` : `${device.name} did not get in. Was it not you? Change your main password`, undo);
  }
  signOut(ids: readonly string[]): void {
    const undo = keep(this.devices);
    const gone = this.devices().filter(({ id }) => ids.includes(id));
    this.devices.update((all) => all.filter((own) => !gone.includes(own)));
    this.frame.undoable(gone.length === 1 ? `${gone[0].name} is signed out` : `${count(gone.length, 'device')} signed out`, undo);
  }

  /** A secret for your authenticator app, from the browser's own chance. */
  newSecret(): string {
    return lettersOf(crypto.getRandomValues(new Uint8Array(20)));
  }
  appOff(): void {
    const undo = keep(this.lock.steps);
    this.lock.steps.set(null);
    this.frame.undoable('Signing in no longer asks for a code', undo);
  }
  addKey(name: string): void {
    const undo = keep(this.keys);
    this.keys.update((all) => [...all, { id: newId('key'), name, made: now() }]);
    this.frame.undoable(`${name} can open your account`, undo);
  }
  removeKey(own: SecurityKey): void {
    const undo = keep(this.keys);
    this.keys.update((all) => all.filter(({ id }) => id !== own.id));
    this.frame.undoable(`${own.name} does not open your account any more`, undo);
  }
}
