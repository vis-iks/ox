import { Component, computed, inject, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { Textarea } from '@openng/optimus-ui/textarea';
import { Desk } from './desk';
import { DIALOG } from './dialog';
import { LOOK } from './look';
import type { Currency, Picture } from './model';
import { CURRENCIES } from './money';
import { PictureView } from './parts';
import type { Light, Scene } from './pictures';
import { Trips } from './trips';
import { Whole } from './whole';
import { isoDay, toDate } from './words';

const COVERS: readonly (readonly [Scene, Light])[] = [['gate', 'gold'], ['temple', 'mist'], ['tower', 'dusk'], ['bridge', 'gold'], ['street', 'gold'], ['castle', 'mist'], ['hills', 'gold'], ['sea', 'day'], ['road', 'mist'], ['skyline', 'night'], ['garden', 'day'], ['market', 'dusk']];

/** The settings of a trip: its name, days, picture, budget and how you get around. */
@Component({
  selector: 'ox-trips-settings',
  imports: [Button, DatePicker, DIALOG, FormsModule, InputNumber, InputText, PictureView, Select, Textarea],
  template: `
    @let own = draft();
    <p-dialog closeAriaLabel="Close" header="Change the trip" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(40rem, calc(100vw - 2rem))' }" [visible]="!!trip()" (visibleChange)="desk.trip.set(null)">
      <form class="stack" (ngSubmit)="save()">
        <div class="field"><label for="trips-set-name">Name</label><input pInputText id="trips-set-name" name="name" autocomplete="off" [ngModel]="own.name" (ngModelChange)="set({ name: $event })" /></div>
        <div class="two">
          <div class="field"><label for="trips-set-from">First day</label><p-datepicker fluid showClear inputId="trips-set-from" name="from" appendTo="body" dateFormat="D d M yy" [firstDayOfWeek]="1" [ngModel]="own.from" (ngModelChange)="begin($event)" /></div>
          <div class="field"><label for="trips-set-to">Last day</label><p-datepicker fluid showClear inputId="trips-set-to" name="to" appendTo="body" dateFormat="D d M yy" [firstDayOfWeek]="1" [minDate]="own.from" [ngModel]="own.to" (ngModelChange)="set({ to: $event })" /></div>
        </div>
        @if (moved()) { <p class="small muted">The plan moves along with the first day. What is booked stays on its own day.</p> }
        <div class="field"><label for="trips-set-note">Note</label><textarea pTextarea id="trips-set-note" name="note" rows="2" [autoResize]="true" [ngModel]="own.note" (ngModelChange)="set({ note: $event })"></textarea></div>
        <div class="two">
          <div class="field"><label for="trips-set-budget">Budget, in euros</label><p-inputnumber fluid inputId="trips-set-budget" name="budget" mode="currency" currency="EUR" locale="en-GB" [maxFractionDigits]="0" [min]="0" [step]="100" [ngModel]="own.budget || null" (ngModelChange)="set({ budget: $event ?? 0 })" /></div>
          <div class="field"><label for="trips-set-currency">You pay there in</label><p-select fluid inputId="trips-set-currency" name="currency" appendTo="body" optionLabel="name" optionValue="id" [options]="$any(currencies)" [ngModel]="own.currency" (ngModelChange)="set({ currency: $event })" /></div>
        </div>
        <div class="field"><label for="trips-set-means">Further than a walk you go</label><p-select fluid inputId="trips-set-means" name="means" appendTo="body" optionLabel="name" optionValue="id" [options]="$any(means)" [ngModel]="own.means" (ngModelChange)="set({ means: $event })" /></div>
        <div class="field"><span class="label">Picture</span><div class="covers" role="group" aria-label="Picture">@for (cover of covers(); track $index) { <button type="button" [attr.aria-label]="'Picture ' + ($index + 1)" [attr.aria-pressed]="same(cover, own.picture)" (click)="set({ picture: cover })"><ox-trips-picture [of]="cover" /></button> }</div></div>
        <button type="submit" hidden></button>
      </form>
      <ng-template #footer><span class="missing">{{ missing() }}</span><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="desk.trip.set(null)" /><p-button label="Save" [disabled]="!!missing()" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `
    .covers { display: grid; grid-template-columns: repeat(auto-fill, minmax(5.5rem, 1fr)); gap: 0.5rem; padding: 0.125rem; }
    .covers button { padding: 0; border: 0; border-radius: var(--p-content-border-radius); background: none; overflow: clip; cursor: pointer; }
    .covers [aria-pressed='true'] { box-shadow: 0 0 0 2px var(--p-content-background), 0 0 0 4px var(--p-primary-color); }
    .covers button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .covers ox-trips-picture { height: 3.5rem; }
  `],
})
export class TripSettings {
  protected readonly desk = inject(Desk);
  private readonly trips = inject(Trips);
  private readonly whole = inject(Whole);
  protected readonly currencies = CURRENCIES;
  protected readonly means = [{ id: 'transit', name: 'With public transport' }, { id: 'car', name: 'By car' }];
  protected readonly trip = computed(() => this.trips.get(this.desk.trip()?.id));
  protected readonly draft = linkedSignal<{ name: string; from: Date | null; to: Date | null; note: string; budget: number; currency: Currency; means: 'transit' | 'car'; picture: Picture }>(() => {
    const own = this.trip();
    return { name: own?.name ?? '', from: own?.from ? toDate(own.from) : null, to: own?.to ? toDate(own.to) : null, note: own?.note ?? '', budget: own?.budget ?? 0, currency: own?.currency ?? 'EUR', means: own?.means ?? 'transit', picture: own?.picture ?? COVERS[0] };
  });
  /** The picture it has comes first, also when it is one of your own. */
  protected readonly covers = computed<readonly Picture[]>(() => { const own = this.trip()?.picture; return own && !COVERS.some((cover) => this.same(cover, own)) ? [own, ...COVERS] : COVERS; });
  protected readonly moved = computed(() => { const [trip, { from }] = [this.trip(), this.draft()]; return !!trip?.from && !!from && isoDay(from) !== trip.from; });
  protected readonly missing = computed(() => {
    const { name, from, to } = this.draft();
    return !name.trim() ? 'It needs a name' : !!from !== !!to ? 'Pick both days, or none' : from && to && to < from ? 'It ends before it begins' : !from && this.trip()?.from ? 'A trip with days keeps them' : '';
  });
  protected readonly same = (a: Picture, b: Picture): boolean => String(a) === String(b);

  protected set(patch: Partial<ReturnType<typeof this.draft>>): void {
    this.draft.update((all) => ({ ...all, ...patch }));
  }
  /** The trip stays as long as it was. */
  protected begin(from: Date | null): void {
    const { from: before, to } = this.draft();
    const days = before && to ? Math.round((to.getTime() - before.getTime()) / 86_400_000) : 0;
    this.set({ from, to: from && to && before ? toDate(isoDay(new Date(from.getFullYear(), from.getMonth(), from.getDate() + days))) : to });
  }
  protected save(): void {
    const trip = this.trip();
    if (!trip || this.missing()) return;
    const { from, to, name, ...own } = this.draft();
    this.trips.update(trip.id, { ...own, name: name.trim() });
    this.desk.trip.set(null);
    if (from && to && (isoDay(from) !== trip.from || isoDay(to) !== trip.to)) this.whole.setDays(this.trips.get(trip.id)!, isoDay(from), isoDay(to));
    else this.desk.say('The trip is changed');
  }
}
