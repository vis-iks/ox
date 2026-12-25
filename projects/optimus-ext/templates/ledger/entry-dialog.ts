import { Component, computed, inject, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { ACCOUNTS, accountName } from './accounts';
import { Books } from './books';
import { Desk } from './desk';
import { LOOK } from './look';
import { isoDay, money, sum, toDate, today } from './words';

interface Typed {
  readonly account: string | null;
  readonly debit: number | null;
  readonly credit: number | null;
}
const EMPTY: Typed = { account: null, debit: null, credit: null };

/** A booking that no paper makes for you. It can only be saved when both sides are the same. */
@Component({
  selector: 'ox-ledger-booking',
  imports: [Button, DatePicker, Dialog, FormsModule, InputNumber, InputText, Select],
  template: `
    <p-dialog closeAriaLabel="Close" header="Book something yourself" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(42rem, calc(100vw - 2rem))' }" [visible]="desk.booking()" (visibleChange)="desk.booking.set($event)">
      @let own = draft();
      <form class="stack" (ngSubmit)="save()">
        <div class="top">
          <div class="field"><label for="ledger-entry-text">What is it</label><input pInputText id="ledger-entry-text" name="text" fluid autocomplete="off" placeholder="Laptop is worth less" [ngModel]="own.text" (ngModelChange)="set({ text: $event })" /></div>
          <div class="field"><label for="ledger-entry-date">Date</label><p-datepicker inputId="ledger-entry-date" name="date" fluid appendTo="body" dateFormat="d MM yy" [ngModel]="own.date" (ngModelChange)="set({ date: $event })" /></div>
        </div>
        <div class="legs">
          <span class="small muted">Account</span><span class="small muted end">Debit</span><span class="small muted end">Credit</span><span></span>
          @for (leg of own.legs; track $index; let at = $index) {
            <p-select fluid filter filterBy="label" appendTo="body" optionLabel="label" optionValue="id" placeholder="Choose" [name]="'account-' + at" [ariaLabel]="'Account ' + (at + 1)" [options]="$any(accounts)" [ngModel]="leg.account" (ngModelChange)="change(at, { account: $event })" />
            <p-inputnumber fluid locale="en" [inputStyle]="{ 'text-align': 'end' }" [min]="0" [minFractionDigits]="2" [maxFractionDigits]="2" [name]="'debit-' + at" [ariaLabel]="'Debit ' + (at + 1)" [ngModel]="leg.debit" (ngModelChange)="change(at, { debit: $event, credit: $event ? null : leg.credit })" />
            <p-inputnumber fluid locale="en" [inputStyle]="{ 'text-align': 'end' }" [min]="0" [minFractionDigits]="2" [maxFractionDigits]="2" [name]="'credit-' + at" [ariaLabel]="'Credit ' + (at + 1)" [ngModel]="leg.credit" (ngModelChange)="change(at, { credit: $event, debit: $event ? null : leg.debit })" />
            <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" [disabled]="own.legs.length < 3" [ariaLabel]="'Remove line ' + (at + 1)" (onClick)="remove(at)" />
          }
        </div>
        <div class="line wrap"><p-button size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="Add a line" (onClick)="add()" /><span class="state small" role="status" [class.bad]="left()">{{ state() }}</span></div>
        <button type="submit" hidden></button>
      </form>
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="desk.booking.set(false)" /><p-button label="Book it" [disabled]="!ready()" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `
    .top { display: grid; grid-template-columns: minmax(0, 1fr) 11rem; gap: 1rem; }
    .legs { display: grid; grid-template-columns: minmax(0, 1fr) 7.5rem 7.5rem auto; align-items: center; gap: 0.5rem; }
    .state { margin-inline-start: auto; }
    @media (max-width: 40rem) { .top { grid-template-columns: minmax(0, 1fr); } .legs { grid-template-columns: repeat(2, minmax(0, 1fr)) auto; } .legs > span { display: none; } .legs p-select { grid-column: 1 / -1; margin-top: 0.5rem; } }
  `],
})
export class EntryDialog {
  protected readonly desk = inject(Desk);
  private readonly books = inject(Books);
  protected readonly accounts = ACCOUNTS.map(({ id }) => ({ id, label: accountName(id) }));
  /** Starts empty each time it opens. */
  protected readonly draft = linkedSignal<boolean, { text: string; date: Date | null; legs: readonly Typed[] }>({ source: this.desk.booking, computation: () => ({ text: '', date: toDate(today()), legs: [EMPTY, EMPTY] }) });
  private readonly used = computed(() => this.draft().legs.filter(({ debit, credit }) => debit || credit).map(({ account, debit, credit }) => ({ account, debit: Math.round((debit ?? 0) * 100), credit: Math.round((credit ?? 0) * 100) })));
  /** What the left is more than the right. */
  protected readonly left = computed(() => sum(this.used().map(({ debit, credit }) => debit - credit)));
  protected readonly state = computed(() => (this.left() ? `${money(Math.abs(this.left()))} is missing on the ${this.left() > 0 ? 'credit' : 'debit'} side` : this.used().length ? 'Both sides are the same' : ''));
  protected readonly ready = computed(() => !!this.draft().text.trim() && !!this.draft().date && this.used().length > 1 && !this.left() && this.used().every(({ account }) => account));

  protected set(change: Partial<{ text: string; date: Date | null; legs: readonly Typed[] }>): void {
    this.draft.update((own) => ({ ...own, ...change }));
  }
  /** An account on a line without an amount gets what is still missing. */
  protected change(at: number, change: Partial<Typed>): void {
    const { debit, credit } = this.draft().legs[at];
    if (change.account && !debit && !credit) change = { ...this.missing(), ...change };
    this.set({ legs: this.draft().legs.map((own, index) => (index === at ? { ...own, ...change } : own)) });
  }
  protected add(): void {
    this.set({ legs: [...this.draft().legs, EMPTY] });
  }
  private readonly missing = computed<Pick<Typed, 'debit' | 'credit'>>(() => {
    const left = this.left() / 100;
    return { debit: left < 0 ? -left : null, credit: left > 0 ? left : null };
  });
  protected remove(at: number): void {
    this.set({ legs: this.draft().legs.filter((_, index) => index !== at) });
  }
  protected save(): void {
    if (!this.ready()) return;
    const { text, date } = this.draft();
    this.books.enter(isoDay(date!), text.trim(), this.used().map((own) => ({ ...own, account: own.account! })));
    // Last, since closing it empties the form.
    this.desk.booking.set(false);
  }
}
