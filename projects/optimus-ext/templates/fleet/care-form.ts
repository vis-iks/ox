import { Component, computed, inject, linkedSignal, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { Care, type Job } from './care';
import { Fleet } from './fleet-store';
import { daysBack } from './history';
import { LOOK } from './look';

/** Service for a vehicle: what, and after how many kilometres or months it comes back. */
@Component({
  selector: 'ox-fleet-care-form',
  imports: [Button, Dialog, FormsModule, InputNumber, InputText, Select],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="job() === 'new' ? 'Add service' : 'Change service'" modal [draggable]="false" [style]="{ width: 'min(26rem, calc(100vw - 2rem))' }" [visible]="!!job()" (visibleChange)="job.set(null)">
      @if (draft(); as it) {
        <form id="care-form" class="fields" (ngSubmit)="save()">
          <label for="care-what">What</label>
          <input pInputText id="care-what" name="what" autocomplete="off" autofocus placeholder="Oil, tyres, yearly check…" [ngModel]="it.what" (ngModelChange)="patch({ what: $event })" />
          <span class="label">Vehicle</span>
          <p-select name="vehicle" ariaLabel="Vehicle" appendTo="body" filter [options]="vehicles()" optionLabel="name" optionValue="id" [ngModel]="it.vehicle" (ngModelChange)="patch({ vehicle: $event })" />
          <div class="two">
            <label>Every<p-inputnumber name="km" ariaLabel="Every so many kilometres" suffix=" km" placeholder="Not by km" [min]="1" [ngModel]="it.everyKm" (ngModelChange)="patch({ everyKm: $event || null })" /></label>
            <label>Or every<p-inputnumber name="months" ariaLabel="Every so many months" suffix=" months" placeholder="Not by date" [min]="1" [max]="120" [ngModel]="it.everyMonths" (ngModelChange)="patch({ everyMonths: $event || null })" /></label>
          </div>
          <span class="muted">What comes first counts.</span>
        </form>
      }
      <ng-template #footer>
        <p-button severity="secondary" [text]="true" label="Cancel" (onClick)="job.set(null)" />
        <button type="submit" form="care-form" class="p-button p-component" [disabled]="!ready()">Save</button>
      </ng-template>
    </p-dialog>
  `,
  styles: [LOOK, ``],
})
export class CareForm {
  private readonly care = inject(Care);
  private readonly fleet = inject(Fleet);
  readonly job = model<Job | 'new' | null>(null);
  protected readonly vehicles = computed(() => [...this.fleet.vehicles()]);
  protected readonly draft = linkedSignal<Job | null>(() => {
    const job = this.job();
    return job === 'new' ? { id: `job-${Date.now()}`, vehicle: this.vehicles()[0]?.id ?? '', what: '', everyKm: null, everyMonths: 12, lastKm: 0, lastDay: daysBack(0), history: [] } : job;
  });
  protected readonly ready = computed(() => !!this.draft()?.what.trim() && !!(this.draft()?.everyKm || this.draft()?.everyMonths));

  protected patch(change: Partial<Job>): void {
    this.draft.update((draft) => (draft ? { ...draft, ...change } : draft));
  }

  protected save(): void {
    const draft = this.draft();
    if (!draft || !this.ready()) return;
    const km = this.job() === 'new' ? (this.vehicles().find((it) => it.id === draft.vehicle)?.odometer ?? 0) : draft.lastKm;
    this.care.save({ ...draft, what: draft.what.trim(), lastKm: km });
    this.job.set(null);
  }
}
