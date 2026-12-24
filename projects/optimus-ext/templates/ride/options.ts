import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Message } from '@openng/optimus-ui/message';
import { Tag } from '@openng/optimus-ui/tag';
import { formatDistance } from 'optimus-ext/geo';
import { Account } from './account';
import { Booking } from './booking';
import { CarPicture } from './car-picture';
import { LOOK } from './look';
import { euro } from './money';
import { PackageForm } from './package-form';

/** Which car, for how much, how you pay, and what the driver should know. */
@Component({
  selector: 'ox-ride-options',
  imports: [Button, CarPicture, DatePipe, FormsModule, InputText, Message, PackageForm, Tag],
  template: `
    <p-button class="back" size="small" severity="secondary" [text]="true" icon="pi pi-arrow-left" [label]="path()" (onClick)="booking.back()" />
    @if (booking.busy() > 1) { <p-message severity="warn" icon="pi pi-bolt" size="small">It is busy: prices are {{ (booking.busy() - 1) * 100 }}% higher now.</p-message> }
    @if (booking.service() === 'package') { <ox-ride-package /> }
    <div role="radiogroup" aria-label="Kind of car" class="cars">
      @for (own of booking.quotes(); track own.car.id) {
        @let on = own === booking.quote();
        <label class="car" [class.on]="on">
          <input type="radio" name="car" [value]="own.car.id" [checked]="on" (change)="booking.pick(own.car.id)" />
          <ox-ride-car [shape]="own.car.shape" [color]="own.car.color" />
          <span class="text">
            <span class="name"><strong>{{ own.car.name }}</strong>@if (own.car.seats) {<span class="muted" [attr.aria-label]="own.car.seats + ' seats'"><i class="pi pi-user" aria-hidden="true"></i>{{ own.car.seats }}</span>}</span>
            <span class="muted">@if (booking.when() || booking.service() === 'hourly') {{{ own.car.text }}} @else {There {{ own.there | date: 'HH:mm' }} · {{ own.car.wait }} min away}</span>
          </span>
          <span class="price number"><strong>{{ euro(own.price.total) }}</strong>@if (own.before) {<s class="muted">{{ euro(own.before) }}</s>} @else if (own.car.id === cheapest()) {<p-tag severity="success" value="Lowest" />}</span>
          @if (on) {
            <span class="more">
              <button type="button" [attr.aria-expanded]="lines()" (click)="$event.preventDefault(); lines.set(!lines())">{{ lines() ? 'Less' : 'About this car and its price' }}</button>
              @if (lines()) {
                <span>{{ own.car.more }}</span>
                <span class="lines">@for (line of own.price.lines; track line.label) { <span>{{ line.label }}</span><span class="number">{{ euro(line.amount) }}</span> }</span>
              }
            </span>
          }
        </label>
      }
    </div>
    <input pInputText autocomplete="off" aria-label="Note to the driver" placeholder="Note to the driver" [ngModel]="booking.note()" (ngModelChange)="booking.note.set($event)" />
    <div class="foot">
      <button type="button" class="pay" (click)="booking.paying.set(true)">
        <i [class]="account.pay().icon" aria-hidden="true"></i><span class="text"><span>{{ account.pay().name }}</span>@if (booking.promo(); as promo) {<span class="muted">{{ promo.code }}: {{ promo.text }}</span>}</span><i class="pi pi-chevron-right" aria-hidden="true"></i>
      </button>
      @if (short()) { <span class="wrong" role="alert">Your balance is too low for this ride. Top it up, or pay in another way.</span> }
      <p-button class="wide" [label]="action()" [loading]="booking.ordering()" [disabled]="!booking.quote() || !booking.parcelReady() || short()" (onClick)="booking.order()" />
    </div>
  `,
  styles: [LOOK, `
    .cars { display: grid; gap: 0.25rem; margin-inline: -0.5rem; }
    .car { position: relative; display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 0 0.75rem; padding: 0.625rem 0.5rem; border: 1px solid transparent; border-radius: var(--p-content-border-radius); cursor: pointer; }
    .car:hover { background: var(--p-content-hover-background); }
    .car.on { border-color: var(--p-primary-color); background: var(--p-content-background); }
    .car:has(input:focus-visible) { outline: 2px solid var(--p-primary-color); outline-offset: 1px; }
    .car input { position: absolute; opacity: 0; }
    .name { display: flex; align-items: baseline; gap: 0.5rem; }
    .car strong { font-weight: 600; }
    .name .muted { display: inline-flex; align-items: baseline; gap: 0.25rem; }
    .name i { font-size: 0.75rem; }
    .price { display: grid; justify-items: end; align-self: start; gap: 0.125rem; }
    .more { display: grid; grid-column: 1 / -1; gap: 0.375rem; padding: 0.375rem 0 0 4.25rem; font-size: 0.875rem; }
    .more button { justify-self: start; padding: 0; border: 0; background: none; color: var(--p-primary-color); font: inherit; font-weight: 500; cursor: pointer; }
    .more button:hover { text-decoration: underline; }
    .lines { display: grid; grid-template-columns: 1fr auto; gap: 0.25rem 1rem; color: var(--p-text-muted-color); }
    .pay { display: flex; align-items: center; gap: 0.75rem; min-height: 2.5rem; margin-inline: -0.5rem; padding: 0.25rem 0.5rem; border: 0; border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
    .pay:hover { background: var(--p-content-hover-background); }
    .pay i { color: var(--p-text-muted-color); }
    :is(.pay, .more button):focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
  `],
})
export class RideOptions {
  protected readonly account = inject(Account);
  protected readonly booking = inject(Booking);
  protected readonly euro = euro;
  protected readonly lines = signal(false);
  protected readonly path = computed(() => (this.booking.service() === 'hourly' ? `${this.booking.hours()} hours from ${this.booking.stops()[0].name}` : `${this.booking.stops().at(-1)!.name}, ${formatDistance(this.booking.way()?.metres ?? 0)}`));
  protected readonly cheapest = computed(() => [...this.booking.quotes()].sort((a, b) => a.price.total - b.price.total)[0]?.car.id);
  protected readonly short = computed(() => this.account.pay().kind === 'balance' && this.account.balance() < (this.booking.quote()?.price.total ?? 0));
  protected readonly action = computed(() => {
    const name = this.booking.quote()?.car.name ?? '';
    if (this.booking.when()) return `Reserve ${name}`;
    return this.booking.service() === 'package' ? 'Send it now' : `Order ${name}`;
  });
}
