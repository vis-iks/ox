import { Component, input } from '@angular/core';
import type { Ride } from './data';
import { LOOK } from './look';
import { euro } from './money';

/** What a ride cost, line by line, with the tip and how it was paid. */
@Component({
  selector: 'ox-ride-receipt',
  template: `
    @let it = ride();
    <dl>
      @for (line of it.price.lines; track line.label) { <dt>{{ line.label }}</dt><dd>{{ euro(line.amount) }}</dd> }
      @if (it.tip) { <dt>Tip</dt><dd>{{ euro(it.tip) }}</dd> }
      <dt class="total">Total</dt><dd class="total">{{ euro(it.price.total + it.tip) }}</dd>
    </dl>
    <span class="muted">Paid with {{ it.pay.toLowerCase() }}</span>
  `,
  styles: [LOOK, `
    :host { gap: 0.5rem; }
    dl { display: grid; grid-template-columns: 1fr auto; gap: 0.375rem 1rem; margin: 0; }
    dt { color: var(--p-text-muted-color); }
    dd { margin: 0; text-align: end; font-variant-numeric: tabular-nums; }
    .total { margin-top: 0.25rem; padding-top: 0.5rem; border-top: 1px solid var(--p-content-border-color); color: var(--p-text-color); font-weight: 600; }
    dt.total { margin-inline-end: -1rem; }
  `],
})
export class Receipt {
  readonly ride = input.required<Ride>();
  protected readonly euro = euro;
}
