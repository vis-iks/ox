import { DestroyRef, Injectable, inject, signal } from '@angular/core';

/** The time, once a second: the codes, the lock and what counts down all look at this one clock. */
@Injectable()
export class Clock {
  private readonly time = signal(Date.now());
  readonly now = this.time.asReadonly();

  constructor() {
    const ticking = setInterval(() => this.time.set(Date.now()), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(ticking));
  }
}
