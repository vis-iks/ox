import { CurrencyPipe } from '@angular/common';
import { Component, ElementRef, Injector, afterNextRender, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { TableModule } from '@openng/optimus-ui/table';

interface LedgerLine {
  readonly id: number;
  readonly text: string;
  readonly account: string | null;
  readonly quantity: number | null;
  readonly price: number | null;
  readonly vat: number;
}

/** Cents, so that totals never drift. */
export function lineCents(line: Pick<LedgerLine, 'quantity' | 'price'>): number {
  return Math.round((line.quantity ?? 0) * (line.price ?? 0) * 100);
}

/** The VAT per rate over the rate's whole base, as an invoice rounds it. */
export function vatPerRate(lines: readonly LedgerLine[]): readonly { readonly rate: number; readonly base: number; readonly vat: number }[] {
  const bases = new Map<number, number>();
  for (const line of lines) bases.set(line.vat, (bases.get(line.vat) ?? 0) + lineCents(line));
  return [...bases].filter(([, base]) => base !== 0).sort(([a], [b]) => b - a).map(([rate, base]) => ({ rate, base, vat: Math.round((base * rate) / 100) }));
}

/**
 * The lines of an invoice, quote or journal entry: typed in a table, with the VAT per rate and the
 * total under it. Enter in the last field adds a line, an emptied line is skipped. Replace `lines`,
 * `accounts` and `rates` with your own, and store the lines in `save()`.
 */
@Component({
  selector: 'ox-ledger-page',
  imports: [Button, CurrencyPipe, FormsModule, InputNumber, InputText, Select, TableModule],
  styles: `
    :host { display: grid; gap: 1rem; align-content: start; height: 100%; overflow: auto; padding: 1rem; box-sizing: border-box; }
    .scroll { overflow-x: auto; }
    th.number, td.number { text-align: end; font-variant-numeric: tabular-nums; }
    td input, td p-select { width: 100%; }
    tr.wrong td { background: color-mix(in srgb, var(--p-red-500) 8%, transparent); }
    .foot { display: flex; flex-wrap: wrap; gap: 1rem; align-items: flex-start; justify-content: space-between; }
    dl { display: grid; grid-template-columns: auto minmax(7rem, auto); gap: 0.375rem 1.5rem; margin: 0; text-align: end; font-variant-numeric: tabular-nums; }
    dt { color: var(--p-text-muted-color); }
    dd { margin: 0; }
    .total { padding-top: 0.5rem; border-top: 1px solid var(--p-content-border-color); color: var(--p-text-color); font-weight: 600; }
    .actions { display: flex; align-items: center; justify-content: flex-end; gap: 0.75rem; }
    .problem { margin: 0; color: var(--p-red-600); font-size: 0.875rem; }
  `,
  template: `
    <div class="scroll">
      <p-table [value]="rows()" dataKey="id" [rowTrackBy]="byId" size="small" [tableStyle]="{ 'min-width': '52rem', 'table-layout': 'fixed' }">
        <ng-template #header>
          <tr>
            <th scope="col">Description</th>
            <th scope="col" style="width: 11rem">Account</th>
            <th scope="col" class="number" style="width: 6rem">Quantity</th>
            <th scope="col" class="number" style="width: 8rem">Price</th>
            <th scope="col" style="width: 7.5rem">VAT</th>
            <th scope="col" class="number" style="width: 8rem">Amount</th>
            <th scope="col" style="width: 3.5rem"><span class="p-hidden-accessible">Remove</span></th>
          </tr>
        </ng-template>
        <ng-template #body let-line let-index="rowIndex">
          <tr [class.wrong]="tried() && incomplete(line)">
            <td><input pInputText pSize="small" data-first [attr.aria-label]="'Description of line ' + (index + 1)" [ngModel]="line.text" (ngModelChange)="set(line.id, { text: $event })" /></td>
            <td><p-select size="small" appendTo="body" [options]="accounts" optionLabel="name" optionValue="id" placeholder="Choose" [ariaLabel]="'Account of line ' + (index + 1)" [ngModel]="line.account" (ngModelChange)="set(line.id, { account: $event })" /></td>
            <td class="number"><p-inputnumber size="small" [fluid]="true" [inputStyle]="{ 'text-align': 'end' }" [maxFractionDigits]="2" [ariaLabel]="'Quantity of line ' + (index + 1)" [ngModel]="line.quantity" (ngModelChange)="set(line.id, { quantity: $event })" /></td>
            <td class="number"><p-inputnumber size="small" [fluid]="true" [inputStyle]="{ 'text-align': 'end' }" [minFractionDigits]="2" [maxFractionDigits]="2" [ariaLabel]="'Price of line ' + (index + 1)" [ngModel]="line.price" (ngModelChange)="set(line.id, { price: $event })" (keydown.enter)="next(index)" /></td>
            <td><p-select size="small" appendTo="body" [options]="rates" optionLabel="label" optionValue="rate" [ariaLabel]="'VAT of line ' + (index + 1)" [ngModel]="line.vat" (ngModelChange)="set(line.id, { vat: $event })" /></td>
            <td class="number">{{ cents(line) / 100 | currency: 'EUR' }}</td>
            <td><p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" [ariaLabel]="'Remove line ' + (index + 1)" (onClick)="remove(line.id)" /></td>
          </tr>
        </ng-template>
      </p-table>
    </div>
    <div class="foot">
      <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-plus" label="Add a line" (onClick)="add()" />
      <dl aria-live="polite">
        <dt>Subtotal</dt><dd>{{ subtotal() / 100 | currency: 'EUR' }}</dd>
        @for (part of vat(); track part.rate) {
          <dt>{{ part.rate }}% VAT over {{ part.base / 100 | currency: 'EUR' }}</dt><dd>{{ part.vat / 100 | currency: 'EUR' }}</dd>
        }
        <dt class="total">Total</dt><dd class="total">{{ total() / 100 | currency: 'EUR' }}</dd>
      </dl>
    </div>
    <div class="actions">
      @if (tried() && wrong() > 0) {
        <p class="problem" role="alert">{{ wrong() === 1 ? 'One line needs' : wrong() + ' lines need' }} a description, an account, a quantity and a price.</p>
      } @else if (saved()) {
        <span role="status">Saved</span>
      }
      <p-button label="Save" (onClick)="save()" />
    </div>
  `,
})
export class LedgerPage {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private nextId = 4;

  readonly accounts = [
    { id: '4000', name: '4000 Travel' },
    { id: '4100', name: '4100 Office' },
    { id: '8000', name: '8000 Services' },
  ];
  readonly rates = [21, 9, 0].map((rate) => ({ rate, label: `${rate}%` }));
  readonly lines = signal<readonly LedgerLine[]>([
    { id: 1, text: 'Workshop, two days', account: '8000', quantity: 2, price: 950, vat: 21 },
    { id: 2, text: 'Train to Utrecht', account: '4000', quantity: 4, price: 18.4, vat: 9 },
    { id: 3, text: 'Printed handouts', account: '4100', quantity: 24, price: 1.95, vat: 21 },
  ]);
  readonly tried = signal(false);
  readonly saved = signal(false);
  readonly cents = lineCents;
  /** Keeps a line's fields, and the focus in them, while its values change. */
  readonly byId = (_: number, line: LedgerLine): number => line.id;

  /** A copy: the table sorts and writes into the array it is given. */
  readonly rows = computed(() => [...this.lines()]);
  readonly subtotal = computed(() => this.lines().reduce((sum, line) => sum + lineCents(line), 0));
  readonly vat = computed(() => vatPerRate(this.lines()));
  readonly total = computed(() => this.subtotal() + this.vat().reduce((sum, part) => sum + part.vat, 0));
  readonly wrong = computed(() => this.lines().filter((line) => this.incomplete(line)).length);

  private empty(line: LedgerLine): boolean {
    return line.text.trim() === '' && line.price === null;
  }

  incomplete(line: LedgerLine): boolean {
    return !this.empty(line) && (line.text.trim() === '' || line.account === null || line.quantity === null || line.price === null);
  }

  set(id: number, change: Partial<LedgerLine>): void {
    this.saved.set(false);
    this.lines.update((lines) => lines.map((line) => (line.id === id ? { ...line, ...change } : line)));
  }

  add(): void {
    this.lines.update((lines) => [...lines, { id: this.nextId++, text: '', account: null, quantity: 1, price: null, vat: lines.at(-1)?.vat ?? 21 }]);
    this.focusLine(this.lines().length - 1);
  }

  /** Enter in the price goes down a line, and makes one after the last. */
  next(index: number): void {
    if (index === this.lines().length - 1) this.add();
    else this.focusLine(index + 1);
  }

  remove(id: number): void {
    this.saved.set(false);
    this.lines.update((lines) => lines.filter((line) => line.id !== id));
  }

  save(): void {
    this.tried.set(true);
    if (this.wrong() > 0) return;
    this.lines.update((lines) => lines.filter((line) => !this.empty(line)));
    this.saved.set(true);
  }

  private focusLine(index: number): void {
    afterNextRender(() => this.host.nativeElement.querySelectorAll<HTMLElement>('[data-first]')[index]?.focus(), { injector: this.injector });
  }
}
