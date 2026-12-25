import { Injectable, signal } from '@angular/core';

/** How often the texts are looked at again, in ms. */
const EVERY = 15_000;

/** One clock for every `ox-time-ago` of the page; it stands still while there are none. */
@Injectable({ providedIn: 'root' })
export class TimeAgoClock {
  private readonly ticks = signal(0);
  private readonly readers = signal(0);
  private readonly timer = signal<ReturnType<typeof setInterval> | undefined>(undefined);

  /** The time now. Whoever reads it in a `computed` is asked again at the next tick. */
  now(): number {
    this.ticks();
    return Date.now();
  }
  /** Keeps the clock going until the returned function is called. */
  join(): () => void {
    this.readers.update((own) => own + 1);
    if (this.readers() === 1) this.timer.set(setInterval(() => this.ticks.update((ticks) => ticks + 1), EVERY));
    return () => {
      this.readers.update((own) => own - 1);
      if (this.readers() === 0) clearInterval(this.timer());
    };
  }
}
