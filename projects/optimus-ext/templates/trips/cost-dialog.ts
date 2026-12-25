import { Component, computed, inject, linkedSignal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { type AmountSplit, OxAmountSplit, OxAmountSplitParty, splitLeft } from 'optimus-ext/amount-split';
import { bookingWords } from './booking-kinds';
import { Bookings } from './bookings';
import { Costs } from './costs';
import { Desk } from './desk';
import { DIALOG } from './dialog';
import { KindChoice } from './kind-choice';
import { COST_KINDS } from './kinds';
import { LOOK } from './look';
import type { CostKind, Currency } from './model';
import { CURRENCIES, decimals, evenly, inEuro, money } from './money';
import { Face } from './parts';
import { Trips } from './trips';
import { isoDay, toDate } from './words';

/** Adds a cost, or changes one: what it was, who paid, and who takes which part of it. */
@Component({
  selector: 'ox-trips-cost-dialog',
  imports: [Button, DatePicker, DIALOG, Face, FormsModule, InputNumber, InputText, KindChoice, OxAmountSplit, OxAmountSplitParty, Select],
  template: `
    @let own = draft();
    <p-dialog closeAriaLabel="Close" [header]="own.id ? 'Change the cost' : 'Add a cost'" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(36rem, calc(100vw - 2rem))' }" [visible]="!!desk.cost()" (visibleChange)="desk.cost.set(null)">
      <form class="stack" (ngSubmit)="save()">
        <div class="field"><label for="trips-cost-what">What was it for?</label><input pInputText id="trips-cost-what" name="what" autocomplete="off" placeholder="Lunch at the market" [ngModel]="own.what" (ngModelChange)="set({ what: $event })" /></div>
        <div class="field">
          <label for="trips-cost-amount">Amount</label>
          <span class="line"><p-inputnumber class="grow" fluid inputId="trips-cost-amount" name="amount" locale="en-GB" [min]="0" [minFractionDigits]="cents()" [maxFractionDigits]="cents()" [ngModel]="own.amount" (ngModelChange)="set({ amount: $event })" /><p-select ariaLabel="Currency" appendTo="body" optionLabel="name" optionValue="id" [options]="$any(currencies)" [ngModel]="own.currency" [ngModelOptions]="{ standalone: true }" (ngModelChange)="set({ currency: $event })" /></span>
          @if (own.currency !== 'EUR' && own.amount) { <span class="small muted">About {{ euros() }}</span> }
        </div>
        <div class="field"><span class="label">Kind</span><ox-trips-kind-choice label="Kind of cost" [kinds]="kinds" [kind]="own.kind" (kindChange)="set({ kind: $any($event) })" /></div>
        <div class="two">
          <div class="field"><label for="trips-cost-by">Who paid</label><p-select fluid inputId="trips-cost-by" appendTo="body" optionLabel="name" optionValue="id" [options]="people()" [ngModel]="own.by" [ngModelOptions]="{ standalone: true }" (ngModelChange)="set({ by: $event })" /></div>
          <div class="field"><label for="trips-cost-day">Day</label><p-datepicker fluid inputId="trips-cost-day" name="day" appendTo="body" dateFormat="D d M yy" [firstDayOfWeek]="1" [ngModel]="own.day" (ngModelChange)="set({ day: $event })" /></div>
        </div>
        <div class="field"><span class="label">Split between</span>
          <ox-amount-split ariaLabel="Split between" locale="en-GB" [currency]="own.currency" [amount]="own.amount ?? 0" [parties]="people()" [ngModel]="own.split" [ngModelOptions]="{ standalone: true }" (ngModelChange)="set({ split: $event })">
            <ng-template oxAmountSplitParty let-party><ox-trips-face size="small" [id]="party.id" /><span>{{ party.name }}</span></ng-template>
          </ox-amount-split>
        </div>
        <button type="submit" hidden></button>
      </form>
      <ng-template #footer>
        @if (own.id) { <p-button severity="danger" [text]="true" icon="pi pi-trash" label="Remove" (onClick)="remove()" /> }
        <span class="missing">{{ missing() }}</span>
        <p-button severity="secondary" [text]="true" label="Cancel" (onClick)="desk.cost.set(null)" /><p-button [label]="own.id ? 'Save' : 'Add it'" [disabled]="!!missing()" (onClick)="save()" />
      </ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `
    p-select { min-width: 7rem; }
  `],
})
export class CostDialog {
  private readonly bookings = inject(Bookings);
  private readonly costs = inject(Costs);
  protected readonly desk = inject(Desk);
  private readonly trips = inject(Trips);
  protected readonly kinds = COST_KINDS;
  protected readonly currencies = CURRENCIES;

  protected readonly draft = linkedSignal<{ id?: string; what: string; amount: number | null; currency: Currency; kind: CostKind; by: string; day: Date | null; split: AmountSplit; booking?: string }>(() => {
    const form = this.desk.cost();
    return untracked(() => {
      const [own, booking, trip] = [this.costs.get(form?.id), this.bookings.get(form?.booking), this.trips.current()];
      if (own) return { ...own, day: toDate(own.day) };
      return { what: booking?.title ?? '', amount: null, currency: trip?.currency ?? 'EUR', kind: booking ? bookingWords(booking.kind).cost : 'food', by: this.desk.viewer(), day: toDate(this.desk.today()), split: evenly(...(trip ? this.trips.travellers(trip) : [])), booking: booking?.id };
    });
  });
  /** Those who go along, and whoever has a part in it already. */
  protected readonly people = computed(() => {
    const [trip, own] = [this.trips.current(), this.draft()];
    return [...new Set([...(trip ? this.trips.travellers(trip) : []), own.by, ...Object.keys(own.split.parts)])].map((id) => this.desk.person(id));
  });
  protected readonly cents = computed(() => decimals(this.draft().currency));
  protected readonly euros = computed(() => money(inEuro(this.draft().amount ?? 0, this.draft().currency)));
  protected readonly missing = computed(() => {
    const { what, amount, day, split, currency } = this.draft();
    if (!what.trim()) return 'What was it for?';
    if (!amount) return 'How much was it?';
    if (!day) return 'On which day?';
    if (!Object.values(split.parts).some((part) => part > 0)) return 'Who takes part?';
    const left = splitLeft(amount, split, this.cents());
    return left ? (left > 0 ? `${money(left, currency)} to split` : `${money(-left, currency)} too much`) : '';
  });

  protected set(patch: Partial<ReturnType<typeof this.draft>>): void {
    this.draft.update((all) => ({ ...all, ...patch }));
  }
  protected save(): void {
    const trip = this.trips.current();
    if (this.missing() || !trip) return;
    const { day, amount, what, ...own } = this.draft();
    this.costs.save({ ...own, trip: trip.id, what: what.trim(), amount: amount!, day: isoDay(day!) });
    this.desk.cost.set(null);
    if (!own.id) this.desk.say(`${what.trim()} is in the costs`);
  }
  protected remove(): void {
    const own = this.costs.get(this.draft().id);
    this.desk.cost.set(null);
    if (own) this.costs.remove(own);
  }
}
