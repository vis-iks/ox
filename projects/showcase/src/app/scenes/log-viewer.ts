import { Component, DestroyRef, inject, signal } from '@angular/core';
import { type LogLevel, type LogViewerColumn, type LogViewerEntry, OxLogViewer } from 'optimus-ext/log-viewer';

interface Line extends LogViewerEntry {
  readonly service: string;
  readonly host: string;
  readonly took: number;
}

const EVENTS: readonly [LogLevel, string, string, number][] = [
  ['info', 'booking', 'POST /bookings 201', 84],
  ['info', 'timetable', 'GET /sailings?date=2026-10-14 200', 12],
  ['debug', 'timetable', 'Timetable served from the cache', 1],
  ['info', 'payments', 'Payment of 48.50 settled', 212],
  ['warn', 'payments', 'Bank answered late, trying again', 2140],
  ['info', 'tickets', 'Ticket sent to the phone', 63],
  ['debug', 'booking', 'Connection pool at 80%', 3],
  ['error', 'payments', 'Payment declined: card expired', 318],
  ['info', 'gate', 'Vehicle on lane 3 checked in', 41],
  ['warn', 'gate', 'Camera on lane 1 is slow to answer', 1320],
  ['info', 'booking', 'GET /bookings/7T2K 200', 9],
];

const line = (i: number): Line => {
  const [level, service, message, took] = EVENTS[(i * 7) % EVENTS.length];
  return { id: `${i}`, time: new Date(Date.UTC(2026, 9, 14, 9, 12) + i * 1370).toISOString(), level, service, host: `node-${(i % 3) + 1}`, message, took: took + (i % 7) };
};

@Component({
  selector: 'sc-scene-log-viewer',
  imports: [OxLogViewer],
  template: `<ox-log-viewer [entries]="lines()" [columns]="columns" sortable filterable height="24rem" timeZone="Europe/Amsterdam" ariaLabel="Log of the booking site" />`,
  styles: `:host { display: block; }`,
})
export class LogViewerScene {
  protected readonly lines = signal<readonly Line[]>(Array.from({ length: 400 }, (_, i) => line(i)));
  protected readonly columns: readonly LogViewerColumn[] = [
    { id: 'service', label: 'Service', value: (entry) => (entry as Line).service, accent: true, minWidth: 520 },
    { id: 'host', label: 'Host', value: (entry) => (entry as Line).host, minWidth: 760 },
    { id: 'took', label: 'Took', value: (entry) => `${(entry as Line).took} ms`, sortValue: (entry) => (entry as Line).took, filterable: false, minWidth: 640 },
  ];

  constructor() {
    const timer = setInterval(() => this.lines.update((lines) => [...lines, line(lines.length)]), 2500);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }
}
