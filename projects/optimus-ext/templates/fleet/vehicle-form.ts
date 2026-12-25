import { Component, computed, inject, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { Textarea } from '@openng/optimus-ui/textarea';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { KINDS, type Vehicle } from './data';
import { Fleet } from './fleet-store';
import { LOOK } from './look';

/** Adds a vehicle with its tracker, or changes one. */
@Component({
  selector: 'ox-fleet-vehicle-form',
  imports: [Button, Dialog, FormsModule, InputNumber, InputText, Select, Textarea, ToggleSwitch],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="known() ? 'Change ' + known()!.name : 'Add a vehicle'" modal [draggable]="false" [style]="{ width: 'min(30rem, calc(100vw - 2rem))' }" [visible]="!!fleet.editing()" (visibleChange)="fleet.editing.set(null)">
      @if (draft(); as it) {
        <form id="vehicle-form" class="fields" (ngSubmit)="save()">
          <div class="two">
            <label>Name<input pInputText name="name" autocomplete="off" autofocus [ngModel]="it.name" (ngModelChange)="patch({ name: $event })" /></label>
            <label>Plate<input pInputText name="plate" autocomplete="off" [ngModel]="it.plate" (ngModelChange)="patch({ plate: $event })" [attr.aria-describedby]="taken() ? 'plate-taken' : null" /></label>
          </div>
          @if (taken(); as other) { <span id="plate-taken" class="late" role="alert">{{ other.name }} has this plate already</span> }
          <div class="two">
            <label>Kind<p-select name="kind" ariaLabel="Kind" appendTo="body" [options]="kinds" optionLabel="label" optionValue="value" [ngModel]="it.kind" (ngModelChange)="patch({ kind: $event })" /></label>
            <label>Group<p-select name="group" ariaLabel="Group" appendTo="body" editable [options]="groups()" [ngModel]="it.group" (ngModelChange)="patch({ group: $event ?? '' })" /></label>
          </div>
          <label>Driver</label>
          <p-select name="driver" ariaLabel="Driver" appendTo="body" placeholder="Nobody" showClear filter [options]="drivers()" optionLabel="name" optionValue="id" [ngModel]="it.driver" (ngModelChange)="patch({ driver: $event ?? null })" />
          <div class="two">
            <label>Odometer<p-inputnumber name="odometer" ariaLabel="Odometer" suffix=" km" [min]="0" [ngModel]="it.odometer" (ngModelChange)="patch({ odometer: $event ?? 0 })" /></label>
            <label>For 100 km<p-inputnumber name="uses" ariaLabel="Use for 100 km" [suffix]="it.electric ? ' kWh' : ' l'" [min]="0" [maxFractionDigits]="1" [ngModel]="it.uses" (ngModelChange)="patch({ uses: $event ?? 0 })" /></label>
          </div>
          <label class="line between switch">Electric<p-toggleswitch name="electric" [ngModel]="it.electric" (ngModelChange)="patch({ electric: $event })" /></label>
          @if (!known()) {
            <label for="tracker">Number of the tracker</label>
            <input pInputText id="tracker" name="tracker" inputmode="numeric" autocomplete="off" placeholder="15 digits, on the sticker" [ngModel]="tracker()" (ngModelChange)="tracker.set($event)" />
          }
          <label for="vehicle-note">Note</label>
          <textarea pTextarea id="vehicle-note" name="note" rows="2" [ngModel]="it.note" (ngModelChange)="patch({ note: $event })"></textarea>
        </form>
      }
      <ng-template #footer>
        <p-button severity="secondary" [text]="true" label="Cancel" (onClick)="fleet.editing.set(null)" />
        <button type="submit" form="vehicle-form" class="p-button p-component" [disabled]="!ready()">{{ known() ? 'Save' : 'Add' }}</button>
      </ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `.switch { margin-top: 0.75rem; cursor: pointer; }`],
})
export class VehicleForm {
  protected readonly fleet = inject(Fleet);
  protected readonly kinds = [...KINDS];
  protected readonly groups = computed(() => [...this.fleet.groups()]);
  protected readonly drivers = computed(() => [...this.fleet.drivers()]);
  protected readonly known = computed(() => this.fleet.vehicles().find((it) => it.id === this.fleet.editing()));
  protected readonly draft = linkedSignal<Vehicle | null>(() => {
    if (!this.fleet.editing()) return null;
    return this.known() ?? { id: `vehicle-${Date.now()}`, name: '', plate: '', kind: 'van', group: this.fleet.groups()[0] ?? 'City', driver: null, electric: false, level: 100, uses: 9, odometer: 0, state: 'parked', heard: 1, cooled: null, note: '' };
  });
  protected readonly tracker = linkedSignal({ source: this.fleet.editing, computation: () => '' });
  protected readonly taken = computed(() => this.fleet.vehicles().find((it) => it.id !== this.draft()?.id && !!this.draft()?.plate.trim() && it.plate.toLowerCase() === this.draft()!.plate.trim().toLowerCase()));
  protected readonly ready = computed(() => !!this.draft()?.name.trim() && !!this.draft()?.plate.trim() && !!this.draft()?.group.trim() && !this.taken() && (!!this.known() || /^\d{15}$/.test(this.tracker().trim())));

  protected patch(change: Partial<Vehicle>): void {
    this.draft.update((draft) => (draft ? { ...draft, ...change } : draft));
  }

  protected save(): void {
    const draft = this.draft();
    if (draft && this.ready()) this.fleet.save({ ...draft, name: draft.name.trim(), plate: draft.plate.trim().toUpperCase() });
  }
}
