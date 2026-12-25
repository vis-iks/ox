import { Component, computed, input } from '@angular/core';
import type { Facts } from './model';

const HUES = ['teal', 'indigo', 'slate', 'purple', 'sky'] as const;

/** Days until the last day of `MM/YY`; `null` when it is not such a date. */
export function daysToEnd(ends: string, from = new Date()): number | null {
  const [, month, year] = /^(\d\d)\s*\/\s*(?:20)?(\d\d)$/.exec(ends.trim()) ?? [];
  if (!month || Number(month) < 1 || Number(month) > 12) return null;
  return Math.floor((new Date(2000 + Number(year), Number(month), 1).getTime() - from.getTime()) / 86_400_000);
}

/** The card as you hold it, with its number covered until you show it. */
@Component({
  selector: 'ox-passwords-card',
  template: `
    <span class="top"><strong>{{ name() }}</strong><span>{{ facts().brand }}</span></span>
    <span class="chip"></span>
    <span class="number">@for (four of number(); track $index) { <span>{{ four }}</span> }</span>
    <span class="foot"><span>{{ facts().holder }}</span><span>{{ facts().ends }}</span></span>
  `,
  styles: `
    :host { display: grid; grid-template-rows: auto auto 1fr auto; gap: 0.5rem; box-sizing: border-box; width: min(20rem, 100%); aspect-ratio: 1.586; padding: 1.125rem 1.25rem; border-radius: var(--p-border-radius-xl, 0.75rem); background: linear-gradient(135deg, var(--from), var(--to)); color: #fff; font-size: 0.875rem; }
    .top, .foot, .number { display: flex; justify-content: space-between; gap: 0.75rem; min-width: 0; }
    .top > *, .foot > * { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .chip { width: 2.25rem; height: 1.625rem; margin-top: 0.25rem; border-radius: 0.25rem; background: linear-gradient(90deg, rgb(255 255 255 / 0.55) 48%, transparent 48% 52%, rgb(255 255 255 / 0.55) 52%); }
    .number { align-self: end; justify-content: flex-start; gap: 0.875rem; font: 500 1.125rem ui-monospace, 'SF Mono', Menlo, Consolas, monospace; }
  `,
  host: { 'aria-hidden': 'true', '[style.--from]': "'var(--p-' + hue() + '-600)'", '[style.--to]': "'var(--p-' + hue() + '-800)'" },
})
export class CardPicture {
  readonly name = input.required<string>();
  readonly facts = input.required<Facts>();
  readonly shown = input(false);
  protected readonly hue = computed(() => HUES[[...this.name()].reduce((all, sign) => all + sign.charCodeAt(0), 0) % HUES.length]);
  protected readonly number = computed(() => {
    const fours = (this.facts().number ?? '').replace(/\s/g, '').match(/.{1,4}/g) ?? [];
    return fours.map((four, at) => (this.shown() || at === fours.length - 1 ? four : '••••'));
  });
}
