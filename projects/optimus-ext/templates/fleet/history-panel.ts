import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Button } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { Popover } from '@openng/optimus-ui/popover';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { formatDistance } from 'optimus-ext/geo';
import { OxMiniMonth } from 'optimus-ext/mini-month';
import { ALARM_KINDS } from './alarms';
import { csvOf, download, gpxOf } from './export';
import { Fleet } from './fleet-store';
import { clock, dateOf, dayKey, daysBack, span, tripsOf } from './history';
import { LOOK } from './look';
import { Playback } from './playback';
import { PlaybackBar } from './playback-bar';

/** How many days back there is something to see. */
const DAYS = 14;

/** What a vehicle did on a day: its trips, where it stood and for how long, and what went wrong on the way. */
@Component({
  selector: 'ox-fleet-history',
  imports: [Button, DatePipe, FormsModule, Menu, OxEmptyState, OxFocusBack, OxMiniMonth, PlaybackBar, Popover, Select, SelectButton],
  template: `
    <p-select ariaLabel="Vehicle" filter filterBy="name,plate" [options]="vehicles()" optionLabel="name" optionValue="id" [ngModel]="playback.vehicle().id" (ngModelChange)="playback.vehicleId.set($event)" />
    <p-selectbutton class="all" size="small" ariaLabel="Period" [options]="views" optionLabel="label" optionValue="value" [allowEmpty]="false" [ngModel]="view()" (ngModelChange)="view.set($event)" />
    @if (view() === 'days') {
      <ul class="rows">
        @for (own of days(); track own.day) {
          <li class="row"><span class="text"><button type="button" class="main" (click)="playback.day.set(own.day); view.set('day')">{{ own.day === playback.today ? 'Today' : (own.at | date: 'EEE d MMMM') }}</button><span class="bar" aria-hidden="true"><i [style.width.%]="own.part"></i></span></span><span class="side"><span>{{ own.trips ? distance(own.metres) : 'Stood still' }}</span><span class="muted">{{ own.trips ? own.trips + (own.trips === 1 ? ' trip' : ' trips') : '' }}</span></span></li>
        }
      </ul>
    } @else {
      <div class="line between tight">
        <p-button severity="secondary" size="small" [text]="true" [rounded]="true" icon="pi pi-chevron-left" ariaLabel="The day before" [disabled]="playback.day() <= first" (onClick)="step(-1)" />
        <p-button severity="secondary" size="small" [text]="true" icon="pi pi-calendar" [label]="playback.day() === playback.today ? 'Today' : (at() | date: 'EEEE d MMMM')!" (onClick)="month.toggle($event)" />
        <p-button severity="secondary" size="small" [text]="true" [rounded]="true" icon="pi pi-chevron-right" ariaLabel="The day after" [disabled]="playback.day() >= playback.today" (onClick)="step(1)" />
      </div>
      <p-popover #month ariaLabel="Pick a day"><ox-mini-month [date]="playback.day()" [marked]="marked()" [disabledDay]="outside" (onDayClick)="$event.originalEvent.preventDefault(); playback.day.set($event.date); month.hide()" /></p-popover>
      @if (playback.trips().length) {
        @if (fleet.shell()?.isPhone()) { <ox-fleet-playback /> }
        <dl>
          @for (own of totals(); track own.label) { <div><dt>{{ own.label }}</dt><dd>{{ own.value }}</dd></div> }
        </dl>
        <div class="line between"><h3>Trips and stops</h3><p-menu #files appendTo="body" popup [model]="exports" /><p-button size="small" severity="secondary" [text]="true" icon="pi pi-download" label="Export" (onClick)="files.toggle($event)" /></div>
        <ol>
          @for (row of rows(); track row.id) {
            <li class="row" [class.on]="row.on" [class.stop]="row.kind === 'stop'">
              <i [class]="row.icon" [style.color]="row.color" aria-hidden="true"></i>
              <span class="text"><button type="button" class="main" [attr.aria-current]="row.on || null" (click)="playback.minute.set(row.minute)">{{ row.title }}</button><span class="muted">{{ row.detail }}</span></span>
              <span class="side muted">{{ row.time }}</span>
            </li>
          }
        </ol>
      } @else {
        <ox-empty-state icon="pi pi-history" title="It stood still all day" [text]="last() ? 'The last day it was on the road was ' + (dateOf(last()!) | date: 'EEEE d MMMM') + '.' : 'There is nothing in the last two weeks.'" [actionLabel]="last() ? 'Go to that day' : null" (onAction)="playback.day.set(last()!)" />
      }
    }
  `,
  styles: [LOOK, `
    p-popover, p-menu { display: contents; }
    dl { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.75rem; margin: 0; padding-block: 0.25rem 0.5rem; border-bottom: 1px solid var(--p-content-border-color); }
    dt { color: var(--p-text-muted-color); font-size: 0.8125rem; }
    dd { margin: 0; font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
    ol { margin-inline: -0.5rem; }
    .stop .main { font-weight: 400; }
    .bar { overflow: hidden; height: 0.25rem; margin-top: 0.25rem; border-radius: 1rem; background: var(--p-content-border-color); }
    .bar i { display: block; height: 100%; border-radius: inherit; background: var(--p-primary-color); }
  `],
})
export class HistoryPanel {
  protected readonly fleet = inject(Fleet);
  protected readonly playback = inject(Playback);
  protected readonly distance = formatDistance;
  protected readonly dateOf = dateOf;
  protected readonly first = daysBack(DAYS);
  protected readonly views: { value: 'day' | 'days'; label: string }[] = [{ value: 'day', label: 'One day' }, { value: 'days', label: 'Two weeks' }];
  protected readonly view = signal<'day' | 'days'>('day');
  protected readonly vehicles = computed(() => [...this.fleet.vehicles()]);
  protected readonly at = computed(() => dateOf(this.playback.day()));
  protected readonly outside = (day: string): boolean => day > this.playback.today || day < this.first;
  protected readonly days = computed(() => {
    const days = Array.from({ length: DAYS + 1 }, (_, index) => daysBack(index)).map((day) => {
      const trips = tripsOf(this.playback.vehicle(), day);
      return { day, at: dateOf(day), trips: trips.length, metres: trips.reduce((sum, trip) => sum + trip.metres, 0) };
    });
    const most = Math.max(1, ...days.map((own) => own.metres));
    return days.map((own) => ({ ...own, part: (own.metres / most) * 100 }));
  });
  protected readonly marked = computed(() => new Set(this.days().filter((own) => own.trips).map((own) => own.day)));
  protected readonly last = computed(() => this.days().find((own) => own.trips && own.day < this.playback.day())?.day ?? null);
  protected readonly totals = computed(() => {
    const trips = this.playback.trips();
    const minutes = trips.reduce((sum, trip) => sum + trip.end - trip.start, 0);
    const used = trips.reduce((sum, trip) => sum + trip.used, 0);
    return [{ label: 'Driven', value: formatDistance(this.playback.metres()) }, { label: 'On the road', value: span(minutes) }, { label: this.playback.vehicle().electric ? 'Battery' : 'Fuel', value: `${used.toFixed(1)} ${this.playback.vehicle().electric ? 'kWh' : 'l'}` }];
  });
  /** Trips, stops and alarms in the order of the day. */
  protected readonly rows = computed(() => {
    const minute = this.playback.minute();
    const trips = this.playback.trips().map((trip) => ({ id: trip.id, kind: 'trip', minute: trip.start, icon: 'pi pi-directions', color: null as string | null, title: `To ${trip.to}`, detail: `${formatDistance(trip.metres)} in ${span(trip.end - trip.start)}, at most ${trip.top} km/h`, time: clock(trip.start), on: minute >= trip.start && minute < trip.end }));
    const stops = this.playback.stops().map((stop) => ({ id: `stop-${stop.start}`, kind: 'stop', minute: stop.start, icon: 'pi pi-circle', color: null, title: stop.at, detail: `Stood still for ${span(stop.end - stop.start)}`, time: clock(stop.start), on: minute >= stop.start && minute < stop.end }));
    const alarms = this.playback.events().map((own) => ({ id: own.id, kind: 'alarm', minute: own.minute, icon: ALARM_KINDS[own.kind].icon, color: ALARM_KINDS[own.kind].color, title: own.text, detail: own.done ? 'Dealt with' : 'Alarm', time: clock(own.minute), on: false }));
    return [...trips, ...stops, ...alarms].sort((a, b) => a.minute - b.minute);
  });
  protected readonly exports: MenuItem[] = [
    { label: 'Table (CSV)', icon: 'pi pi-table', command: () => this.save('csv') },
    { label: 'Track (GPX)', icon: 'pi pi-map', command: () => this.save('gpx') },
  ];

  protected step(days: number): void {
    const at = dateOf(this.playback.day());
    at.setDate(at.getDate() + days);
    this.playback.day.set(dayKey(at));
  }

  private save(kind: 'csv' | 'gpx'): void {
    const [it, day, trips] = [this.playback.vehicle(), this.playback.day(), this.playback.trips()];
    const name = `${it.id}-${day}.${kind}`;
    if (kind === 'gpx') download(name, 'application/gpx+xml', gpxOf(it.name, day, trips));
    else download(name, 'text/csv', csvOf(['From', 'To', 'Start', 'End', 'Km', 'Top speed', it.electric ? 'kWh' : 'Litres'], trips.map((trip) => [trip.from, trip.to, clock(trip.start), clock(trip.end), (trip.metres / 1000).toFixed(2), trip.top, trip.used])));
  }
}
