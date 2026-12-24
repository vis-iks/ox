import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Account } from './account';
import { Booking } from './booking';
import { type Place, SERVICES } from './data';
import { LOOK } from './look';
import { Rides } from './rides';

/** Where to: the services, your places, where you went before and what is planned. */
@Component({
  selector: 'ox-ride-home',
  imports: [Button, DatePipe],
  template: `
    <button type="button" class="ask" (click)="booking.begin('ride')"><i class="pi pi-search" aria-hidden="true"></i>Where to?</button>
    <ul class="services">
      @for (service of services; track service.id) {
        <li><button type="button" (click)="booking.begin(service.id)"><i [class]="service.icon" aria-hidden="true"></i><strong>{{ service.name }}</strong><span class="muted">{{ service.text }}</span></button></li>
      }
    </ul>
    @if (next(); as ride) {
      <div class="next">
        <i class="pi pi-calendar-clock" aria-hidden="true"></i>
        <span class="text"><strong>{{ ride.at | date: 'EEEE HH:mm' }}</strong><span class="muted short">To {{ ride.stops.at(-1)?.name }}</span></span>
        <p-button size="small" severity="secondary" [outlined]="true" label="Look" (onClick)="rides.openId.set(ride.id); booking.panel.set('activity')" />
      </div>
    }
    <h3>Your places</h3>
    <ul class="rows">
      @for (place of account.saved(); track place.id) {
        <li class="row"><i [class]="place.icon" aria-hidden="true"></i><span class="text"><button type="button" class="main" (click)="go(place)">{{ place.name }}</button><span class="muted short">{{ place.address }}</span></span></li>
      }
      <li class="row"><i class="pi pi-plus" aria-hidden="true"></i><button type="button" class="main" (click)="booking.panel.set('account')">Add or change a place</button></li>
    </ul>
    <h3>Again to</h3>
    <ul class="rows">
      @for (place of account.recent().slice(0, 4); track place.id) {
        <li class="row"><i class="pi pi-history" aria-hidden="true"></i><span class="text"><button type="button" class="main" (click)="go(place)">{{ place.name }}</button><span class="muted short">{{ place.address }}</span></span></li>
      }
    </ul>
  `,
  styles: [LOOK, `
    .ask { display: flex; align-items: center; gap: 0.75rem; padding: 0.875rem 1rem; border: 1px solid var(--p-inputtext-border-color); border-radius: var(--p-content-border-radius); background: var(--p-content-background); color: var(--p-text-muted-color); font: inherit; font-size: 1.125rem; text-align: start; cursor: text; box-shadow: var(--p-overlay-select-shadow); }
    .ask:hover { border-color: var(--p-inputtext-hover-border-color); }
    .ask i { color: var(--p-text-color); }
    .services { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; }
    .services button { display: grid; grid-template-columns: auto 1fr; align-items: center; gap: 0.125rem 0.75rem; width: 100%; padding: 0.75rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
    .services button:hover { background: var(--p-content-hover-background); }
    :is(.services button, .ask):focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .services i { grid-row: span 2; color: var(--p-primary-color); font-size: 1.25rem; }
    .services strong { font-weight: 500; }
    .next { display: flex; align-items: center; gap: 0.75rem; padding: 0.75rem; border-radius: var(--p-content-border-radius); background: var(--p-content-hover-background); }
    .next i { color: var(--p-primary-color); }
    .next strong { font-weight: 500; }
  `],
})
export class RideHome {
  protected readonly account = inject(Account);
  protected readonly booking = inject(Booking);
  protected readonly rides = inject(Rides);
  protected readonly services = SERVICES;
  protected readonly next = computed(() => this.rides.planned()[0] ?? null);

  protected go(place: Place): void {
    this.booking.begin('ride', place);
  }
}
