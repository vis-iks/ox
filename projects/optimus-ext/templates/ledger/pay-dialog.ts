import { Component, computed, inject, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { Books } from './books';
import { Desk } from './desk';
import { LOOK } from './look';
import { isoDay, money, toDate, today } from './words';

/** What came in for an invoice, all of it or a part. */
@Component({
  selector: 'ox-ledger-pay',
  imports: [Button, DatePicker, Dialog, FormsModule, InputNumber],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="'Paid by ' + (standing()?.customer?.name ?? '')" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(26rem, calc(100vw - 2rem))' }" [visible]="!!standing()" (visibleChange)="$event || desk.paying.set(null)">
      @if (standing(); as own) {
        <form class="stack" (ngSubmit)="save()">
          <div class="field"><label for="ledger-paid">Amount</label><p-inputnumber inputId="ledger-paid" name="amount" fluid mode="currency" currency="EUR" locale="en" [min]="0" [ngModel]="paid().euros" (ngModelChange)="set({ euros: $event })" /></div>
          <div class="field"><label for="ledger-paid-on">On</label><p-datepicker inputId="ledger-paid-on" name="date" fluid appendTo="body" dateFormat="d MM yy" [maxDate]="now" [ngModel]="paid().date" (ngModelChange)="set({ date: $event })" /></div>
          <p class="small muted">{{ rest() }}</p>
        </form>
      }
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="desk.paying.set(null)" /><p-button label="Save" [disabled]="!paid().euros || !paid().date" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: LOOK,
})
export class PayDialog {
  protected readonly desk = inject(Desk);
  private readonly books = inject(Books);
  protected readonly now = toDate(today());
  protected readonly standing = computed(() => this.books.standing(this.desk.paying()));
  protected readonly paid = linkedSignal<{ euros: number | null; date: Date | null }>(() => ({ euros: (this.standing()?.open ?? 0) / 100, date: this.now }));
  protected readonly rest = computed(() => {
    const left = (this.standing()?.open ?? 0) - Math.round((this.paid().euros ?? 0) * 100);
    return left > 0 ? `${money(left)} is still open after this.` : left < 0 ? `This is ${money(-left)} more than was open.` : 'With this it is paid.';
  });

  protected set(change: Partial<{ euros: number | null; date: Date | null }>): void {
    this.paid.update((own) => ({ ...own, ...change }));
  }
  protected save(): void {
    const { euros, date } = this.paid();
    const id = this.desk.paying();
    if (!id || !euros || !date) return;
    this.desk.paying.set(null);
    this.books.pay(id, Math.round(euros * 100), isoDay(date));
  }
}
