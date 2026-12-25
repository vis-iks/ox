import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { OxProgressRing } from 'optimus-ext/progress-ring';
import { Clock } from './clock';
import { codeAt, halves, readKey } from './codes';

/** A code that changes, with the seconds it still lasts, and the next one when that is near. */
@Component({
  selector: 'ox-passwords-code',
  imports: [OxProgressRing],
  template: `
    @if (key(); as own) {
      <span class="code" [class.last]="left() <= 5">{{ code() }}</span>
      <ox-progress-ring label="Seconds that this code lasts" [value]="left()" [max]="own.period" [doneSeverity]="null" [severity]="left() <= 5 ? 'warn' : 'primary'" [valueText]="left() + ' seconds'" [showValue]="false">{{ left() }}</ox-progress-ring>
      @if (left() <= 5) { <span class="next">then <span class="code">{{ next() }}</span></span> }
    } @else { <span class="none">This key is not one a site gives</span> }
  `,
  styles: `
    :host { display: inline-flex; align-items: center; gap: 0.625rem; min-width: 0; --p-oxprogressring-normal-size: 1.875rem; }
    .code { font-family: ui-monospace, 'SF Mono', Menlo, Consolas, monospace; font-variant-numeric: tabular-nums; white-space: pre; }
    :host > .code { min-width: 7ch; font-size: 1.25rem; font-weight: 500; letter-spacing: 0.02em; }
    .last { color: color-mix(in srgb, var(--p-orange-500) 75%, var(--p-text-color)); }
    .next, .none { color: var(--p-text-muted-color); font-size: 0.875rem; }
    ox-progress-ring { font-variant-numeric: tabular-nums; }
  `,
})
export class CodeView {
  private readonly clock = inject(Clock);
  readonly secret = input.required<string>();
  protected readonly key = computed(() => readKey(this.secret()));
  protected readonly left = computed(() => this.period() - (Math.floor(this.clock.now() / 1000) % this.period()));
  private readonly period = computed(() => this.key()?.period ?? 30);
  private readonly step = computed(() => Math.floor(this.clock.now() / 1000 / this.period()));
  protected readonly code = signal('');
  protected readonly next = signal('');

  constructor() {
    // The browser answers a moment later; an answer for a code that is over does not count any more.
    effect((onCleanup) => {
      const [key, time] = [this.key(), this.step() * this.period() * 1000];
      let over = false;
      onCleanup(() => (over = true));
      if (!key) return;
      void Promise.all([codeAt(key, time), codeAt(key, time + key.period * 1000)]).then(([code, next]) => {
        if (over) return;
        this.code.set(halves(code));
        this.next.set(halves(next));
      });
    });
  }
}
