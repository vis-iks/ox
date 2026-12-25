import { Component, computed, inject, model, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { RadioButton } from '@openng/optimus-ui/radiobutton';
import { REASONS } from './data';
import { LOOK } from './look';
import { euro } from './money';
import { Rides } from './rides';

/** Cancelling: what it costs now, and why. */
@Component({
  selector: 'ox-ride-cancel',
  imports: [Button, Dialog, FormsModule, RadioButton],
  template: `
    <p-dialog closeAriaLabel="Close" header="Cancel this ride?" modal dismissableMask [draggable]="false" [style]="{ width: 'min(24rem, calc(100vw - 2rem))' }" [visible]="open()" (visibleChange)="open.set($event)" (onShow)="why.set('')">
      <div class="body">
        <p>{{ fee() }}</p>
        <span class="label">Why?</span>
        @for (reason of reasons; track reason) { <label class="line"><p-radiobutton name="why" [value]="reason" [ngModel]="why()" (ngModelChange)="why.set($event)" />{{ reason }}</label> }
      </div>
      <ng-template #footer>
        <p-button severity="secondary" [text]="true" label="Keep the ride" (onClick)="open.set(false)" />
        <p-button severity="danger" [label]="rides.cancelFee() ? 'Cancel for ' + euro(rides.cancelFee()) : 'Cancel'" [disabled]="!why()" (onClick)="open.set(false); rides.cancel(why())" />
      </ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `
    .body { display: grid; gap: 0.75rem; }
    .body label { cursor: pointer; }
  `],
})
export class CancelDialog {
  protected readonly rides = inject(Rides);
  protected readonly euro = euro;
  protected readonly reasons = REASONS;
  readonly open = model(false);
  protected readonly why = signal('');
  protected readonly fee = computed(() => {
    const fee = this.rides.cancelFee();
    if (!fee) return this.rides.phase() === 'finding' ? 'It costs nothing: no driver has it yet.' : 'It is still free, until the driver is halfway to you.';
    return this.rides.phase() === 'here' ? `The driver is at the door, so it costs ${euro(fee)}.` : `The driver is almost there, so it costs ${euro(fee)}.`;
  });
}
