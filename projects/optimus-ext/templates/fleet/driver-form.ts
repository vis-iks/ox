import { Component, computed, inject, linkedSignal, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import type { Driver } from './data';
import { Fleet } from './fleet-store';
import { daysBack } from './history';
import { LOOK } from './look';

/** Adds somebody who drives, or changes what you know of them. */
@Component({
  selector: 'ox-fleet-driver-form',
  imports: [Button, Dialog, FormsModule, InputText],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="driver() === 'new' ? 'Add a driver' : 'Change ' + draft()?.name" modal [draggable]="false" [style]="{ width: 'min(26rem, calc(100vw - 2rem))' }" [visible]="!!driver()" (visibleChange)="driver.set(null)">
      @if (draft(); as it) {
        <form id="driver-form" class="fields" (ngSubmit)="save()">
          <label for="driver-name">Name</label>
          <input pInputText id="driver-name" name="name" autocomplete="off" autofocus [ngModel]="it.name" (ngModelChange)="patch({ name: $event })" />
          <label for="driver-phone">Phone</label>
          <input pInputText id="driver-phone" name="phone" type="tel" autocomplete="off" [ngModel]="it.phone" (ngModelChange)="patch({ phone: $event })" />
          <div class="two">
            <label>Badge<input pInputText name="badge" autocomplete="off" [ngModel]="it.badge" (ngModelChange)="patch({ badge: $event })" /></label>
            <label>Licence valid until<input pInputText name="licence" type="date" [ngModel]="it.licence" (ngModelChange)="patch({ licence: $event })" /></label>
          </div>
        </form>
      }
      <ng-template #footer>
        <p-button severity="secondary" [text]="true" label="Cancel" (onClick)="driver.set(null)" />
        <button type="submit" form="driver-form" class="p-button p-component" [disabled]="!ready()">Save</button>
      </ng-template>
    </p-dialog>
  `,
  styles: [LOOK, ``],
})
export class DriverForm {
  private readonly fleet = inject(Fleet);
  readonly driver = model<Driver | 'new' | null>(null);
  protected readonly draft = linkedSignal<Driver | null>(() => {
    const driver = this.driver();
    return driver === 'new' ? { id: `driver-${Date.now()}`, name: '', phone: '', badge: '', licence: `${Number(daysBack(0).slice(0, 4)) + 5}${daysBack(0).slice(4)}` } : driver;
  });
  protected readonly ready = computed(() => !!this.draft()?.name.trim() && (this.draft()?.phone.replace(/\D/g, '').length ?? 0) > 8 && !!this.draft()?.licence);

  protected patch(change: Partial<Driver>): void {
    this.draft.update((draft) => (draft ? { ...draft, ...change } : draft));
  }

  protected save(): void {
    const draft = this.draft();
    if (!draft || !this.ready()) return;
    this.fleet.saveDriver({ ...draft, name: draft.name.trim() });
    this.driver.set(null);
  }
}
