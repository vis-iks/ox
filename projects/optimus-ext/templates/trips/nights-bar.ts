import { Component, computed, inject, input } from '@angular/core';
import { Bookings } from './bookings';
import { Desk } from './desk';
import { LOOK } from './look';
import type { Trip } from './model';
import { Trips } from './trips';
import { addDays, count, daysOf, weekdayShort, dayNumber, span } from './words';

/** Every night of the trip and where you sleep: what is missing is what stands out. */
@Component({
  selector: 'ox-trips-nights',
  template: `
    <ul [style.--nights]="nights().length" aria-label="Where you sleep">
      @for (own of stays(); track own.from) {
        <li [style.grid-column]="'span ' + own.nights" [class.free]="!own.name && !own.riding">
          <span class="days small muted" aria-hidden="true">@for (day of own.days; track day) { <span>{{ short(day) }}<b>{{ number(day) }}</b></span> }</span>
          @if (own.name) { <button type="button" class="plain" [title]="own.name" (click)="desk.booking.set({ id: own.id })"><span class="cut">{{ own.name }}</span></button> }
          @else if (own.riding) { <span class="ride small cut">{{ own.riding }}</span> }
          @else if (mayEdit()) { <button type="button" class="plain" [title]="own.words" (click)="desk.booking.set({ kind: 'hotel', from: own.from, to: own.to })"><span class="cut"><i class="pi pi-plus" aria-hidden="true"></i>{{ own.nights > 1 ? 'Add a bed' : 'Bed' }}</span><span class="hidden">{{ own.words }}</span></button> }
          @else { <span class="ride small cut">No bed</span> }
        </li>
      }
    </ul>
  `,
  styles: [LOOK, `
    :host { display: block; overflow-x: auto; }
    ul { display: grid; grid-template-columns: repeat(var(--nights), minmax(2.75rem, 1fr)); gap: 0.25rem; }
    li { display: grid; gap: 0.25rem; min-width: 0; }
    .days { display: flex; justify-content: space-around; font-size: 0.75rem; }
    .days > span { display: grid; justify-items: center; line-height: 1.3; }
    b { color: var(--p-text-color); font-size: 0.875rem; font-weight: 600; }
    .plain, .ride { display: grid; place-items: center; box-sizing: border-box; width: 100%; min-height: 2.25rem; padding: 0.25rem 0.375rem; border-radius: var(--p-content-border-radius); }
    .plain { background: light-dark(var(--p-indigo-100), color-mix(in srgb, var(--p-indigo-400) 28%, transparent)); color: light-dark(var(--p-indigo-900), var(--p-indigo-100)); font-size: 0.875rem; font-weight: 500; text-align: center; }
    .plain .cut { max-width: 100%; }
    .plain:hover { background: light-dark(var(--p-indigo-200), color-mix(in srgb, var(--p-indigo-400) 40%, transparent)); }
    .ride { background: var(--p-content-hover-background); color: var(--p-text-muted-color); text-align: center; }
    .free .plain { border: 1px dashed light-dark(var(--p-orange-400), var(--p-orange-500)); background: none; color: light-dark(var(--p-orange-700), var(--p-orange-300)); }
    .free .plain:hover { background: light-dark(var(--p-orange-50), color-mix(in srgb, var(--p-orange-400) 14%, transparent)); }
    .free .pi { margin-inline-end: 0.25rem; font-size: 0.75rem; }
  `],
})
export class NightsBar {
  private readonly bookings = inject(Bookings);
  protected readonly desk = inject(Desk);
  private readonly trips = inject(Trips);
  readonly trip = input.required<Trip>();
  protected readonly mayEdit = this.trips.mayEdit;
  protected readonly short = weekdayShort;
  protected readonly number = dayNumber;
  protected readonly nights = computed(() => { const { from, to } = this.trip(); return from && to && to > from ? daysOf(from, addDays(to, -1)) : []; });
  /** Nights in a row at the same place are one stay. */
  protected readonly stays = computed(() => {
    const found: { from: string; to: string; nights: number; days: string[]; id: string; name: string; riding: string; words: string }[] = [];
    const own = this.bookings.of(this.trip().id);
    for (const night of this.nights()) {
      const bed = this.bookings.bed(this.trip().id, night);
      const ride = bed ? undefined : own.find(({ kind, from, to }) => kind !== 'hotel' && kind !== 'car' && !!to && from.at.slice(0, 10) <= night && to.at.slice(0, 10) > night);
      const [id, last] = [bed?.id ?? ride?.id ?? '', found.at(-1)];
      if (last && last.id === id) Object.assign(last, { nights: last.nights + 1, to: addDays(night, 1), days: [...last.days, night] });
      else found.push({ from: night, to: addDays(night, 1), nights: 1, days: [night], id, name: bed?.title ?? '', riding: ride ? (ride.kind === 'plane' ? 'In the air' : 'On the way') : '', words: '' });
    }
    return found.map((stay) => ({ ...stay, words: `${count(stay.nights, 'night')} without a bed, ${span(stay.from, stay.to)}` }));
  });
}
