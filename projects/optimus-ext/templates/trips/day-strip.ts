import { Component, ElementRef, afterRenderEffect, computed, inject } from '@angular/core';
import { Atlas } from './atlas';
import { Desk } from './desk';
import { LOOK } from './look';
import { Plan } from './plan';
import { Trips } from './trips';
import { dayNumber, weekdayShort } from './words';

/** The days in a row, each in its own colour: a press shows one of them, in the plan and on the map. */
@Component({
  selector: 'ox-trips-day-strip',
  template: `
    <div class="row" role="group" aria-label="Show a day">
      <button type="button" [attr.aria-pressed]="!atlas.focus()" (click)="atlas.focus.set(null)">All</button>
      @for (own of days(); track own.day) {
        <button type="button" [attr.aria-pressed]="atlas.focus() === own.day" [class.today]="own.today" [style.--color]="own.color" [attr.aria-label]="own.label" [title]="own.label" (click)="atlas.focus.set(atlas.focus() === own.day ? null : own.day)"><small>{{ own.week }}</small>{{ own.number }}@if (own.wrong) { <i aria-hidden="true"></i> }</button>
      }
      @if (!days().length) { @for (list of trips.current()?.lists ?? []; track list.id) { <button type="button" [attr.aria-pressed]="atlas.focus() === list.id" (click)="atlas.focus.set(atlas.focus() === list.id ? null : list.id)">{{ list.name }}</button> } }
    </div>
  `,
  styles: [LOOK, `
    :host { display: block; flex: 1; min-width: 0; }
    .row { display: flex; gap: 0.25rem; overflow-x: auto; scrollbar-width: none; }
    button { position: relative; display: inline-flex; flex: none; flex-direction: column; align-items: center; justify-content: center; box-sizing: border-box; min-width: 2.375rem; height: 2.75rem; padding: 0.125rem 0.5rem 0.25rem; border: 0; border-bottom: 3px solid var(--color, transparent); border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; font-size: 0.9375rem; font-weight: 600; line-height: 1.25; font-variant-numeric: tabular-nums; white-space: nowrap; cursor: pointer; }
    small { color: var(--p-text-muted-color); font-size: 0.6875rem; font-weight: 500; }
    button:hover { background: var(--p-content-hover-background); }
    button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: -2px; }
    [aria-pressed='true'], [aria-pressed='true']:hover { background: var(--color, var(--p-text-color)); color: #fff; }
    button:first-child[aria-pressed='true'], button:not([style])[aria-pressed='true'] { background: var(--p-highlight-background); color: var(--p-highlight-color); }
    [aria-pressed='true'] small { color: inherit; }
    .today::before { position: absolute; inset: 0.25rem auto auto 0.25rem; width: 0.375rem; height: 0.375rem; border-radius: 50%; background: var(--p-primary-color); content: ''; }
    i { position: absolute; inset: 1.4375rem 0.1875rem auto auto; width: 0.375rem; height: 0.375rem; border-radius: 50%; background: var(--p-orange-500); }
  `],
})
export class DayStrip {
  protected readonly atlas = inject(Atlas);
  private readonly desk = inject(Desk);
  private readonly plan = inject(Plan);
  protected readonly trips = inject(Trips);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly days = computed(() => {
    const wrong = new Set(this.plan.warnings().map(({ day }) => day));
    const trip = this.trips.current();
    return this.plan.days().map(({ day, number, name, color }) => ({ day, color, wrong: wrong.has(day), today: day === this.desk.today(), week: weekdayShort(day), number: dayNumber(day), label: [trip ? this.plan.whereWords(trip, day) : '', name || `Day ${number}`, wrong.has(day) ? 'something to look at' : ''].filter(Boolean).join(', ') }));
  });

  constructor() {
    afterRenderEffect(() => {
      this.atlas.focus();
      const [row, own] = [this.host.querySelector<HTMLElement>('.row'), this.host.querySelector<HTMLElement>('[aria-pressed="true"]')];
      if (row && own && (own.offsetLeft < row.scrollLeft || own.offsetLeft + own.offsetWidth > row.scrollLeft + row.clientWidth)) row.scrollTo({ left: own.offsetLeft - row.clientWidth / 2, behavior: 'smooth' });
    });
  }
}
