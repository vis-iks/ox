import { Component, computed, inject, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Atlas } from './atlas';
import { DIALOG } from './dialog';
import { LOOK } from './look';
import { TimeField } from './time-field';
import { Trips } from './trips';
import { dayName } from './words';

/** Two small questions: the name of a list, and when a day begins. */
@Component({
  selector: 'ox-trips-name-dialog',
  imports: [Button, DIALOG, FormsModule, InputText, TimeField],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="atlas.renaming() ? 'Another name for the list' : 'New list'" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(26rem, calc(100vw - 2rem))' }" [visible]="atlas.renaming() !== null" (visibleChange)="atlas.renaming.set(null)">
      <form class="field" (ngSubmit)="saveName()"><label for="trips-list-name">Name</label><input pInputText id="trips-list-name" name="name" placeholder="Places to eat" autocomplete="off" [ngModel]="name()" (ngModelChange)="name.set($event)" /><button type="submit" hidden></button></form>
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="atlas.renaming.set(null)" /><p-button [label]="atlas.renaming() ? 'Save' : 'Make the list'" [disabled]="!name().trim()" (onClick)="saveName()" /></ng-template>
    </p-dialog>
    <p-dialog closeAriaLabel="Close" [header]="'When does ' + day() + ' begin?'" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(24rem, calc(100vw - 2rem))' }" [visible]="!!atlas.beginning()" (visibleChange)="atlas.beginning.set(null)">
      <form class="field" (ngSubmit)="saveTime()"><label for="trips-day-begin">Out of the door at</label><ox-trips-time-field inputId="trips-day-begin" [(time)]="time" /><button type="submit" hidden></button></form>
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="atlas.beginning.set(null)" /><p-button label="Save" [disabled]="!time()" (onClick)="saveTime()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK],
})
export class NameDialog {
  protected readonly atlas = inject(Atlas);
  private readonly trips = inject(Trips);
  protected readonly name = linkedSignal(() => this.trips.current()?.lists.find(({ id }) => id === this.atlas.renaming())?.name ?? '');
  protected readonly time = linkedSignal<string | null>(() => this.trips.current()?.begins[this.atlas.beginning() ?? ''] ?? '09:00');
  protected readonly day = computed(() => (this.atlas.beginning() ? dayName(this.atlas.beginning()!) : ''));

  protected saveName(): void {
    const [trip, id, name] = [this.trips.current(), this.atlas.renaming(), this.name().trim()];
    if (!trip || id === null || !name) return;
    if (id) this.trips.renameList(trip, id, name);
    else this.trips.addList(trip, name);
    this.atlas.renaming.set(null);
  }
  protected saveTime(): void {
    const [trip, day] = [this.trips.current(), this.atlas.beginning()];
    if (!trip || !day || !this.time()) return;
    this.trips.beginAt(trip, day, this.time()!);
    this.atlas.beginning.set(null);
  }
}
