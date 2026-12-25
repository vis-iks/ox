import { Component, computed, inject, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { Costs } from './costs';
import { Desk } from './desk';
import { DIALOG } from './dialog';
import { LOOK } from './look';
import { Face } from './parts';
import { Trips } from './trips';

/** Notes that somebody paid somebody back. */
@Component({
  selector: 'ox-trips-pay-dialog',
  imports: [Button, DIALOG, Face, FormsModule, InputNumber],
  template: `
    <p-dialog closeAriaLabel="Close" header="Paid back" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(26rem, calc(100vw - 2rem))' }" [visible]="!!desk.pay()" (visibleChange)="desk.pay.set(null)">
      @if (desk.pay(); as own) {
        <form class="stack" (ngSubmit)="save()">
          <p class="line who"><ox-trips-face [id]="own.from" />{{ desk.person(own.from).name }}<i class="pi pi-arrow-right muted" aria-label="to"></i><ox-trips-face [id]="own.to" />{{ desk.person(own.to).name }}</p>
          <div class="field"><label for="trips-pay-amount">Amount</label><p-inputnumber fluid inputId="trips-pay-amount" name="amount" mode="currency" currency="EUR" locale="en-GB" [min]="0" [ngModel]="amount()" (ngModelChange)="amount.set($event)" /></div>
          <p class="small muted">No money moves here. It only notes what was paid, so that the sums are right.</p>
          <button type="submit" hidden></button>
        </form>
      }
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="desk.pay.set(null)" /><p-button label="It is paid" [disabled]="!ready()" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `.who { flex-wrap: wrap; font-weight: 500; }`],
})
export class PayDialog {
  private readonly costs = inject(Costs);
  protected readonly desk = inject(Desk);
  private readonly trips = inject(Trips);
  protected readonly amount = linkedSignal<number | null>(() => (this.desk.pay() ? Math.round(this.desk.pay()!.amount * 100) / 100 : null));
  protected readonly ready = computed(() => (this.amount() ?? 0) > 0);

  protected save(): void {
    const [own, trip] = [this.desk.pay(), this.trips.current()];
    if (!own || !trip || !this.ready()) return;
    this.desk.pay.set(null);
    this.costs.pay(trip, own.from, own.to, this.amount()!);
  }
}
