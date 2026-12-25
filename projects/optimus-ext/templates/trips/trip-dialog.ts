import { Component, computed, inject, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Step, StepList, Stepper } from '@openng/optimus-ui/stepper';
import { GUIDES } from './data-guides';
import { Desk } from './desk';
import { DIALOG } from './dialog';
import { InviteList } from './invite-list';
import { CITIES, DESTINATIONS } from './kinds';
import { LOOK } from './look';
import type { CityId, Member } from './model';
import { PictureView } from './parts';
import { PICTURES, Trips } from './trips';
import { Whole } from './whole';
import { addDays, count, daysBetween, isoDay, listed, span, toDate } from './words';

/** A new trip in three steps: where, when and who. All of it can be changed later. */
@Component({
  selector: 'ox-trips-trip-dialog',
  imports: [Button, DatePicker, DIALOG, FormsModule, InputNumber, InputText, InviteList, PictureView, SelectButton, Step, StepList, Stepper],
  template: `
    <p-dialog closeAriaLabel="Close" header="New trip" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(44rem, calc(100vw - 2rem))' }" [visible]="open()" (visibleChange)="desk.trip.set(null)">
      <div class="stack body">
        <p-stepper [value]="step()"><p-step-list><p-step [value]="1" (click)="go(1)">Where</p-step><p-step [value]="2" (click)="go(2)">When</p-step><p-step [value]="3" (click)="go(3)">Who</p-step></p-step-list></p-stepper>
        <form class="stack" (ngSubmit)="next()">
          @switch (step()) {
            @case (1) {
              @if (guide(); as own) { <p class="muted">With the {{ words(places(), 'place') }} of “{{ own.title }}”.</p> }
              <div class="cities" role="group" aria-label="Where do you go?">
                @for (own of destinations; track own.id) { <button type="button" [attr.aria-pressed]="cities().includes(own.id)" (click)="pick(own.id)"><ox-trips-picture [of]="own.picture" /><span>{{ own.name }}<small>{{ own.country }}</small></span>@if (cities().includes(own.id)) { <b>{{ cities().indexOf(own.id) + 1 }}</b> }</button> }
              </div>
              <div class="field"><label for="trips-new-name">Name</label><input pInputText id="trips-new-name" name="name" autocomplete="off" placeholder="Where to, or what you call it" [ngModel]="name()" (ngModelChange)="name.set($event)" /></div>
            }
            @case (2) {
              <p-selectbutton ariaLabel="When" optionLabel="name" optionValue="id" [allowEmpty]="false" [options]="$any(whens)" [ngModel]="dated()" [ngModelOptions]="{ standalone: true }" (ngModelChange)="dated.set($event)" />
              @if (dated()) {
                <p-datepicker class="range" name="range" [inline]="true" selectionMode="range" [numberOfMonths]="months" [firstDayOfWeek]="1" [ngModel]="range()" (ngModelChange)="range.set($event)" />
                <p class="muted" aria-live="polite">{{ length() }}</p>
              } @else { <p class="muted">You collect places first, and pick the days when you know them.</p> }
              <div class="field"><label for="trips-new-budget">Budget for all of you, if you want one</label><p-inputnumber inputId="trips-new-budget" name="budget" mode="currency" currency="EUR" locale="en-GB" [maxFractionDigits]="0" [min]="0" [step]="100" [ngModel]="budget()" (ngModelChange)="budget.set($event)" /></div>
            }
            @case (3) { <ox-trips-invite-list [members]="members()" (onInvite)="invite($event.email, $event.right)" (onChange)="change($event.person, $event.right)" (onRemove)="remove($event)" /> }
          }
          <button type="submit" hidden></button>
        </form>
      </div>
      <ng-template #footer>
        @if (step() > 1) { <p-button severity="secondary" [text]="true" icon="pi pi-arrow-left" label="Back" (onClick)="step.set(step() - 1)" /> }
        <span class="missing">{{ missing() }}</span>
        <p-button severity="secondary" [text]="true" label="Cancel" (onClick)="desk.trip.set(null)" /><p-button [label]="step() < 3 ? 'Next' : 'Make the trip'" [disabled]="!!missing()" (onClick)="next()" />
      </ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `
    .body { min-height: 26rem; }
    .cities { display: grid; grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr)); gap: 0.75rem; }
    .cities button { position: relative; padding: 0; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: var(--p-content-background); color: inherit; font: inherit; text-align: start; overflow: clip; cursor: pointer; }
    .cities button:hover { background: var(--p-content-hover-background); }
    .cities button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .cities [aria-pressed='true'] { border-color: var(--p-primary-color); box-shadow: 0 0 0 1px var(--p-primary-color); }
    .cities ox-trips-picture { height: 4.5rem; }
    .cities span { display: grid; padding: 0.5rem 0.625rem; font-weight: 500; line-height: 1.35; }
    small { color: var(--p-text-muted-color); font-size: 0.8125rem; font-weight: 400; }
    b { position: absolute; inset: 0.375rem 0.375rem auto auto; display: grid; place-items: center; width: 1.5rem; height: 1.5rem; border-radius: 50%; background: var(--p-primary-color); color: var(--p-primary-contrast-color); font-size: 0.8125rem; }
    .range { display: block; overflow-x: auto; }
  `],
})
export class TripDialog {
  protected readonly desk = inject(Desk);
  private readonly trips = inject(Trips);
  private readonly whole = inject(Whole);
  protected readonly words = count;
  protected readonly whens = [{ id: true, name: 'We know the days' }, { id: false, name: 'Not yet' }];
  protected readonly months = matchMedia('(max-width: 40rem)').matches ? 1 : 2;
  protected readonly destinations = DESTINATIONS.map((id) => ({ ...CITIES[id], picture: PICTURES[id] ?? (['road', 'day'] as const) }));

  protected readonly open = computed(() => !!this.desk.trip() && !this.desk.trip()!.id);
  protected readonly step = linkedSignal(() => { this.desk.trip(); return 1; });
  protected readonly guide = computed(() => GUIDES.find(({ id }) => id === this.desk.trip()?.guide) ?? null);
  protected readonly places = computed(() => this.guide()?.parts.reduce((all, { places }) => all + places.length, 0) ?? 0);
  protected readonly cities = linkedSignal<readonly CityId[]>(() => { const city = this.desk.trip()?.city; return city ? [city] : []; });
  /** What the cities make of it, until somebody types a name. */
  protected readonly name = linkedSignal(() => listed(this.cities().map((id) => CITIES[id].name)));
  protected readonly dated = linkedSignal(() => this.open());
  protected readonly range = linkedSignal<Date[] | null>(() => { this.open(); const parts = this.guide()?.parts.length ?? 0; const from = addDays(this.desk.today(), 28); return parts > 1 ? [toDate(from), toDate(addDays(from, parts - 1))] : null; });
  protected readonly budget = linkedSignal<number | null>(() => { this.open(); return null; });
  protected readonly members = linkedSignal<readonly Member[]>(() => { this.open(); return [{ person: this.desk.viewer(), right: 'owner' }]; });

  private readonly days = computed(() => { const [from, to] = this.range() ?? []; return from && to ? { from: isoDay(from), to: isoDay(to) } : null; });
  protected readonly length = computed(() => { const days = this.days(); return days ? `${count(daysBetween(days.from, days.to) + 1, 'day')}, ${span(days.from, days.to)}` : 'Pick the first and the last day.'; });
  protected readonly missing = computed(() => (this.step() === 1 ? (!this.cities().length ? 'Where do you go?' : !this.name().trim() ? 'It needs a name' : '') : this.step() === 2 && this.dated() && !this.days() ? 'When do you go?' : ''));

  /** Back is always free; forward only when this step is done. */
  protected go(step: number): void {
    if (step < this.step() || !this.missing()) this.step.set(step);
  }
  protected pick(city: CityId): void {
    this.cities.update((all) => (all.includes(city) ? all.filter((own) => own !== city) : [...all, city]));
  }
  protected invite(email: string, right: Member['right']): void {
    const person = this.trips.known(email);
    this.members.update((all) => (all.some((own) => own.person === person.id) ? all : [...all, { person: person.id, right }]));
  }
  protected change(person: string, right: Member['right']): void {
    this.members.update((all) => all.map((own) => (own.person === person ? { ...own, right } : own)));
  }
  protected remove(person: string): void {
    this.members.update((all) => all.filter((own) => own.person !== person));
  }
  protected next(): void {
    if (this.missing()) return;
    if (this.step() < 3) return this.step.set(this.step() + 1);
    const days = this.dated() ? this.days() : null;
    const made = this.whole.begin({ name: this.name().trim(), cities: this.cities(), from: days?.from ?? null, to: days?.to ?? null, members: this.members(), budget: this.budget() ?? 0 }, this.desk.trip()?.guide);
    this.trips.welcome(made);
    this.desk.trip.set(null);
    this.desk.open(made.id);
    this.desk.say(`${made.name} is there. Add places on the left`);
  }
}
