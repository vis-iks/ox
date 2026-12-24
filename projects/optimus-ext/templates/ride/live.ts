import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { Avatar } from '@openng/optimus-ui/avatar';
import { Button } from '@openng/optimus-ui/button';
import { OxLiveStatus } from 'optimus-ext/live-status';
import { OxNameColor } from 'optimus-ext/name-color';
import { OxStopList } from 'optimus-ext/stop-list';
import { Account } from './account';
import { CallDialog } from './call';
import { CancelDialog } from './cancel';
import { ChangeDialog } from './change';
import { Chat } from './chat';
import { carOf } from './data';
import { LOOK } from './look';
import { euro } from './money';
import { Rides } from './rides';
import { SafetyDialog } from './safety';

/** The ride that is on: what happens now, who drives, and everything you may want to do about it. */
@Component({
  selector: 'ox-ride-live',
  host: { '[class.chat]': 'chatting()' },
  imports: [Avatar, Button, CallDialog, CancelDialog, ChangeDialog, Chat, DatePipe, OxLiveStatus, OxNameColor, OxStopList, SafetyDialog],
  template: `
    @if (rides.live(); as ride) {
      @if (chatting()) {
        <ox-ride-chat (onClose)="chatting.set(false)" (onCall)="calling.set(true)" />
      } @else {
        <ox-live-status [parts]="ride.service === 'package' ? 4 : 3" [heading]="now().heading" [detail]="now().detail" [progress]="now().progress" />
        @if (ride.driver; as driver) {
          <div class="driver">
            <p-avatar shape="circle" size="large" [label]="driver.name.charAt(0)" [oxNameColor]="driver.name" aria-hidden="true" />
            <span class="text"><strong>{{ driver.name }}</strong><span class="muted"><i class="pi pi-star-fill star" aria-hidden="true"></i> {{ driver.stars.toFixed(1) }} · {{ driver.trips.toLocaleString('en') }} rides</span><span class="muted">Speaks {{ driver.speaks }}</span></span>
            <span class="car"><span class="plate">{{ driver.plate }}</span><span class="muted">{{ driver.car }}</span></span>
          </div>
          <div class="acts">
            <p-button class="wide grow" size="small" severity="secondary" [outlined]="true" icon="pi pi-comment" [label]="rides.unread() ? 'Message (' + rides.unread() + ')' : 'Message'" (onClick)="chatting.set(true)" />
            <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-phone" ariaLabel="Call the driver" (onClick)="calling.set(true)" />
            <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-shield" label="Safety" (onClick)="safe.set(true)" />
          </div>
          @if (account.askCode() && rides.phase() !== 'driving') {
            <div class="code"><span class="text"><strong>Your code</strong><span class="muted">Say it when you get in, so that you sit in the right car.</span></span><span class="digits" [attr.aria-label]="ride.code.split('').join(' ')">{{ ride.code }}</span></div>
          }
        }
        @if (rides.phase() === 'here') {
          <p class="wait" role="status"><i class="pi pi-clock" aria-hidden="true"></i>The driver waits 3 minutes for free. After that it is € 0.40 a minute.</p>
        }
        <div class="line between title"><h3>{{ ride.parcel ? 'Your package' : ride.hours ? ride.hours + ' hours' : 'Your ride' }}</h3>
          @if (!ride.hours) { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-pencil" label="Change" (onClick)="changing.set(true)" /> }
        </div>
        @if (ride.hours) { <p>From {{ ride.stops[0].name }}. Tell the driver where to go next.</p> }
        @else {
          <ox-stop-list [stops]="ride.stops"><ng-template #stop let-stop let-last="last"><span class="text"><span>{{ stop.name }}</span>@if (last) {<span class="muted">Around {{ there() | date: 'HH:mm' }}</span>}</span></ng-template></ox-stop-list>
        }
        @if (ride.parcel; as parcel) { <p class="muted">{{ parcel.what }}, for {{ parcel.name }}, {{ parcel.phone }}. {{ parcel.inPerson ? 'Only handed over in person.' : 'May be left at the door.' }}</p> }
        @if (ride.who) { <p class="muted">For {{ ride.who }}, who gets the messages too.</p> }
        @if (ride.note) { <p class="muted">Your note: {{ ride.note }}</p> }
        <div class="line between paid"><span class="text"><span>{{ car() }}</span><span class="muted">{{ ride.pay }}</span></span><strong class="number">{{ euro(ride.price.total) }}</strong></div>
        @if (rides.phase() !== 'driving') {
          <p-button class="wide" severity="danger" [text]="true" [label]="ride.parcel ? 'Cancel the package' : 'Cancel the ride'" (onClick)="cancelling.set(true)" />
        }
      }
      <ox-ride-call [(open)]="calling" />
      <ox-ride-safety [(open)]="safe" (onCall)="calling.set(true)" />
      <ox-ride-change [(open)]="changing" />
      <ox-ride-cancel [(open)]="cancelling" />
    }
  `,
  styles: [LOOK, `
    :host(.chat) { grid-template-rows: minmax(0, 1fr); gap: 0; }
    .driver { display: flex; align-items: center; gap: 0.75rem; }
    .driver strong { font-weight: 600; }
    .driver .text { gap: 0; }
    .car { display: grid; justify-items: end; gap: 0.25rem; }
    .acts { display: flex; gap: 0.5rem; }
    .code { display: flex; align-items: center; gap: 1rem; padding: 0.75rem 1rem; border-radius: var(--p-content-border-radius); background: var(--p-content-hover-background); }
    .code strong { font-weight: 500; }
    .digits { font-size: 1.5rem; font-weight: 600; font-variant-numeric: tabular-nums; letter-spacing: 0.125em; }
    .wait { display: flex; gap: 0.625rem; padding: 0.75rem 1rem; border-radius: var(--p-content-border-radius); background: color-mix(in srgb, var(--p-amber-500) 14%, transparent); font-size: 0.875rem; }
    .wait i { padding-top: 0.25rem; color: var(--p-amber-500); }
    .title { margin-top: 0.25rem; }
    .paid { padding-top: 0.75rem; border-top: 1px solid var(--p-content-border-color); }
    .paid strong { font-weight: 600; }
    ox-stop-list .text { padding-block: 0.375rem; }
  `],
})
export class LiveRide {
  protected readonly account = inject(Account);
  protected readonly rides = inject(Rides);
  protected readonly euro = euro;
  protected readonly chatting = signal(false);
  protected readonly calling = signal(false);
  protected readonly safe = signal(false);
  protected readonly changing = signal(false);
  protected readonly cancelling = signal(false);
  protected readonly car = computed(() => carOf(this.rides.live()?.car ?? '').name);
  protected readonly there = computed(() => new Date(Date.now() + (this.rides.minutes() + (this.rides.phase() === 'driving' ? 0 : (this.rides.live()?.way.seconds ?? 0) / 60)) * 60_000));
  /** What the card says at this moment. */
  protected readonly now = computed(() => {
    const [ride, phase, minutes] = [this.rides.live(), this.rides.phase(), this.rides.minutes()];
    const [part, goal] = [Math.round(this.rides.part() * 50) / 50, ride?.stops.at(-1)?.name];
    const [from, first] = [ride?.stops[0].name, ride?.driver?.name.split(' ')[0]];
    if (ride?.parcel) {
      if (phase === 'finding') return { heading: 'Looking for a courier', detail: 'This takes less than a minute', progress: 0.1 };
      if (phase === 'coming') return { heading: `${first} picks it up in ${minutes} min`, detail: `At ${from}`, progress: (1 + part) / 4 };
      if (phase === 'here') return { heading: `${first} is at the door`, detail: 'Hand over the package', progress: 0.5 };
      return { heading: `With ${ride.parcel.name} in ${minutes} min`, detail: `On the way to ${goal}`, progress: (2 + part * 2) / 4 };
    }
    if (phase === 'finding') return { heading: 'Looking for a driver', detail: 'This takes less than a minute', progress: 0.1 };
    if (phase === 'coming') return { heading: `${first} is there in ${minutes} min`, detail: `Wait at ${from}`, progress: (1 + part) / 3 };
    if (phase === 'here') return { heading: `${first} is here`, detail: `At ${from}. Look for ${ride?.driver?.plate}`, progress: 2 / 3 };
    return { heading: ride?.hours ? 'The car is yours' : `${minutes} min to ${goal}`, detail: ride?.hours ? `Until ${new Date(Date.now() + ride.hours * 3_600_000).toTimeString().slice(0, 5)}` : 'Have a good ride', progress: (2 + part) / 3 };
  });
}
