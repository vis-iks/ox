import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { copyText } from 'optimus-ext/copy-field';
import { Clock } from './clock';
import { Frame } from './frame';

/** What you copied, and when it leaves the clipboard again. */
@Injectable()
export class Clip {
  private readonly clock = inject(Clock);
  private readonly frame = inject(Frame);
  /** Seconds that something secret stays on the clipboard; 0 is until you copy something else. */
  readonly after = signal(30);
  private readonly held = signal<{ readonly what: string; readonly until: number } | null>(null);
  /** What is on it now, and for how long. */
  readonly now = computed(() => {
    const held = this.held();
    const left = held ? Math.ceil((held.until - this.clock.now()) / 1000) : 0;
    return held && left > 0 ? { what: held.what, left } : null;
  });

  constructor() {
    effect(() => {
      if (this.held() && !this.now()) untracked(() => void this.clear());
    });
  }

  /** Copies something. With `secret` it does not stay. */
  async copy(text: string, what: string, secret = false): Promise<boolean> {
    const after = secret ? this.after() : 0;
    const done = await copyText(text);
    this.held.set(done && after ? { what, until: Date.now() + after * 1000 } : null);
    this.frame.say(done ? `${what} is copied${after ? `. It leaves the clipboard in ${after} seconds` : ''}` : 'The browser does not allow copying');
    return done;
  }
  /** Empties the clipboard, if something secret of ours is on it. The browser refuses while you are in another window; then it stays. */
  async clear(): Promise<void> {
    if (!this.held()) return;
    this.held.set(null);
    await copyText('');
  }
}
