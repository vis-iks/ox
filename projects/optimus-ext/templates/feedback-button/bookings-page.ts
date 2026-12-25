import { Component, computed, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Message } from '@openng/optimus-ui/message';
import { TableModule } from '@openng/optimus-ui/table';
import { Tag } from '@openng/optimus-ui/tag';
import { OxKpi } from 'optimus-ext/kpi';
import { BOOKINGS } from './data';
import { LOOK } from './look';
import type { Booking } from './model';

const STATES: Readonly<Record<Booking['state'], { readonly name: string; readonly tone: 'secondary' | 'info' | 'success' | 'danger' }>> = { due: { name: 'Due', tone: 'secondary' }, out: { name: 'Out', tone: 'info' }, back: { name: 'Back', tone: 'success' }, late: { name: 'Late', tone: 'danger' } };
const EURO = new Intl.NumberFormat('en', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });

/** A page of an app to use the button on. The export fails, on purpose: the message about it leads to the form, with what happened filled in. */
@Component({
  selector: 'ox-feedback-bookings',
  imports: [Button, FormsModule, InputText, Message, OxKpi, TableModule, Tag],
  template: `
    @if (failed()) {
      <p-message severity="error" [closable]="true" (onClose)="failed.set(false)" role="alert"><div class="line wrap"><span>The export did not work.</span><p-button size="small" severity="danger" [outlined]="true" label="Tell us" (onClick)="told.emit()" /></div></p-message>
    }
    <div class="numbers">
      <ox-kpi label="Out now" [value]="'' + out()" />
      <ox-kpi label="Late" [value]="'' + late()" />
      <ox-kpi label="Today" [value]="euro(total())" />
    </div>
    <div class="line wrap">
      <input pInputText pSize="small" type="search" class="search" aria-label="Search the bookings" placeholder="Search a boat or a customer" [ngModel]="words()" (ngModelChange)="words.set($event)" />
      <span class="grow"></span>
      <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-download" label="Export" [loading]="busy()" (onClick)="export()" />
    </div>
    <p-table class="box" [value]="$any(shown())" [tableStyle]="{ minWidth: '38rem' }">
      <ng-template #header><tr><th>Boat</th><th>Time</th><th>Customer</th><th class="end">People</th><th class="end">Price</th><th>State</th></tr></ng-template>
      <ng-template #body let-row><tr><td class="strong">{{ row.boat }}</td><td class="time">{{ row.from }} – {{ row.to }}</td><td><span data-private>{{ row.who }}</span></td><td class="end">{{ row.people }}</td><td class="end">{{ row.price }}</td><td><p-tag [severity]="row.tone" [value]="row.name" /></td></tr></ng-template>
      <ng-template #emptymessage><tr><td colspan="6" class="muted">No booking fits that.</td></tr></ng-template>
    </p-table>
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 1.25rem; max-width: 70rem; }
    .numbers { display: grid; grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr)); gap: 1rem; }
    .search { width: min(18rem, 100%); }
    .time { white-space: nowrap; font-variant-numeric: tabular-nums; }
    .end { text-align: end; font-variant-numeric: tabular-nums; }
    p-table { display: block; }
  `],
})
export class BookingsPage {
  /** Somebody wants to tell that the export failed. */
  readonly told = output();
  protected readonly words = signal('');
  protected readonly busy = signal(false);
  protected readonly failed = signal(false);
  protected readonly euro = (euros: number): string => EURO.format(euros);
  protected readonly out = computed(() => BOOKINGS.filter(({ state }) => state === 'out' || state === 'late').length);
  protected readonly late = computed(() => BOOKINGS.filter(({ state }) => state === 'late').length);
  protected readonly total = computed(() => BOOKINGS.reduce((all, { euros }) => all + euros, 0));
  protected readonly shown = computed(() => BOOKINGS.filter(({ boat, who }) => `${boat} ${who}`.toLowerCase().includes(this.words().trim().toLowerCase())).map((own) => ({ ...own, ...STATES[own.state], price: EURO.format(own.euros) })));

  protected export(): void {
    this.failed.set(false);
    this.busy.set(true);
    setTimeout(() => {
      this.busy.set(false);
      this.failed.set(true);
      console.error(new Error('The export took too long (504)'));
    }, 900);
  }
}
