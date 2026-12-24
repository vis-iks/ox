import { Injectable, computed, inject, signal } from '@angular/core';
import { formatDistance } from 'optimus-ext/geo';
import type { Vehicle } from './data';
import { csvOf, download } from './export';
import { Fleet } from './fleet-store';
import { type Trip, clock, dateOf, daysBack, span, stopsOf, tripsOf } from './history';

export type ReportKind = 'summary' | 'trips' | 'stops' | 'fuel';
export const REPORTS: readonly { readonly value: ReportKind; readonly label: string; readonly icon: string; readonly text: string }[] = [
  { value: 'summary', label: 'Summary', icon: 'pi pi-chart-bar', text: 'Each vehicle over the period' }, { value: 'trips', label: 'Trips', icon: 'pi pi-directions', text: 'From where to where, and when' },
  { value: 'stops', label: 'Stops', icon: 'pi pi-map-marker', text: 'Where they stood, and for how long' }, { value: 'fuel', label: 'Fuel and power', icon: 'pi pi-bolt', text: 'What it used and what that cost' },
];
export interface Column {
  readonly field: string;
  readonly label: string;
  /** Numbers stand right, and are written by this. */
  readonly number?: (value: number) => string;
}
export type Row = Readonly<Record<string, string | number>> & { readonly id: string; readonly vehicleId: string; readonly day: string; readonly minute: number };
const PRICE = { litre: 1.98, kwh: 0.38 };
const money = (value: number): string => `€ ${value.toFixed(2)}`;
const km = (value: number): string => value.toFixed(1);
const whole = (value: number): string => Math.round(value).toLocaleString('en');
const COLUMNS: Readonly<Record<ReportKind, readonly Column[]>> = {
  summary: [{ field: 'vehicle', label: 'Vehicle' }, { field: 'driver', label: 'Driver' }, { field: 'trips', label: 'Trips', number: whole }, { field: 'km', label: 'Km', number: km }, { field: 'minutes', label: 'On the road', number: span }, { field: 'stood', label: 'Stood still', number: span }, { field: 'top', label: 'Top speed', number: (value) => `${value} km/h` }],
  trips: [{ field: 'date', label: 'Date' }, { field: 'vehicle', label: 'Vehicle' }, { field: 'from', label: 'From' }, { field: 'to', label: 'To' }, { field: 'start', label: 'Start', number: clock }, { field: 'minutes', label: 'Time', number: span }, { field: 'km', label: 'Km', number: km }, { field: 'top', label: 'Top speed', number: (value) => `${value} km/h` }],
  stops: [{ field: 'date', label: 'Date' }, { field: 'vehicle', label: 'Vehicle' }, { field: 'at', label: 'Where' }, { field: 'start', label: 'From', number: clock }, { field: 'end', label: 'Until', number: clock }, { field: 'minutes', label: 'Time', number: span }],
  fuel: [{ field: 'vehicle', label: 'Vehicle' }, { field: 'runs', label: 'Runs on' }, { field: 'km', label: 'Km', number: km }, { field: 'used', label: 'Used', number: km }, { field: 'per', label: 'For 100 km', number: km }, { field: 'cost', label: 'Cost', number: money }],
};

/** A report over some vehicles and days. Your server makes the rows; here they come from the history. */
@Injectable()
export class Report {
  private readonly fleet = inject(Fleet);
  readonly kind = signal<ReportKind>('summary');
  /** The first and last day, counted back from today. */
  readonly period = signal<readonly [from: number, until: number]>([6, 0]);
  /** The days were picked one by one. */
  readonly own = signal(false);
  /** Ids; empty is every vehicle. */
  readonly chosen = signal<readonly string[]>([]);
  readonly columns = computed(() => COLUMNS[this.kind()]);
  readonly vehicles = computed(() => this.fleet.vehicles().filter((it) => !this.chosen().length || this.chosen().includes(it.id)));
  readonly days = computed(() => {
    const [from, until] = this.period();
    return Array.from({ length: from - until + 1 }, (_, index) => daysBack(from - index));
  });
  private readonly driven = computed(() => this.vehicles().map((vehicle) => ({ vehicle, days: this.days().map((day) => ({ day, trips: tripsOf(vehicle, day) })) })));

  readonly rows = computed<Row[]>(() => {
    const sum = (trips: readonly Trip[], of: (trip: Trip) => number): number => trips.reduce((all, trip) => all + of(trip), 0);
    const base = (vehicle: Vehicle, day: string, minute: number, id: string) => ({ id: `${vehicle.id}-${id}`, vehicleId: vehicle.id, day, minute, vehicle: vehicle.name, date: dateOf(day).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }), order: `${day} ${String(minute).padStart(4, '0')}` });
    return this.driven().flatMap(({ vehicle, days }): Row[] => {
      const all = days.flatMap((own) => own.trips);
      const last = days.filter((own) => own.trips.length).at(-1)?.day ?? this.days().at(-1)!;
      if (this.kind() === 'summary') return [{ ...base(vehicle, last, 0, 'sum'), driver: this.fleet.driverOf(vehicle)?.name ?? 'Nobody', trips: all.length, km: sum(all, (trip) => trip.metres) / 1000, minutes: sum(all, (trip) => trip.end - trip.start), stood: days.reduce((total, own) => total + stopsOf(own.trips).reduce((minutes, stop) => minutes + stop.end - stop.start, 0), 0), top: Math.max(0, ...all.map((trip) => trip.top)) }];
      if (this.kind() === 'fuel') {
        const [used, distance] = [sum(all, (trip) => trip.used), sum(all, (trip) => trip.metres) / 1000];
        return [{ ...base(vehicle, last, 0, 'fuel'), runs: vehicle.electric ? 'Power, kWh' : 'Diesel, litres', km: distance, used, per: distance ? (used / distance) * 100 : 0, cost: used * (vehicle.electric ? PRICE.kwh : PRICE.litre) }];
      }
      if (this.kind() === 'trips') return days.flatMap(({ day, trips }) => trips.map((trip) => ({ ...base(vehicle, day, trip.start, trip.id), from: trip.from, to: trip.to, start: trip.start, minutes: trip.end - trip.start, km: trip.metres / 1000, top: trip.top })));
      return days.flatMap(({ day, trips }) => stopsOf(trips).map((stop) => ({ ...base(vehicle, day, stop.start, `${day}-${stop.start}`), at: stop.at, start: stop.start, end: stop.end, minutes: stop.end - stop.start })));
    });
  });

  /** What the chart shows of each day. */
  readonly bars = computed(() => {
    const kind = this.kind();
    const label = { summary: 'Km a day', trips: 'Trips a day', stops: 'Hours stood still a day', fuel: 'Cost a day' }[kind];
    const bars = this.days().map((day, index) => {
      const all = this.driven().map(({ vehicle, days }) => ({ vehicle, trips: days[index].trips }));
      const value = all.reduce((total, { vehicle, trips }) => total + (kind === 'trips' ? trips.length : kind === 'stops' ? stopsOf(trips).reduce((minutes, stop) => minutes + stop.end - stop.start, 0) / 60 : trips.reduce((sum, trip) => sum + (kind === 'fuel' ? trip.used * (vehicle.electric ? PRICE.kwh : PRICE.litre) : trip.metres / 1000), 0)), 0);
      return { day, value, text: kind === 'fuel' ? `€ ${Math.round(value)}` : whole(value) };
    });
    return { label, bars };
  });

  readonly figures = computed(() => {
    const all = this.driven().flatMap(({ vehicle, days }) => days.flatMap((own) => own.trips.map((trip) => ({ vehicle, trip }))));
    const total = (of: (own: (typeof all)[number]) => number): number => all.reduce((sum, own) => sum + of(own), 0);
    const metres = total((own) => own.trip.metres);
    const cost = total((own) => own.trip.used * (own.vehicle.electric ? PRICE.kwh : PRICE.litre));
    return [
      { label: 'Driven', value: formatDistance(metres) }, { label: 'Trips', value: whole(all.length) }, { label: 'On the road', value: span(total((own) => own.trip.end - own.trip.start)) },
      { label: 'Fuel and power', value: `€ ${whole(cost)}`, note: metres ? `€ ${(cost / (metres / 1000)).toFixed(2)} a km` : undefined },
    ];
  });

  save(): void {
    const columns = this.columns();
    const name = `${this.kind()}-${this.days()[0]}-${this.days().at(-1)}.csv`;
    download(name, 'text/csv', csvOf(columns.map((own) => own.label), this.rows().map((row) => columns.map((own) => (['start', 'end'].includes(own.field) ? clock(row[own.field] as number) : typeof row[own.field] === 'number' ? Math.round((row[own.field] as number) * 100) / 100 : row[own.field])))));
  }
}
