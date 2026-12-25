import { Component, computed, inject, input } from '@angular/core';
import { accountOf } from './accounts';
import { Desk } from './desk';
import { sidesOf } from './entries';
import { LOOK } from './look';
import type { Entry } from './model';
import { money, shortDay } from './words';

/** One booking: which account it goes to on the left, and which on the right. */
@Component({
  selector: 'ox-ledger-entry',
  template: `
    @let own = entry();
    <table>
      <caption><span class="line"><span class="grow">{{ own.text }}</span><span class="muted number">{{ day(own.date) }}</span></span></caption>
      <thead><tr><th scope="col">Account</th><th scope="col" class="end">Debit</th><th scope="col" class="end">Credit</th></tr></thead>
      <tbody>
        @for (leg of own.legs; track $index) {
          <tr><td><button type="button" class="link" (click)="desk.show('books', leg.account)"><span class="muted number">{{ leg.account }}</span> {{ name(leg.account) }}</button></td><td class="end number">{{ leg.debit ? euros(leg.debit) : '' }}</td><td class="end number">{{ leg.credit ? euros(leg.credit) : '' }}</td></tr>
        } @empty { <tr><td colspan="3" class="muted">Nothing yet</td></tr> }
      </tbody>
      @if (own.legs.length > 2) { <tfoot><tr><td class="muted">Total</td><td class="end number">{{ euros(sides().debit) }}</td><td class="end number">{{ euros(sides().credit) }}</td></tr></tfoot> }
    </table>
  `,
  styles: [LOOK, `
    :host { display: block; font-size: 0.875rem; }
    table { width: 100%; border-collapse: collapse; }
    caption { padding-bottom: 0.375rem; font-weight: 500; text-align: start; }
    caption .line { align-items: baseline; }
    caption .muted { font-weight: 400; }
    th { padding: 0 0 0.25rem 0.75rem; color: var(--p-text-muted-color); font-size: 0.75rem; font-weight: 500; text-align: start; }
    th.end { text-align: end; }
    td { padding: 0.3125rem 0 0.3125rem 0.75rem; border-top: 1px solid var(--p-content-border-color); vertical-align: baseline; }
    :is(th, td):first-child { padding-inline-start: 0; }
    :is(th, td):not(:first-child) { width: 1%; }
    tfoot td { font-weight: 500; }
  `],
})
export class EntryView {
  protected readonly desk = inject(Desk);
  readonly entry = input.required<Entry>();
  protected readonly sides = computed(() => sidesOf(this.entry().legs));
  protected readonly euros = money;
  protected readonly day = shortDay;
  protected readonly name = (id: string): string => accountOf(id).name;
}
