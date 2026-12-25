import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { type AmountSplit, OxAmountSplit, OxAmountSplitParty, settleUp, splitAmount } from 'optimus-ext/amount-split';

const PEOPLE = [{ id: 'ada', name: 'Ada Blom' }, { id: 'ben', name: 'Ben Osei' }, { id: 'cas', name: 'Cas Rivera' }];

/**
 * Basic
 * A bill between three. The cent that is left over goes to one of them, so the parts always add up.
 */
@Component({
  selector: 'ox-demo-amount-split-basic',
  imports: [FormsModule, InputNumber, OxAmountSplit],
  styles: `:host { display: grid; gap: 1rem; max-width: 26rem; }`,
  template: `
    <p-inputnumber mode="currency" currency="EUR" ariaLabel="Amount" [ngModel]="amount()" (ngModelChange)="amount.set($event ?? 0)" />
    <ox-amount-split currency="EUR" [amount]="amount()" [parties]="people" [(ngModel)]="split" />
  `,
})
export class AmountSplitBasicDemo {
  readonly people = PEOPLE;
  readonly amount = signal(86.5);
  readonly split = signal<AmountSplit>({ way: 'even', parts: { ada: 1, ben: 1, cas: 1 } });
}

/**
 * Template
 * A commission by shares. `oxAmountSplitParty` draws who takes a part, and `offered` leaves out the ways that make no sense here.
 */
@Component({
  selector: 'ox-demo-amount-split-template',
  imports: [FormsModule, OxAmountSplit, OxAmountSplitParty],
  styles: `:host { display: block; max-width: 28rem; } small { display: block; color: var(--p-text-muted-color); }`,
  template: `
    <ox-amount-split currency="EUR" [amount]="2400" [parties]="team" [offered]="['shares', 'amounts']" [(ngModel)]="split">
      <ng-template oxAmountSplitParty let-party><span>{{ party.name }}<small>{{ jobs[party.id] }}</small></span></ng-template>
    </ox-amount-split>
  `,
})
export class AmountSplitTemplateDemo {
  readonly team = PEOPLE;
  readonly jobs: Readonly<Record<string, string>> = { ada: 'Found the customer', ben: 'Made the offer', cas: 'Closed the deal' };
  readonly split = signal<AmountSplit>({ way: 'shares', parts: { ada: 1, ben: 2, cas: 3 } });
}

/**
 * Who pays whom
 * `splitAmount` says what everybody takes of each bill, and `settleUp` how to settle all of them with as few payments as it can.
 */
@Component({
  selector: 'ox-demo-amount-split-settle',
  template: `<ul>@for (one of payments(); track $index) { <li>{{ name(one.from) }} pays {{ name(one.to) }} €{{ one.amount.toFixed(2) }}</li> }</ul>`,
})
export class AmountSplitSettleDemo {
  private readonly bills = [{ by: 'ada', amount: 120 }, { by: 'ben', amount: 30 }];
  readonly payments = computed(() => {
    const balance: Record<string, number> = { ada: 0, ben: 0, cas: 0 };
    for (const { by, amount } of this.bills) {
      balance[by] += amount;
      for (const [id, part] of Object.entries(splitAmount(amount, { way: 'even', parts: { ada: 1, ben: 1, cas: 1 } }))) balance[id] -= part;
    }
    return settleUp(balance);
  });

  name(id: string): string {
    return PEOPLE.find((one) => one.id === id)!.name;
  }
}
