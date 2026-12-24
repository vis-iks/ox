import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { OxDatetimePicker } from 'optimus-ext/datetime-picker';
import { Account } from './account';
import { Booking, localTime } from './booking';
import { CONTACTS, HERE, type Place, SERVICES } from './data';
import { LOOK } from './look';
import { StopsEditor } from './stops-editor';

/** From where to where, when, and for whom. */
@Component({
  selector: 'ox-ride-where',
  imports: [Button, DatePipe, FormsModule, OxDatetimePicker, Select, SelectButton, StopsEditor],
  template: `
    <p-button class="back" size="small" severity="secondary" [text]="true" icon="pi pi-arrow-left" label="Back" (onClick)="booking.back()" />
    <h2>{{ title() }}</h2>
    <div class="line">
      @if (booking.service() !== 'reserve') {
        <p-select size="small" ariaLabel="When" [options]="whens" optionLabel="label" optionValue="value" [ngModel]="!!booking.when()" (ngModelChange)="later($event)" />
      }
      @if (booking.service() !== 'package') {
        <p-select size="small" ariaLabel="For whom" [options]="people" optionLabel="label" optionValue="value" [ngModel]="booking.who()" (ngModelChange)="booking.who.set($event)" />
      }
    </div>
    @if (booking.when(); as when) {
      <ox-datetime-picker ariaLabel="Pick-up time" [clearable]="false" [minuteStep]="15" [min]="soonest" [ngModel]="when" (ngModelChange)="booking.when.set($event)" />
      <span class="muted">The driver comes between {{ booking.at() | date: 'HH:mm' }} and {{ until() | date: 'HH:mm' }}, and waits 5 minutes.</span>
    }
    @if (booking.who()) { <span class="muted">{{ booking.who() }} gets a message with the car, the driver and the code.</span> }
    @if (booking.service() === 'hourly') {
      <span class="label">Pick-up</span>
      <ox-ride-stops [most]="0" [stops]="booking.stops().slice(0, 1)" (stopsChange)="booking.stops.set([$event[0], booking.stops()[1]])" />
      <span class="label">For how long</span>
      <p-selectbutton size="small" ariaLabel="Hours" [options]="hours" optionLabel="label" optionValue="value" [allowEmpty]="false" [ngModel]="booking.hours()" (ngModelChange)="booking.hours.set($event)" />
      <span class="muted">The car stays with you, with as many stops as you like. 20 km an hour are in the price.</span>
    } @else {
      <ox-ride-stops [(stops)]="booking.stops" (onPick)="booking.put($event.id, $event.place)" />
    }
    <p-button class="wide" label="Choose a car" [disabled]="!booking.complete()" (onClick)="booking.next()" />
    @if (empty(); as stop) {
      <ul class="rows">
        <li class="row"><i class="pi pi-map-marker" aria-hidden="true"></i><button type="button" class="main" (click)="aim(stop)">Choose on the map</button></li>
        @for (place of near(); track place.id) {
          <li class="row"><i [class]="place.icon" aria-hidden="true"></i><span class="text"><button type="button" class="main" (click)="booking.put(stop, place)">{{ place.name }}</button><span class="muted short">{{ place.address }}</span></span></li>
        }
      </ul>
    } @else {
      <p-button class="back" size="small" severity="secondary" [text]="true" icon="pi pi-map-marker" label="Move the pick-up on the map" (onClick)="aim('from')" />
    }
  `,
  styles: [LOOK, `
    p-selectbutton { display: flex; }
    p-selectbutton ::ng-deep .p-togglebutton { flex: 1; }
    .line p-select { flex: 1; min-width: 0; }
  `],
})
export class RideWhere {
  private readonly account = inject(Account);
  protected readonly booking = inject(Booking);
  protected readonly whens = [{ value: false, label: 'Go now' }, { value: true, label: 'Go later' }];
  protected readonly people = [{ value: null as string | null, label: 'For me' }, ...CONTACTS.map(({ name }) => ({ value: name as string | null, label: `For ${name}` }))];
  protected readonly hours = [1, 2, 3, 4, 6].map((value) => ({ value, label: `${value} h` }));
  protected readonly soonest = localTime(new Date(Date.now() + 1_800_000));
  protected readonly until = computed(() => new Date(this.booking.at().getTime() + 600_000));
  protected readonly title = computed(() => ({ ride: 'Plan your ride', reserve: 'Reserve a ride', package: 'Send a package', hourly: 'A car by the hour' })[this.booking.service()] ?? SERVICES[0].name);
  /** The first stop without a place. */
  protected readonly empty = computed(() => this.booking.stops().find((stop, index) => !stop.position && (index === 0 || this.booking.service() !== 'hourly'))?.id ?? null);
  protected readonly near = computed<readonly Place[]>(() => {
    const taken = new Set(this.booking.stops().map((stop) => stop.name));
    const own = [...(this.empty() === 'from' ? [HERE] : []), ...this.account.saved(), ...this.account.recent()].filter((place) => !taken.has(place.name));
    return own.filter((place, index) => own.findIndex((one) => one.name === place.name) === index);
  });

  protected later(later: boolean): void {
    this.booking.when.set(later ? this.soonest : null);
  }

  protected aim(stop: string): void {
    this.booking.aiming.set(stop);
    if (this.booking.shell()?.isPhone()) this.booking.shell()?.folded.set(true);
  }
}
