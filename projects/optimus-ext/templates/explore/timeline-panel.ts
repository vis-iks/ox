import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Popover } from '@openng/optimus-ui/popover';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { formatDistance } from 'optimus-ext/geo';
import { OxTravelModeIcon } from 'optimus-ext/map-directions';
import { OxMiniMonth } from 'optimus-ext/mini-month';
import { clock } from './hours';
import { LOOK } from './look';
import { Places } from './places';
import { MOVES, type Period, Timeline, type Visit, dateOf } from './timeline';
import { TimelineTotals } from './timeline-totals';
import { VisitForm } from './visit-form';

/** `2 h 10`, `35 min`. */
export const spanText = (minutes: number): string => (minutes < 60 ? `${Math.round(minutes)} min` : `${Math.floor(minutes / 60)} h${minutes % 60 >= 1 ? ` ${String(Math.round(minutes % 60)).padStart(2, '0')}` : ''}`);

/** Where you were: a day hour by hour to correct, or a week or month added up. */
@Component({
  selector: 'ox-explore-timeline',
  imports: [Button, FormsModule, OxEmptyState, OxMiniMonth, OxFocusBack, Popover, SelectButton, TimelineTotals, OxTravelModeIcon, VisitForm],
  template: `
    <p-selectbutton size="small" ariaLabel="Period" [options]="periods" optionLabel="label" optionValue="value" [allowEmpty]="false" [ngModel]="timeline.period()" (ngModelChange)="timeline.period.set($event)" />
    <div class="line bar">
      <p-button severity="secondary" size="small" [text]="true" [rounded]="true" icon="pi pi-chevron-left" ariaLabel="Before" (onClick)="timeline.step(-1)" />
      <p-button class="when" severity="secondary" size="small" [text]="true" icon="pi pi-calendar" [label]="title()" (onClick)="month.toggle($event)" />
      <p-button severity="secondary" size="small" [text]="true" [rounded]="true" icon="pi pi-chevron-right" ariaLabel="After" [disabled]="timeline.range()[1] >= timeline.today" (onClick)="timeline.step(1)" />
    </div>
    <p-popover #month ariaLabel="Pick a day">
      <ox-mini-month [date]="timeline.day()" [marked]="marked()" [disabledDay]="later" (onDayClick)="$event.originalEvent.preventDefault(); timeline.day.set($event.date); month.hide()" />
    </p-popover>
    @if (timeline.period() !== 'day') {
      <ox-explore-timeline-totals />
    } @else if (timeline.visits().length) {
      <ul class="modes">
        @for (own of timeline.totals().modes; track own.mode) {
          <li><svg data-p-icon="ox-travel-mode" [mode]="kinds[own.mode].icon" [style.color]="kinds[own.mode].color" aria-hidden="true"></svg><span class="text"><strong>{{ distance(own.metres) }}</strong><span class="muted">{{ kinds[own.mode].text }}, {{ span(own.minutes) }}</span></span></li>
        }
      </ul>
      <ol class="time">
        @for (row of rows(); track row.visit.id) {
          @if (row.move; as move) {
            <li class="way" [style.--way]="kinds[move.mode].color"><i><svg data-p-icon="ox-travel-mode" [mode]="kinds[move.mode].icon" aria-hidden="true"></svg></i><button type="button" class="main muted" (click)="places.frame(move.path); timeline.lit.set(move.id)">{{ kinds[move.mode].text }} · {{ distance(move.metres) }} · {{ span(move.minutes) }}</button></li>
          }
          <li class="visit" [class.on]="timeline.lit() === row.visit.id">
            <i [class]="icon(row.visit)" aria-hidden="true"></i>
            <span class="text"><button type="button" class="main" (click)="look(row.visit)">{{ row.visit.name }}</button><span class="muted">{{ time(row.visit) }}</span></span>
            <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-pencil" [ariaLabel]="'Change the visit to ' + row.visit.name" (onClick)="timeline.editing.set(timeline.editing() === row.visit.id ? null : row.visit.id)" />
          </li>
          @if (timeline.editing() === row.visit.id) {
            <li class="form"><ox-explore-visit-form [visit]="row.visit" (onClose)="timeline.editing.set(null)" /></li>
          }
        }
      </ol>
    } @else {
      <ox-empty-state icon="pi pi-calendar" title="Nothing on this day" text="Your phone was off, or you took everything out. Add where you were yourself." />
    }
    @if (timeline.period() === 'day') {
      @if (timeline.editing() === 'new') {
        <ox-explore-visit-form (onClose)="timeline.editing.set(null)" />
      } @else {
        <div class="line between">
          <p-button class="start" size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="Add a visit" (onClick)="timeline.editing.set('new')" />
          @if (timeline.visits().length) { <p-button size="small" severity="secondary" [text]="true" label="Delete this day" (onClick)="timeline.removeDay()" /> }
        </div>
      }
    }
  `,
  styles: [LOOK, `
    p-selectbutton { display: flex; }
    p-selectbutton ::ng-deep .p-togglebutton { flex: 1; }
    .bar { flex-wrap: nowrap; justify-content: space-between; }
    .modes { display: flex; flex-wrap: wrap; gap: 0.75rem 1.25rem; padding: 0.25rem 0 0.75rem; border-bottom: 1px solid var(--p-content-border-color); }
    .modes li { display: flex; align-items: center; gap: 0.625rem; }
    .modes .text { gap: 0; }
    .modes strong { font-weight: 600; font-variant-numeric: tabular-nums; }
    .time li { position: relative; display: flex; align-items: center; gap: 0.75rem; min-height: 3.25rem; padding-inline-end: 0.25rem; border-radius: var(--p-content-border-radius); }
    .time .way { --at: 2.25rem; min-height: 2.25rem; }
    .time li > i { z-index: 1; display: grid; flex: none; width: 2rem; height: 2rem; place-items: center; border-radius: 50%; background: var(--p-highlight-background); color: var(--p-highlight-color); font-size: 0.875rem; }
    .time .way > i { background: none; color: var(--way); }
    .time .way::before { position: absolute; inset: -0.5rem auto; left: calc(1rem - 1.5px); border-left: 3px solid var(--way); content: ''; }
    .time .way > i { background: var(--p-content-background); }
    .time li:not(.form):hover { background: var(--p-content-hover-background); }
    .time .on { background: var(--p-content-hover-background); }
    .time .form { display: block; padding: 0.25rem 0 0.75rem; }
    svg { width: 1.25rem; height: 1.25rem; }
    p-popover { display: contents; }
    .muted { font-variant-numeric: tabular-nums; font-weight: 400; }
    .start { margin-inline-start: -0.5rem; }
  `],
})
export class TimelinePanel {
  protected readonly places = inject(Places);
  protected readonly timeline = inject(Timeline);
  protected readonly kinds = MOVES;
  protected readonly distance = formatDistance;
  protected readonly span = spanText;
  protected readonly periods: { readonly value: Period; readonly label: string }[] = [{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }];
  protected readonly marked = computed(() => new Set(Object.keys(this.timeline.days())));
  protected readonly later = (day: string): boolean => day > this.timeline.today;
  protected readonly rows = computed(() => this.timeline.visits().map((visit, index) => ({ visit, move: index ? this.timeline.moves()[index - 1] : null })));
  protected readonly title = computed(() => {
    const pipe = new DatePipe('en');
    const [from, until] = this.timeline.range().map(dateOf);
    if (this.timeline.period() === 'month') return pipe.transform(from, 'MMMM y')!;
    if (this.timeline.period() === 'week') return `${pipe.transform(from, from.getMonth() === until.getMonth() ? 'd' : 'd MMM')} to ${pipe.transform(until, 'd MMMM')}`;
    return this.timeline.day() === this.timeline.today ? 'Today' : pipe.transform(from, 'EEEE d MMMM')!;
  });

  protected icon(visit: Visit): string {
    return visit.name === 'Home' ? 'pi pi-home' : visit.name === 'Work' ? 'pi pi-briefcase' : (this.places.spot(visit.spot)?.icon ?? 'pi pi-map-marker');
  }

  protected time(visit: Visit): string {
    if (visit.from <= 9) return visit.to >= 1430 ? 'All day' : `Until ${clock(visit.to)}`;
    return visit.to >= 1430 ? `From ${clock(visit.from)}` : `${clock(visit.from)} to ${clock(visit.to)}, ${spanText(visit.to - visit.from)}`;
  }

  protected look(visit: Visit): void {
    this.timeline.lit.set(visit.id);
    this.places.fly(visit.position, 15);
  }
}
