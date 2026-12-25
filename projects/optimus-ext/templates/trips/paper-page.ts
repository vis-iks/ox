import { Component, ElementRef, computed, inject, input, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { bookingWords } from './booking-kinds';
import { Bookings } from './bookings';
import { Desk } from './desk';
import { LOOK } from './look';
import type { Booking, Trip } from './model';
import { Plan } from './plan';
import { printPart } from './print';
import { Things } from './things';
import { Trips } from './trips';
import { MEANS_NAMES, count, dayName, distance, lasting, longDay, span, timeOf } from './words';

/** The trip on paper, for when there is no phone: the days with times and addresses, the codes, who to call and what to pack. */
@Component({
  selector: 'ox-trips-paper',
  imports: [Button, Checkbox, FormsModule],
  template: `
    <div class="tools">
      <p-button size="small" severity="secondary" [text]="true" icon="pi pi-arrow-left" label="Back to the plan" (onClick)="desk.open(trip().id)" />
      <span class="line wrap grow">@for (own of parts; track own.id) { <label class="line small"><p-checkbox [binary]="true" [ngModel]="shown()[own.id]" (ngModelChange)="show(own.id, $event)" />{{ own.name }}</label> }</span>
      <p-button size="small" icon="pi pi-print" label="Print" (onClick)="print()" />
    </div>
    <article #paper class="paper">
      <header><h1>{{ trip().name }}</h1><p>{{ head() }}</p></header>
      @if (trip().note) { <p>{{ trip().note }}</p> }
      @if (shown()['days']) {
        @for (day of plan.days(); track day.day) {
          <section>
            <h2>{{ name(day.day) }}<span>{{ day.name }}</span></h2>
            <table>
              <tbody>
                @for (own of day.slots; track own.stop.id) {
                  <tr>
                    <td class="time">{{ time(own.start) }}</td>
                    <td><strong>{{ own.title }}</strong>@if (own.place && own.place.address) { <span class="quiet">, {{ own.place.address }}</span> }@if (own.stop.note && shown()['notes']) { <br />{{ own.stop.note }} }</td>
                    <td class="way quiet">@if (own.way && own.way.metres) { {{ means[own.way.means] }}, {{ lasts(own.way.minutes) }}, {{ far(own.way.metres) }} }</td>
                  </tr>
                } @empty { <tr><td colspan="3" class="quiet">Free</td></tr> }
              </tbody>
            </table>
            @if (day.night && day.bed) { <p class="quiet">Tonight: {{ day.bed.title }}{{ day.bed.code ? ', code ' + day.bed.code : '' }}</p> }
          </section>
        }
        @for (list of lists(); track list.id) { <section><h2>{{ list.name }}</h2><p>{{ list.names }}</p></section> }
      }
      @if (shown()['bookings'] && bookings.current().length) {
        <section>
          <h2>Bookings</h2>
          <table>
            <thead><tr><th scope="col">What</th><th scope="col">When and where</th><th scope="col">Code</th></tr></thead>
            <tbody>@for (own of bookings.current(); track own.id) { <tr><td><strong>{{ own.title }}</strong><br /><span class="quiet">{{ own.by }}</span></td><td>{{ when(own) }}</td><td class="code">{{ own.code || '–' }}</td></tr> }</tbody>
          </table>
        </section>
      }
      @if (shown()['people']) {
        <section><h2>Who goes</h2><table><tbody>@for (id of trips.travellers(trip()); track id) { <tr><td><strong>{{ desk.person(id).name }}</strong></td><td>{{ desk.person(id).phone || '–' }}</td><td>{{ desk.person(id).email }}</td></tr> }</tbody></table></section>
      }
      @if (shown()['pack'] && packing().length) {
        <section><h2>To pack</h2><div class="pack">@for (own of packing(); track own.name) { <div><strong>{{ own.name }}</strong><ul>@for (thing of own.things; track thing.id) { <li>{{ thing.done ? '☑' : '☐' }} {{ thing.text }}</li> }</ul></div> }</div></section>
      }
    </article>
  `,
  styles: [LOOK, `
    :host { display: block; box-sizing: border-box; min-height: 100%; padding: 1rem; background: var(--p-content-hover-background); }
    .tools { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 1rem; max-width: 52rem; margin: 0 auto 1rem; }
    .grow { gap: 0.25rem 1rem; }
    .paper { box-sizing: border-box; max-width: 52rem; margin-inline: auto; padding: 3rem; background: #fff; box-shadow: 0 1px 6px rgb(0 0 0 / 18%); color: #1f2937; font-size: 0.875rem; line-height: 1.5; }
    h1 { margin: 0; font-size: 1.75rem; line-height: 1.25; }
    header { margin-bottom: 1rem; }
    section { margin-top: 1.5rem; }
    section h2 { margin-bottom: 0.25rem; padding-bottom: 0.25rem; border-bottom: 2px solid #1f2937; font-size: 1.0625rem; break-after: avoid; }
    h2 span { margin-inline-start: 0.75rem; font-weight: 400; }
    table { width: 100%; border-collapse: collapse; }
    td, th { padding: 0.375rem 0.5rem 0.375rem 0; border-bottom: 1px solid #e5e7eb; text-align: start; vertical-align: top; overflow-wrap: anywhere; }
    th { color: #6b7280; font-weight: 400; }
    tr, .pack > div { break-inside: avoid; }
    .time { width: 3.5rem; font-variant-numeric: tabular-nums; }
    .way { width: 16rem; text-align: end; }
    .quiet { color: #6b7280; }
    .code { font-family: ui-monospace, monospace; }
    .pack { display: grid; grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr)); gap: 1rem; padding-top: 0.5rem; }
    @media (max-width: 40rem) { .paper { padding: 1.25rem; } .way { width: 6.5rem; } .tools { justify-content: space-between; } .tools .grow { order: 1; flex-basis: 100%; } }
    @media print { .paper { max-width: none; padding: 0; box-shadow: none; } }
  `],
})
export class PaperPage {
  protected readonly bookings = inject(Bookings);
  protected readonly desk = inject(Desk);
  protected readonly plan = inject(Plan);
  private readonly things = inject(Things);
  protected readonly trips = inject(Trips);
  readonly trip = input.required<Trip>();
  private readonly paper = viewChild.required<ElementRef<HTMLElement>>('paper');
  protected readonly parts = [{ id: 'days', name: 'The days' }, { id: 'notes', name: 'Notes' }, { id: 'bookings', name: 'Bookings' }, { id: 'people', name: 'Who goes' }, { id: 'pack', name: 'To pack' }];
  protected readonly shown = signal<Readonly<Record<string, boolean>>>({ days: true, notes: true, bookings: true, people: true, pack: false });
  protected readonly name = dayName;
  protected readonly time = timeOf;
  protected readonly lasts = lasting;
  protected readonly far = distance;
  protected readonly means = MEANS_NAMES;

  protected readonly head = computed(() => { const { from, to } = this.trip(); return from && to ? `${longDay(from)} to ${longDay(to)}, ${this.trips.lasts(this.trip())}` : count(this.plan.of(this.trip().id).length, 'place'); });
  protected readonly lists = computed(() => this.trip().lists.map(({ id, name }) => ({ id, name, names: this.plan.of(this.trip().id).filter(({ where }) => where === id).map((stop) => this.plan.titleOf(stop)).join(', ') })).filter(({ names }) => names));
  protected readonly packing = computed(() => {
    const own = this.things.current().filter(({ list }) => list === 'pack');
    return [...new Set(own.map(({ who }) => who))].map((who) => ({ name: who ? this.desk.person(who).name : 'Together', things: own.filter((thing) => thing.who === who) }));
  });

  protected show(part: string, on: boolean): void {
    this.shown.update((all) => ({ ...all, [part]: on }));
  }
  protected when({ kind, from, to }: Booking): string {
    const at = (iso: string): string => `${dayName(iso.slice(0, 10))}${iso.length > 10 ? ` ${iso.slice(11, 16)}` : ''}`;
    if (to && bookingWords(kind).same) return `${this.bookings.placeName(from.place)}, ${span(from.at.slice(0, 10), to.at.slice(0, 10))}, from ${from.at.slice(11, 16)}`;
    return `${at(from.at)}, ${this.bookings.placeName(from.place)}${to ? ` – ${at(to.at)}, ${this.bookings.placeName(to.place)}` : ''}`;
  }
  protected print(): void {
    printPart(this.paper().nativeElement, this.trip().name);
  }
}
