import { Component, computed, input } from '@angular/core';

/** Whether a sign is a letter, a digit or something else. */
export const kindOf = (sign: string): 'letter' | 'digit' | 'sign' => (/\d/.test(sign) ? 'digit' : /\p{L}/u.test(sign) ? 'letter' : 'sign');

/** A password with its digits and signs in a colour of their own, so an O is no 0 and an l is no 1. */
@Component({
  selector: 'ox-passwords-letters',
  template: `@for (part of parts(); track $index) { <span [class]="part.kind">{{ part.text }}</span> }`,
  styles: `
    :host { font-family: ui-monospace, 'SF Mono', Menlo, Consolas, monospace; font-variant-ligatures: none; font-feature-settings: 'zero'; overflow-wrap: anywhere; white-space: pre-wrap; }
    .digit { color: color-mix(in srgb, var(--p-sky-500) 70%, var(--p-text-color)); }
    .sign { color: color-mix(in srgb, var(--p-orange-500) 75%, var(--p-text-color)); }
  `,
})
export class Letters {
  readonly text = input.required<string>();
  /** Signs of the same kind stay together: a screen reader does not have to stop at each. */
  protected readonly parts = computed(() => {
    const parts: { text: string; kind: string }[] = [];
    for (const sign of this.text()) {
      const kind = kindOf(sign);
      if (parts.at(-1)?.kind === kind) parts.at(-1)!.text += sign;
      else parts.push({ text: sign, kind });
    }
    return parts;
  });
}
