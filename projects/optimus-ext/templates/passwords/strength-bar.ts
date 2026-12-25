import { Component, computed, input } from '@angular/core';
import { strengthOf } from './strength';

const HUES = ['red', 'red', 'amber', 'lime', 'green'] as const;

/** How hard a password is to guess, in a bar and in words. */
@Component({
  selector: 'ox-passwords-strength',
  template: `
    <span class="bar" aria-hidden="true">@for (step of [0, 1, 2, 3, 4]; track step) { <i [class.on]="!!password() && step <= own().level"></i> }</span>
    <span class="text" role="status">@if (password()) { <strong>{{ own().name }}</strong><span>guessed {{ own().time }}</span> } @else { <span>No password yet</span> }</span>
  `,
  styles: `
    :host { display: grid; gap: 0.375rem; min-width: 0; }
    .bar { display: grid; grid-template-columns: repeat(5, 1fr); gap: 0.25rem; }
    i { height: 0.25rem; border-radius: 1rem; background: var(--p-content-border-color); transition: background var(--p-transition-duration, 0.2s); }
    i.on { background: var(--hue); }
    .text { display: flex; flex-wrap: wrap; gap: 0 0.5rem; color: var(--p-text-muted-color); font-size: 0.875rem; }
    strong { color: var(--p-text-color); font-weight: 500; }
    @media (prefers-reduced-motion: reduce) { i { transition: none; } }
  `,
  host: { '[style.--hue]': "'var(--p-' + hue() + '-500)'" },
})
export class StrengthBar {
  readonly password = input.required<string>();
  protected readonly own = computed(() => strengthOf(this.password()));
  protected readonly hue = computed(() => HUES[this.own().level]);
}
