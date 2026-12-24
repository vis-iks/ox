import { DestroyRef, Injectable, inject } from '@angular/core';

/** Timers that stop with the page. */
@Injectable()
export class Timers {
  private readonly running = new Set<ReturnType<typeof setTimeout>>();

  constructor() {
    inject(DestroyRef).onDestroy(() => this.running.forEach(clearTimeout));
  }

  after(ms: number, run: () => void): () => void {
    const timer = setTimeout(() => {
      this.running.delete(timer);
      run();
    }, ms);
    this.running.add(timer);
    return () => {
      clearTimeout(timer);
      this.running.delete(timer);
    };
  }
}
