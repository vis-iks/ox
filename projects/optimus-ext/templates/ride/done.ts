import { Component, inject } from '@angular/core';
import { formatDistance } from 'optimus-ext/geo';
import { LOOK } from './look';
import { Rate } from './rate';
import { Receipt } from './receipt';
import { Rides } from './rides';

/** You are there: the receipt, and what you thought of it. */
@Component({
  selector: 'ox-ride-done',
  imports: [Rate, Receipt],
  template: `
    @if (rides.live(); as ride) {
      <header><i class="pi pi-check-circle" aria-hidden="true"></i><span class="text"><h2>{{ ride.parcel ? ride.parcel.name + ' has it' : 'You are there' }}</h2><span class="muted">{{ ride.stops.at(-1)?.name }}, {{ distance(ride.way.metres) }}, {{ minutes(ride.way.seconds) }} minutes</span></span></header>
      <ox-ride-receipt [ride]="ride" />
      <ox-ride-rate [ride]="ride" (onDone)="rides.close($event.stars, $event.tip, $event.thanks)" />
    }
  `,
  styles: [LOOK, `
    header { display: flex; align-items: center; gap: 0.75rem; padding-bottom: 0.25rem; }
    header i { color: var(--p-primary-color); font-size: 1.75rem; }
  `],
})
export class RideDone {
  protected readonly rides = inject(Rides);
  protected readonly distance = formatDistance;

  protected minutes(seconds: number): number {
    return Math.max(1, Math.round(seconds / 60));
  }
}
