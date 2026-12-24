import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { formatDistance } from 'optimus-ext/geo';
import { OxTravelModeIcon } from 'optimus-ext/map-directions';
import { LOOK } from './look';
import { Places } from './places';
import { MOVES, Timeline, type Visit, dateOf, movesOf } from './timeline';

/** A week or a month added up: how far and how, where you were most, which cities, and the days to open. */
@Component({
  selector: 'ox-explore-timeline-totals',
  imports: [DatePipe, OxEmptyState, OxTravelModeIcon],
  template: `
    @let sum = timeline.totals();
    @if (sum.modes.length) {
      <div class="total"><strong>{{ distance(sum.metres) }}</strong><span class="muted">on the way, in {{ timeline.shown().length }} days</span></div>
      <ul class="modes">
        @for (own of sum.modes; track own.mode) {
          <li><svg data-p-icon="ox-travel-mode" [mode]="kinds[own.mode].icon" [style.color]="kinds[own.mode].color" aria-hidden="true"></svg><span>{{ kinds[own.mode].text }}</span><span class="muted">{{ hours(own.minutes) }}</span><strong>{{ distance(own.metres) }}</strong><span class="track"><span [style.width.%]="(own.metres / sum.modes[0].metres) * 100" [style.background]="kinds[own.mode].color"></span></span></li>
        }
      </ul>
      <h3>Places <span class="muted">{{ sum.places.length }}</span></h3>
      <ul class="rows">
        @for (own of sum.places.slice(0, 6); track own.visit.name) {
          <li class="row"><i [class]="icon(own.visit)" aria-hidden="true"></i><span class="text"><button type="button" class="main" (click)="open(own.visit)">{{ own.visit.name }}</button></span><span class="muted">{{ own.count === 1 ? 'Once' : own.count + ' times' }}, {{ hours(own.minutes) }}</span></li>
        }
      </ul>
      <h3>Cities</h3>
      <p>{{ sum.cities.join(', ') }}</p>
      <h3>Days</h3>
      <ul class="rows">
        @for (day of days(); track day.key) {
          <li class="row"><span class="text"><button type="button" class="main" (click)="timeline.day.set(day.key); timeline.period.set('day')">{{ day.date | date: 'EEEE d MMMM' }}</button><span class="muted">{{ day.names }}</span></span><span class="muted">{{ distance(day.metres) }}</span></li>
        }
      </ul>
    } @else {
      <ox-empty-state icon="pi pi-calendar" title="Nothing in this period" text="Go to a later one." />
    }
  `,
  styles: [LOOK, `
    .total { display: flex; align-items: baseline; gap: 0.5rem; }
    .total strong { font-size: 1.75rem; font-weight: 600; font-variant-numeric: tabular-nums; }
    .modes { display: grid; gap: 0.75rem; }
    .modes svg { width: 1.25rem; height: 1.25rem; }
    .modes li { display: grid; grid-template-columns: 1.25rem 1fr auto 4.5rem; align-items: center; gap: 0.25rem 0.5rem; }
    .modes strong { font-weight: 500; font-variant-numeric: tabular-nums; text-align: end; }
    .track { grid-column: 2 / -1; height: 0.375rem; overflow: hidden; border-radius: var(--p-content-border-radius); background: var(--p-content-border-color); }
    .track span { display: block; height: 100%; border-radius: inherit; }
    h3 .muted { font-weight: 400; }
  `],
})
export class TimelineTotals {
  private readonly places = inject(Places);
  protected readonly timeline = inject(Timeline);
  protected readonly kinds = MOVES;
  protected readonly distance = formatDistance;
  protected readonly days = computed(() => this.timeline.shown().map((key) => {
    const visits = this.timeline.days()[key];
    const names = [...new Set(visits.map((visit) => visit.name))].filter((name) => name !== 'Home');
    return { key, date: dateOf(key), metres: movesOf(visits).reduce((sum, move) => sum + move.metres, 0), names: names.join(', ') || 'At home' };
  }));

  protected hours(minutes: number): string {
    return minutes < 60 ? `${Math.round(minutes)} min` : `${(minutes / 60).toFixed(minutes < 600 ? 1 : 0)} h`;
  }

  protected icon(visit: Visit): string {
    return visit.name === 'Work' ? 'pi pi-briefcase' : (this.places.spot(visit.spot)?.icon ?? 'pi pi-map-marker');
  }

  protected open(visit: Visit): void {
    if (visit.spot) this.places.show(visit.spot);
    else this.places.fly(visit.position, visit.city === 'Amsterdam' ? 15 : 12);
  }
}
