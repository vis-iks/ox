import { DestroyRef, Injectable, inject } from '@angular/core';

/** Timers that stop with the page. */
@Injectable()
export class Timers {
  private readonly stops = new Set<() => void>();

  constructor() {
    inject(DestroyRef).onDestroy(() => [...this.stops].forEach((stop) => stop()));
  }

  after(ms: number, run: () => void): () => void {
    const timer = setTimeout(() => {
      this.stops.delete(stop);
      run();
    }, ms);
    const stop = (): void => {
      clearTimeout(timer);
      this.stops.delete(stop);
    };
    this.stops.add(stop);
    return stop;
  }

  every(ms: number, run: () => void): () => void {
    const timer = setInterval(run, ms);
    const stop = (): void => {
      clearInterval(timer);
      this.stops.delete(stop);
    };
    this.stops.add(stop);
    return stop;
  }
}
