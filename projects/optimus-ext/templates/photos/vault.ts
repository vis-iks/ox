import { Injectable, effect, inject, signal } from '@angular/core';
import { Desk } from './desk';

/** The locked folder: closed until you give the code, and closed again when you leave. */
@Injectable()
export class Vault {
  private readonly desk = inject(Desk);
  /** Keep this on your server. It is here because this is an example. */
  readonly code = signal('2580');
  readonly open = signal(false);
  readonly tries = signal(0);

  constructor() {
    effect(() => { if (this.desk.place().page !== 'locked') { this.open.set(false); this.tries.set(0); } });
  }
  try(code: string): boolean {
    const right = code === this.code();
    this.open.set(right);
    this.tries.update((many) => (right ? 0 : many + 1));
    return right;
  }
  change(code: string): void {
    this.code.set(code);
    this.desk.say('New code saved');
  }
}
