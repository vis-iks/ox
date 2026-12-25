import { Component, computed, inject, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import type { LngLat } from 'optimus-ext/geo';
import { OxMap } from 'optimus-ext/map';
import { OxMapMarker } from 'optimus-ext/map-markers';
import { Atlas } from './atlas';
import { Desk } from './desk';
import { DIALOG } from './dialog';
import { CITIES, PLACE_KINDS } from './kinds';
import { LOOK } from './look';
import type { CityId, PlaceKind } from './model';
import { Plan } from './plan';
import type { Scene } from './pictures';
import { apart } from './routes';
import { Trips } from './trips';

const SCENES: Readonly<Partial<Record<PlaceKind, Scene>>> = { museum: 'hall', temple: 'temple', castle: 'castle', park: 'garden', view: 'hills', food: 'table', cafe: 'cup', bar: 'table', market: 'market', hotel: 'room' };

/** A place that is not known yet: its name, what it is, and a press on the map for where it is. */
@Component({
  selector: 'ox-trips-place-dialog',
  imports: [Button, DIALOG, FormsModule, InputText, OxMap, OxMapMarker, Select],
  template: `
    <p-dialog closeAriaLabel="Close" header="A new place" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(36rem, calc(100vw - 2rem))' }" [visible]="!!desk.newPlace()" (visibleChange)="desk.newPlace.set(null)">
      <form class="stack" (ngSubmit)="save()">
        <div class="two">
          <div class="field"><label for="trips-place-name">Name</label><input pInputText id="trips-place-name" name="name" autocomplete="off" [ngModel]="name()" (ngModelChange)="name.set($event)" /></div>
          <div class="field"><label for="trips-place-kind">Kind</label><p-select fluid inputId="trips-place-kind" name="kind" appendTo="body" optionLabel="name" optionValue="id" scrollHeight="16rem" [options]="$any(kinds)" [ngModel]="kind()" (ngModelChange)="kind.set($event)" /></div>
        </div>
        <div class="field"><label for="trips-place-address">Address</label><input pInputText id="trips-place-address" name="address" autocomplete="off" [ngModel]="address()" (ngModelChange)="address.set($event)" /></div>
        <div class="field"><span class="label">Where is it? Press on the map, or drag the pin.</span>
          <div class="map">@if (desk.newPlace()) { <ox-map ariaLabel="Where the place is" [basemap]="desk.basemap()" [camera]="{ center: start(), zoom: 13 }" (onMapClick)="at.set($event.position)"><ox-map-marker draggable anchor="bottom" label="The new place" [position]="at()" (positionChange)="at.set($event)"><i class="pi pi-map-marker" aria-hidden="true"></i></ox-map-marker></ox-map> }</div>
        </div>
        <button type="submit" hidden></button>
      </form>
      <ng-template #footer><span class="missing">{{ name().trim() ? '' : 'It needs a name' }}</span><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="desk.newPlace.set(null)" /><p-button label="Put it in the plan" [disabled]="!name().trim()" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `
    .map { height: 17rem; border-radius: var(--p-content-border-radius); overflow: clip; }
    ox-map { display: block; height: 100%; }
    .map .pi { display: block; color: var(--p-red-600); font-size: 2rem; filter: drop-shadow(0 1px 2px rgb(0 0 0 / 40%)); }
  `],
})
export class PlaceDialog {
  private readonly atlas = inject(Atlas);
  protected readonly desk = inject(Desk);
  private readonly plan = inject(Plan);
  private readonly trips = inject(Trips);
  protected readonly kinds = PLACE_KINDS;
  protected readonly name = linkedSignal(() => this.desk.newPlace()?.name ?? '');
  protected readonly address = linkedSignal(() => { this.desk.newPlace(); return ''; });
  protected readonly kind = linkedSignal<PlaceKind>(() => { this.desk.newPlace(); return 'sight'; });
  /** Begins at the last place of the day it goes to. */
  protected readonly start = computed<LngLat>(() => {
    const [form, trip] = [this.desk.newPlace(), this.trips.current()];
    const last = (form && this.plan.byWhere().get(form.where)?.filter(({ place }) => place).at(-1)?.place?.at) || null;
    return form?.at ?? last ?? (trip ? CITIES[trip.cities[0]].at : [4.9, 52.37]);
  });
  protected readonly at = linkedSignal<LngLat>(() => this.start());

  protected save(): void {
    const [form, trip, name, at] = [this.desk.newPlace(), this.trips.current(), this.name().trim(), this.at()];
    if (!form || !trip || !name) return;
    const city = [...(Object.keys(CITIES) as CityId[])].sort((a, b) => apart({ at }, CITIES[a]) - apart({ at }, CITIES[b]))[0];
    const place = this.atlas.add({ name, kind: this.kind(), address: this.address().trim(), about: '', city, at, stay: 60, picture: [SCENES[this.kind()] ?? 'street', 'day'] });
    this.plan.add(trip, form.where, place);
    this.desk.newPlace.set(null);
    this.desk.say(`${name} is in the plan`);
  }
}
