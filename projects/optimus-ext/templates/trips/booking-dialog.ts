import { Component, computed, inject, linkedSignal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { Textarea } from '@openng/optimus-ui/textarea';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { OxFileDrop } from 'optimus-ext/file-drop';
import { Atlas } from './atlas';
import { BOOKING_WORDS, bookingWords } from './booking-kinds';
import { Bookings } from './bookings';
import { Costs } from './costs';
import { Desk } from './desk';
import { DIALOG } from './dialog';
import { KindChoice } from './kind-choice';
import { LOOK } from './look';
import type { Booking, Currency, Trip } from './model';
import { CURRENCIES, decimals, evenly } from './money';
import { PlaceInput } from './place-input';
import { Plan } from './plan';
import { TimeField } from './time-field';
import { Trips } from './trips';
import { addDays, isoDay, toDate } from './words';

/** What the form holds; `Booking` is made of it when it is saved. */
interface Draft {
  readonly kind: Booking['kind'];
  readonly title: string;
  readonly by: string;
  readonly place: string;
  readonly toPlace: string;
  readonly day: Date | null;
  readonly toDay: Date | null;
  readonly time: string | null;
  readonly toTime: string | null;
  readonly code: string;
  readonly note: string;
  readonly held: boolean;
  readonly price: number | null;
  readonly currency: Currency;
  readonly files: Booking['files'];
}

/** Adds a booking, or changes one. What it asks depends on what you book; it goes to its days in the plan by itself. */
@Component({
  selector: 'ox-trips-booking-dialog',
  imports: [Button, DatePicker, DIALOG, FormsModule, InputNumber, InputText, KindChoice, OxFileDrop, PlaceInput, Select, Textarea, TimeField, ToggleSwitch],
  template: `
    @let own = draft();
    @let words = kind();
    <p-dialog closeAriaLabel="Close" [header]="own.id ? 'Change the booking' : 'Add a booking'" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(42rem, calc(100vw - 2rem))' }" [visible]="!!desk.booking()" (visibleChange)="desk.booking.set(null)">
      <form class="stack" (ngSubmit)="save()">
        <ox-trips-kind-choice label="What did you book?" [kinds]="kinds" [kind]="own.kind" (kindChange)="turn($event)" />
        <div class="two">
          <div class="field"><label for="trips-booking-title">Name</label><input pInputText id="trips-booking-title" name="title" autocomplete="off" [placeholder]="words.title" [ngModel]="own.title" (ngModelChange)="set({ title: $event })" /></div>
          <div class="field"><label for="trips-booking-by">{{ words.by }}</label><input pInputText id="trips-booking-by" name="by" autocomplete="off" [ngModel]="own.by" (ngModelChange)="set({ by: $event })" /></div>
        </div>
        <div class="end">
          <div class="field place"><label for="trips-booking-from">{{ words.same || !words.to ? 'Where' : words.from }}</label><ox-trips-place-input inputId="trips-booking-from" [kinds]="words.places" [place]="own.place" (placeChange)="where($event)" /></div>
          <div class="field"><label for="trips-booking-day">{{ words.same || !words.to ? words.from : 'Leaves' }}</label><p-datepicker fluid inputId="trips-booking-day" name="day" appendTo="body" dateFormat="D d M" [firstDayOfWeek]="1" [ngModel]="own.day" (ngModelChange)="begin($event)" /></div>
          <div class="field"><label for="trips-booking-time">At</label><ox-trips-time-field inputId="trips-booking-time" [time]="own.time" (timeChange)="set({ time: $event })" /></div>
        </div>
        @if (words.to) {
          <div class="end">
            @if (!words.same) { <div class="field place"><label for="trips-booking-to">{{ words.to }}</label><ox-trips-place-input inputId="trips-booking-to" [kinds]="words.places" [place]="own.toPlace" (placeChange)="set({ toPlace: $event })" /></div> } @else { <span class="place"></span> }
            <div class="field"><label for="trips-booking-today">{{ words.same ? words.to : 'Arrives' }}</label><p-datepicker fluid inputId="trips-booking-today" name="toDay" appendTo="body" dateFormat="D d M" [firstDayOfWeek]="1" [minDate]="own.day" [ngModel]="own.toDay" (ngModelChange)="set({ toDay: $event })" /></div>
            <div class="field"><label for="trips-booking-totime">At</label><ox-trips-time-field inputId="trips-booking-totime" [time]="own.toTime" (timeChange)="set({ toTime: $event })" /></div>
          </div>
        }
        <div class="two">
          <div class="field"><label for="trips-booking-code">Code</label><input pInputText id="trips-booking-code" name="code" autocomplete="off" placeholder="What they ask for at the desk" [ngModel]="own.code" (ngModelChange)="set({ code: $event })" /></div>
          @if (!own.id) {
            <div class="field"><label for="trips-booking-price">Price</label><span class="line"><p-inputnumber class="grow" fluid inputId="trips-booking-price" name="price" locale="en-GB" [min]="0" [maxFractionDigits]="cents()" [placeholder]="'Goes to the costs'" [ngModel]="own.price" (ngModelChange)="set({ price: $event })" /><p-select ariaLabel="Currency" appendTo="body" optionLabel="id" optionValue="id" [options]="$any(currencies)" [ngModel]="own.currency" [ngModelOptions]="{ standalone: true }" (ngModelChange)="set({ currency: $event })" /></span></div>
          }
        </div>
        <div class="field"><label for="trips-booking-note">Note</label><textarea pTextarea id="trips-booking-note" name="note" rows="2" [autoResize]="true" [ngModel]="own.note" (ngModelChange)="set({ note: $event })"></textarea></div>
        <div class="field">
          <span class="label">Files</span>
          @if (own.files.length) { <ul class="files">@for (file of own.files; track file.name) { <li class="line"><i class="pi pi-paperclip muted" aria-hidden="true"></i><a class="link cut grow" target="_blank" rel="noopener" [href]="file.href">{{ file.name }}</a><p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" [ariaLabel]="'Take ' + file.name + ' away'" (onClick)="drop(file.name)" /></li> }</ul> }
          <ox-file-drop size="small" accept="image/*,application/pdf" multiple hint="PDF or a photo" (onFiles)="attach($event)" />
        </div>
        <label class="line"><p-toggleswitch name="held" [ngModel]="own.held" (ngModelChange)="set({ held: $event })" />Not confirmed yet</label>
        <button type="submit" hidden></button>
      </form>
      <ng-template #footer>
        @if (own.id) { <p-button severity="danger" [text]="true" icon="pi pi-trash" label="Remove" (onClick)="remove()" /> }
        <span class="missing">{{ missing() }}</span>
        <p-button severity="secondary" [text]="true" label="Cancel" (onClick)="desk.booking.set(null)" /><p-button [label]="own.id ? 'Save' : 'Add it'" [disabled]="!!missing()" (onClick)="save()" />
      </ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `
    .end { display: grid; grid-template-columns: minmax(0, 1fr) 10rem 7rem; gap: 1rem; }
    .files { display: grid; gap: 0.25rem; }
    p-select { width: 6rem; }
    @media (max-width: 40rem) { .end { grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); } .place { grid-column: 1 / -1; } }
  `],
})
export class BookingDialog {
  private readonly atlas = inject(Atlas);
  private readonly bookings = inject(Bookings);
  private readonly costs = inject(Costs);
  protected readonly desk = inject(Desk);
  private readonly plan = inject(Plan);
  private readonly trips = inject(Trips);
  protected readonly kinds = BOOKING_WORDS;
  protected readonly currencies = CURRENCIES;

  protected readonly draft = linkedSignal<Draft & { readonly id?: string }>(() => {
    const form = this.desk.booking();
    const own = this.bookings.get(form?.id);
    const trip = untracked(() => this.trips.current());
    if (own) return { ...own, place: own.from.place, toPlace: own.to?.place ?? '', day: toDate(own.from.at.slice(0, 10)), toDay: own.to ? toDate(own.to.at.slice(0, 10)) : null, time: own.from.at.slice(11, 16) || null, toTime: own.to?.at.slice(11, 16) || null, held: own.state === 'held' || own.state === 'waiting', price: null, currency: trip?.currency ?? 'EUR' };
    const words = bookingWords((form?.kind as Booking['kind']) ?? 'plane');
    const day = form?.from ?? this.atlas.focus() ?? trip?.from ?? this.desk.today();
    const first = /^\d/.test(day) ? day : trip?.from ?? this.desk.today();
    return { kind: words.id, title: '', by: '', place: '', toPlace: '', day: toDate(first), toDay: toDate(form?.to ?? (words.same ? addDays(first, 1) : first)), time: words.times[0], toTime: words.times[1] ?? null, code: '', note: '', held: false, price: null, currency: trip?.currency ?? 'EUR', files: [] };
  });
  protected readonly kind = computed(() => bookingWords(this.draft().kind));
  protected readonly cents = computed(() => decimals(this.draft().currency));
  protected readonly missing = computed(() => {
    const { title, place, toPlace, day, toDay, time, toTime } = this.draft();
    const { to, same } = this.kind();
    if (!title.trim() && !place) return 'It needs a name';
    if (!place) return 'Where is it?';
    if (!day) return 'On which day?';
    if (!to) return '';
    if (!same && !toPlace) return 'Where does it go?';
    if (!toDay) return 'When does it end?';
    // A flight to the west can land before it left, by the clocks: within a day that is fine.
    return toDay < day || (same && isoDay(toDay) === isoDay(day) && (toTime ?? '') <= (time ?? '')) ? 'It ends before it begins' : '';
  });

  protected set(patch: Partial<Draft>): void {
    this.draft.update((all) => ({ ...all, ...patch }));
  }
  /** Another kind: its usual times, unless somebody chose their own. */
  protected turn(kind: string): void {
    const [before, after, own] = [this.kind(), bookingWords(kind as Booking['kind']), this.draft()];
    this.set({ kind: after.id, time: own.time === before.times[0] ? after.times[0] : own.time, toTime: own.toTime === (before.times[1] ?? null) ? after.times[1] ?? null : own.toTime ?? after.times[1] ?? null, toDay: own.toDay && own.day && after.same && isoDay(own.toDay) === isoDay(own.day) ? toDate(addDays(isoDay(own.day), 1)) : own.toDay });
  }
  /** Where you sleep or eat is what the booking is called, until you call it something else. */
  protected where(place: string): void {
    const [own, before] = [this.draft(), this.atlas.place(this.draft().place)?.name ?? ''];
    const name = this.atlas.place(place)?.name ?? '';
    this.set({ place, title: (this.kind().same || !this.kind().to) && this.kind().id !== 'car' && (!own.title || own.title === before) ? name : own.title });
  }
  /** Moves the end along with the first day. */
  protected begin(day: Date | null): void {
    const { day: before, toDay } = this.draft();
    const by = before && toDay ? Math.round((toDay.getTime() - before.getTime()) / 86_400_000) : 0;
    this.set({ day, toDay: day && toDay ? toDate(addDays(isoDay(day), Math.max(0, by))) : toDay });
  }
  protected attach(files: readonly File[]): void {
    // A file of your own stays in the browser; your upload goes here.
    this.set({ files: [...this.draft().files, ...files.map((file) => ({ name: file.name, href: URL.createObjectURL(file) }))] });
  }
  protected drop(name: string): void {
    this.set({ files: this.draft().files.filter((own) => own.name !== name) });
  }

  protected save(): void {
    const trip = this.trips.current();
    if (this.missing() || !trip) return;
    const { id, kind, by, code, note, files, held, price, currency, place, toPlace, time, toTime, day, toDay, title } = this.draft();
    const [words, before] = [this.kind(), this.bookings.get(id)];
    const at = (own: Date | null, clock: string | null): string => `${isoDay(own!)}${clock ? `T${clock}` : ''}`;
    const made = this.bookings.save({
      facts: [], takes: undefined, ...before, id, trip: trip.id, kind, by: by.trim(), code: code.trim(), note: note.trim(), files, title: title.trim() || this.bookings.placeName(place), state: held ? before?.state === 'waiting' ? 'waiting' : 'held' : 'booked',
      from: { ...before?.from, place, at: at(day, time) }, to: words.to ? { ...before?.to, place: words.same ? before?.to?.place ?? place : toPlace, at: at(toDay, toTime) } : null,
    });
    this.plan.follow(made);
    if (price) this.costs.save({ trip: trip.id, what: made.title, kind: words.cost, amount: price, currency, day: this.desk.today(), by: this.desk.viewer(), split: evenly(...this.trips.travellers(trip)), booking: made.id });
    this.desk.booking.set(null);
    if (!before) this.tell(trip, made);
    this.desk.say(before ? `${made.title} is changed` : `${made.title} is in the plan`);
  }
  private tell(trip: Trip, made: Booking): void {
    this.desk.tell(this.trips.travellers(trip), 'ticket', `${this.desk.me().name.split(' ')[0]} booked ${made.title}`, trip.name, { page: 'trip', trip: trip.id, tab: 'bookings' });
  }
  protected remove(): void {
    const own = this.bookings.get(this.draft().id);
    this.desk.booking.set(null);
    if (own) this.plan.removeBooking(own);
  }
}
