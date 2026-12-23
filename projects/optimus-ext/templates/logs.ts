import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { MultiSelect } from '@openng/optimus-ui/multiselect';
import { type LogFilters, type LogLevel, type LogViewerColumn, type LogViewerEntry, OxLogViewer, filterLogEntries, logFilterOptions } from 'optimus-ext/log-viewer';

interface Line extends LogViewerEntry {
  readonly service: string;
}

const EVENTS: readonly (readonly [LogLevel, string, string])[] = [
  ['info', 'booking', 'POST /bookings 201'],
  ['info', 'timetable', 'GET /sailings?date=2026-10-14 200'],
  ['debug', 'timetable', 'Timetable served from the cache'],
  ['info', 'payments', 'Payment of 48.50 settled'],
  ['warn', 'payments', 'Bank answered late, trying again'],
  ['error', 'payments', 'Payment declined: card expired'],
  ['info', 'gate', 'Vehicle on lane 3 checked in'],
  ['warn', 'gate', 'Camera on lane 1 is slow to answer'],
];
const START = Date.UTC(2026, 9, 14, 9, 12);
const lineAt = (i: number): Line => {
  const [level, service, message] = EVENTS[(i * 5) % EVENTS.length];
  return { id: `${i}`, time: new Date(START + i * 1370).toISOString(), level, service, message };
};
const COLUMNS: readonly LogViewerColumn[] = [{ id: 'service', label: 'Service', value: (entry) => (entry as Line).service, accent: true, minWidth: 480 }];
const LEVEL_WORDS: Readonly<Record<string, string>> = { trace: 'Trace', debug: 'Debug', info: 'Info', warn: 'Warn', error: 'Error', fatal: 'Fatal' };

/**
 * A log that keeps coming in, with a search field and filters by level and service. The viewer shows
 * the lines that are left and still follows the newest one. Replace `lines` and `COLUMNS` with your
 * own, and add your stream to `lines`.
 */
@Component({
  selector: 'ox-logs-page',
  imports: [Button, FormsModule, IconField, InputIcon, InputText, MultiSelect, OxLogViewer],
  styles: `
    :host { display: flex; flex-direction: column; gap: 1rem; height: 100%; overflow: auto; padding: 1.5rem; box-sizing: border-box; }
    h2 { margin: 0; font-size: 1.25rem; font-weight: 600; }
    .filters { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
    .search { flex: 1 1 14rem; max-width: 24rem; }
    .search input { width: 100%; }
    p-multiselect { flex: 1 1 9rem; max-width: 12rem; }
  `,
  template: `
    <h2>Logs</h2>
    <div class="filters">
      <p-iconfield class="search">
        <p-inputicon class="pi pi-search" />
        <input pInputText type="search" placeholder="Search" aria-label="Search the log" [ngModel]="search()" (ngModelChange)="search.set($event)" />
      </p-iconfield>
      <p-multiselect [options]="levels()" optionLabel="label" optionValue="value" placeholder="All levels" ariaLabel="Level" [showHeader]="false" [ngModel]="pickedLevels()" (ngModelChange)="pick('level', $event)" />
      <p-multiselect [options]="services()" optionLabel="label" optionValue="value" placeholder="All services" ariaLabel="Service" [showHeader]="false" [ngModel]="pickedServices()" (ngModelChange)="pick('service', $event)" />
      @if (narrowed()) {
        <p-button label="Clear" severity="secondary" [text]="true" (onClick)="clear()" />
      }
    </div>
    <ox-log-viewer [entries]="shown()" [columns]="columns" [search]="search()" height="24rem" timeZone="Europe/Amsterdam" [emptyText]="narrowed() ? 'No lines match.' : null" />
  `,
})
export class LogsPage {
  readonly columns = COLUMNS;
  readonly lines = signal<readonly Line[]>(Array.from({ length: 400 }, (_, i) => lineAt(i)));
  readonly search = signal('');
  readonly filters = signal<LogFilters>({});
  readonly shown = computed(() => filterLogEntries(this.lines(), COLUMNS, this.filters(), this.search()));
  readonly narrowed = computed(() => !!this.search().trim() || Object.values(this.filters()).some((values) => values.length));
  readonly pickedLevels = computed(() => [...(this.filters()['level'] ?? [])]);
  readonly pickedServices = computed(() => [...(this.filters()['service'] ?? [])]);
  readonly levels = computed(() => this.options('level'));
  readonly services = computed(() => this.options('service'));

  constructor() {
    const timer = setInterval(() => this.lines.update((lines) => [...lines, lineAt(lines.length)]), 2500);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  pick(field: string, values: readonly string[] | null): void {
    this.filters.update((filters) => ({ ...filters, [field]: values ?? [] }));
  }

  clear(): void {
    this.search.set('');
    this.filters.set({});
  }

  /** The values of a field, each with how many lines it has under the other filters. */
  private options(field: string): { value: string; label: string }[] {
    return logFilterOptions(this.lines(), COLUMNS, field, this.filters(), this.search()).map(({ value, count }) => ({ value, label: `${LEVEL_WORDS[value] ?? value} (${count})` }));
  }
}
