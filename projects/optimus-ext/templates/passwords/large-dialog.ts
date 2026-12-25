import { Component, computed, inject } from '@angular/core';
import { DIALOG } from './dialog';
import { Frame } from './frame';
import { kindOf } from './letters';
import { LOOK } from './look';

const SIGNS: Readonly<Record<string, string>> = { '!': 'exclamation mark', '@': 'at', '#': 'hash', $: 'dollar', '%': 'per cent', '^': 'caret', '&': 'and', '*': 'star', '?': 'question mark', '-': 'dash', _: 'underscore', '+': 'plus', '=': 'equals', '.': 'dot', ',': 'comma', ';': 'semicolon', ':': 'colon', '/': 'slash', '~': 'tilde', '<': 'less than', '>': 'greater than', ' ': 'space', '|': 'bar', '\\': 'backslash', '(': 'open bracket', ')': 'close bracket', "'": 'quote', '"': 'double quote' };
/** How you say it on the phone. */
export const spoken = (sign: string): string => SIGNS[sign] ?? (kindOf(sign) === 'letter' && sign !== sign.toLowerCase() ? `capital ${sign}` : sign);

/** A password with every sign in a box of its own, to read out or to type over on another device. */
@Component({
  selector: 'ox-passwords-large',
  imports: [DIALOG],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="frame.large()?.title ?? ''" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(46rem, calc(100vw - 2rem))' }" [visible]="!!frame.large()" (visibleChange)="frame.large.set(null)">
      <ol>@for (own of signs(); track $index) { <li [class]="own.kind"><span class="big" aria-hidden="true">{{ own.sign }}</span><span class="hidden">{{ own.spoken }}</span><span class="at" aria-hidden="true">{{ $index + 1 }}</span></li> }</ol>
    </p-dialog>
  `,
  styles: [LOOK, `
    ol { display: grid; grid-template-columns: repeat(auto-fill, minmax(3rem, 1fr)); gap: 0.375rem; }
    li { display: grid; justify-items: center; gap: 0.125rem; padding: 0.5rem 0.25rem 0.25rem; border-radius: var(--p-content-border-radius); background: var(--p-content-hover-background); }
    .big { min-height: 2.5rem; font: 500 2rem/2.5rem ui-monospace, 'SF Mono', Menlo, Consolas, monospace; font-feature-settings: 'zero'; white-space: pre; }
    .digit .big { color: color-mix(in srgb, var(--p-sky-500) 70%, var(--p-text-color)); }
    .sign .big { color: color-mix(in srgb, var(--p-orange-500) 75%, var(--p-text-color)); }
    .at { color: var(--p-text-muted-color); font-size: 0.75rem; }
  `],
})
export class LargeDialog {
  protected readonly frame = inject(Frame);
  protected readonly signs = computed(() => [...(this.frame.large()?.text ?? '')].map((sign) => ({ sign: sign === ' ' ? '␣' : sign, spoken: spoken(sign), kind: kindOf(sign) })));
}
