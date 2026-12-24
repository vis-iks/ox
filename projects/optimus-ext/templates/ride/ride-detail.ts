import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Avatar } from '@openng/optimus-ui/avatar';
import { Button } from '@openng/optimus-ui/button';
import { Rating } from '@openng/optimus-ui/rating';
import { Tag } from '@openng/optimus-ui/tag';
import { Textarea } from '@openng/optimus-ui/textarea';
import { OxDatetimePicker } from 'optimus-ext/datetime-picker';
import { formatDistance } from 'optimus-ext/geo';
import { OxNameColor } from 'optimus-ext/name-color';
import { OxStopList } from 'optimus-ext/stop-list';
import { Booking, localTime } from './booking';
import { HELP, type Ride, carOf } from './data';
import { LOOK } from './look';
import { Notices } from './notice';
import { Rate } from './rate';
import { Receipt } from './receipt';
import { Rides } from './rides';
import { RoutePicture } from './route-picture';

/** One ride from Activity: the way, the driver, the receipt, and help afterwards. A planned one can still change. */
@Component({
  selector: 'ox-ride-detail',
  imports: [Avatar, Button, DatePipe, FormsModule, OxDatetimePicker, OxNameColor, OxStopList, Rate, Rating, Receipt, RoutePicture, Tag, Textarea],
  host: { '(keydown.escape)': 'back()' },
  template: `
    @let it = ride();
    <p-button class="back" size="small" severity="secondary" [text]="true" icon="pi pi-arrow-left" label="All rides" (onClick)="back()" />
    <ox-ride-route [path]="it.way.path" />
    <div class="line between"><h2>{{ it.at | date: 'EEE d MMMM, HH:mm' }}</h2>@if (it.state === 'cancelled') { <p-tag severity="secondary" value="Cancelled" /> }</div>
    <span class="muted">{{ car() }}, {{ distance(it.way.metres) }}{{ it.who ? ', for ' + it.who : '' }}{{ it.state === 'cancelled' ? '. ' + it.note : '' }}</span>
    <ox-stop-list [stops]="it.stops"><ng-template #stop let-stop><span class="stop">{{ stop.name }}</span></ng-template></ox-stop-list>
    @if (it.state === 'planned') {
      @if (moving()) {
        <ox-datetime-picker ariaLabel="Pick-up time" [clearable]="false" [minuteStep]="15" [min]="soonest" [ngModel]="time()" (ngModelChange)="move($event)" />
      }
      <div class="line">
        <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-calendar-clock" [label]="moving() ? 'Done' : 'Another time'" (onClick)="moving.set(!moving())" />
        <p-button size="small" severity="danger" [text]="true" label="Cancel the reservation" (onClick)="booking.shell()?.returnFocus(); rides.drop(it.id)" />
      </div>
      @if (it.note) { <span class="muted">Your note: {{ it.note }}</span> }
      <ox-ride-receipt [ride]="it" />
    } @else {
      <div class="line">
        <p-button size="small" icon="pi pi-replay" label="Book again" (onClick)="booking.repeat(it)" />
        <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-sort-alt" label="The way back" (onClick)="booking.repeat(it, true)" />
      </div>
      @if (it.driver; as driver) {
        <div class="driver"><p-avatar shape="circle" [label]="driver.name.charAt(0)" [oxNameColor]="driver.name" aria-hidden="true" /><span class="text"><span>{{ driver.name }}</span><span class="muted">{{ driver.car }}, {{ driver.plate }}</span></span>
          @if (it.stars) { <p-rating readonly ariaLabel="Your stars" [ngModel]="it.stars" /> }
        </div>
      }
      @if (it.state === 'done' && !it.stars) { <ox-ride-rate [ride]="it" (onDone)="rides.patch(it.id, $event)" /> }
      @if (it.price.total) {
        <h3>Receipt</h3>
        <ox-ride-receipt [ride]="it" />
        <p-button class="back" size="small" severity="secondary" [text]="true" icon="pi pi-envelope" label="Send the receipt by mail" (onClick)="notices.say('The receipt is in your mail')" />
      }
      <h3>Help</h3>
      <ul class="rows">
        @for (own of help; track own.id) {
          <li class="row"><i [class]="asking() === own.id ? 'pi pi-chevron-down' : 'pi pi-chevron-right'" aria-hidden="true"></i><button type="button" class="main" [attr.aria-expanded]="asking() === own.id" (click)="ask(own.id)">{{ own.title }}</button></li>
          @if (asking() === own.id) {
            <li class="ask">
              @if (own.id === 'lost' && it.lost) { <p>{{ it.lost }}</p> }
              @else {
                <p class="muted">{{ own.text }}</p>
                <textarea pTextarea rows="3" [attr.aria-label]="own.title" [placeholder]="own.id === 'lost' ? 'What is it, and what does it look like?' : 'What happened?'" [ngModel]="words()" (ngModelChange)="words.set($event)"></textarea>
                <p-button size="small" label="Send" [disabled]="!words().trim()" (onClick)="send(own.id)" />
              }
            </li>
          }
        }
      </ul>
    }
  `,
  styles: [LOOK, `
    ox-ride-route { height: 9rem; }
    .stop { line-height: 2; }
    .driver { display: flex; align-items: center; gap: 0.75rem; padding-block: 0.75rem; border-block: 1px solid var(--p-content-border-color); }
    p-rating { --p-rating-icon-size: 0.875rem; }
    .ask { display: grid; justify-items: start; gap: 0.5rem; padding: 0 0.5rem 0.75rem 2.5rem; }
    textarea { box-sizing: border-box; width: 100%; }
  `],
})
export class RideDetail {
  protected readonly booking = inject(Booking);
  protected readonly rides = inject(Rides);
  protected readonly notices = inject(Notices);
  readonly ride = input.required<Ride>();
  protected readonly distance = formatDistance;
  protected readonly help = [{ id: 'lost', title: 'I left something in the car', text: 'We ask the driver, and tell you when it is found. Bringing it back costs € 12.' }, ...HELP];
  protected readonly moving = signal(false);
  protected readonly asking = signal<string | null>(null);
  protected readonly words = signal('');
  protected readonly soonest = localTime(new Date(Date.now() + 1_800_000));
  protected readonly time = computed(() => localTime(new Date(this.ride().at)));
  protected readonly car = computed(() => carOf(this.ride().car).name);

  protected back(): void {
    this.booking.shell()?.returnFocus();
    this.rides.openId.set(null);
  }

  protected move(time: string | null): void {
    if (time) this.rides.patch(this.ride().id, { at: new Date(time).getTime() });
  }

  protected ask(id: string): void {
    this.words.set('');
    this.asking.set(this.asking() === id ? null : id);
  }

  protected send(id: string): void {
    if (id === 'lost') this.rides.patch(this.ride().id, { lost: `We asked ${this.ride().driver?.name ?? 'the driver'} for "${this.words().trim()}". You hear from us today.` });
    else this.asking.set(null);
    this.words.set('');
    this.notices.say('Sent. You hear from us within a day');
  }
}
