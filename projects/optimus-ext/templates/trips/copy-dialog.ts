import { Component, computed, inject, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { InputText } from '@openng/optimus-ui/inputtext';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { Desk } from './desk';
import { DIALOG } from './dialog';
import { LOOK } from './look';
import { Trips } from './trips';
import { Whole } from './whole';
import { isoDay } from './words';

/** The same trip once more, on other days, for you alone to begin with. */
@Component({
  selector: 'ox-trips-copy-dialog',
  imports: [Button, DatePicker, DIALOG, FormsModule, InputText, ToggleSwitch],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="'Copy ' + (trip()?.name ?? '')" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(28rem, calc(100vw - 2rem))' }" [visible]="!!trip()" (visibleChange)="desk.copying.set(null)">
      <form class="stack" (ngSubmit)="save()">
        <div class="field"><label for="trips-copy-name">Name</label><input pInputText id="trips-copy-name" name="name" autocomplete="off" [ngModel]="name()" (ngModelChange)="name.set($event)" /></div>
        @if (trip()?.from) { <div class="field"><label for="trips-copy-from">First day</label><p-datepicker fluid showClear inputId="trips-copy-from" name="from" appendTo="body" dateFormat="D d M yy" placeholder="Not yet: all places go to a list" [firstDayOfWeek]="1" [ngModel]="from()" (ngModelChange)="from.set($event)" /></div> }
        <label class="line"><p-toggleswitch name="list" [ngModel]="list()" (ngModelChange)="list.set($event)" />Your packing list as well</label>
        <p class="small muted">The places and notes come along. Bookings, costs, votes and what people said stay behind.</p>
        <button type="submit" hidden></button>
      </form>
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="desk.copying.set(null)" /><p-button label="Copy it" [disabled]="!name().trim()" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK],
})
export class CopyDialog {
  protected readonly desk = inject(Desk);
  private readonly trips = inject(Trips);
  private readonly whole = inject(Whole);
  protected readonly trip = computed(() => this.trips.get(this.desk.copying()));
  protected readonly name = linkedSignal(() => (this.trip() ? `${this.trip()!.name}, again` : ''));
  protected readonly from = linkedSignal<Date | null>(() => { this.trip(); return null; });
  protected readonly list = linkedSignal(() => !!this.trip());

  protected save(): void {
    const [trip, name] = [this.trip(), this.name().trim()];
    if (!trip || !name) return;
    const made = this.whole.copy(trip, name, this.from() ? isoDay(this.from()!) : null, this.list());
    this.desk.copying.set(null);
    this.desk.open(made.id);
    this.desk.say(`${name} is yours to change`);
  }
}
