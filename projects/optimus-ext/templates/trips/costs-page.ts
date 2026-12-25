import { Component, computed, inject, input, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { UIChart } from '@openng/optimus-ui/chart';
import { ProgressBar } from '@openng/optimus-ui/progressbar';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { Balances } from './balances';
import { Costs } from './costs';
import { download, toCsv } from './csv';
import { Desk } from './desk';
import { COST_KINDS, costKind } from './kinds';
import { LOOK } from './look';
import type { Cost, CostKind, Trip } from './model';
import { inEuro, money } from './money';
import { Faces } from './parts';
import { Trips } from './trips';
import { count, dayName, firstName, sum } from './words';

/** A chart cannot read the colours of the theme, so these are the same ones as numbers. */
const COLORS: Readonly<Record<string, string>> = { sky: '#0ea5e9', indigo: '#6366f1', orange: '#f97316', pink: '#ec4899', teal: '#14b8a6', slate: '#64748b' };

/** What the trip costs: how much of the budget is gone and to what, every cost with who paid, and who owes whom. */
@Component({
  selector: 'ox-trips-costs-page',
  imports: [Balances, Button, Faces, OxEmptyState, ProgressBar, UIChart],
  template: `
    <div class="page">
      <div class="line wrap">
        <h2 class="grow">Costs</h2>
        @if (costs.current().length) { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-download" label="Download" (onClick)="save()" /> }
        @if (trips.mayEdit()) { <p-button size="small" icon="pi pi-plus" label="Add a cost" (onClick)="desk.cost.set({})" /> }
      </div>
      @if (costs.current().length) {
        <div class="parts">
          <div class="stack main">
            <section class="box top">
              <div class="total">
                <span class="muted small">Together</span><strong class="big number">{{ euros(costs.total()) }}</strong>
                @if (trip().budget) {
                  <p-progressbar [value]="part()" [showValue]="false" [class.over]="left() < 0" aria-label="Part of the budget that is spent" />
                  <span class="small" [class.bad]="left() < 0">{{ left() < 0 ? euros(-left()) + ' over the budget of ' + euros(trip().budget) : euros(left()) + ' left of ' + euros(trip().budget) }}</span>
                } @else if (trips.owns()) { <span><button type="button" class="plain link small" (click)="desk.trip.set({ id: trip().id })">Set a budget</button></span> }
                <dl class="small"><div><dt class="muted">A traveller</dt><dd class="number">{{ euros(each()) }}</dd></div><div><dt class="muted">Your part</dt><dd class="number">{{ euros(mine()) }}</dd></div>@if (daily()) { <div><dt class="muted">A day</dt><dd class="number">{{ euros(daily()) }}</dd></div> }</dl>
              </div>
              <div class="ring"><p-chart type="doughnut" height="11rem" [data]="$any(ring())" [options]="$any(options)" ariaLabel="What the money went to" /></div>
              <ul class="kinds" aria-label="Show one kind">
                @for (own of costs.byKind(); track own.id) { <li><button type="button" [attr.aria-pressed]="kind() === own.id" (click)="kind.set(kind() === own.id ? null : own.id)"><span class="dot" [style.background]="colors[own.hue]"></span><span class="grow cut">{{ own.name }}</span><span class="number">{{ euros(own.amount) }}</span></button></li> }
              </ul>
            </section>
            @if (kind(); as only) { <p class="line"><span class="muted">{{ words(shown().length, 'cost') }} for {{ kindOf(only).name.toLowerCase() }}</span><button type="button" class="plain link strong" (click)="kind.set(null)">Show all</button></p> }
            @for (day of days(); track day.day) {
              <section class="box" [attr.aria-label]="day.name">
                <header><h3 class="grow">{{ day.name }}</h3><span class="muted number">{{ euros(day.total) }}</span></header>
                <ul class="rows">
                  @for (own of day.costs; track own.id) {
                    <li><button type="button" class="plain" [disabled]="!trips.mayEdit()" (click)="desk.cost.set({ id: own.id })">
                      <i [class]="kindOf(own.kind).icon" [style.color]="colors[kindOf(own.kind).hue]" aria-hidden="true"></i>
                      <span class="what"><span class="name">{{ own.what }}</span><span class="muted small">{{ payer(own) }}</span></span>
                      <ox-trips-faces class="who" [ids]="parties(own)" />
                      <span class="end number"><strong>{{ money(own.amount, own.currency) }}</strong><span class="muted small">{{ share(own) }}</span></span>
                    </button></li>
                  }
                </ul>
              </section>
            }
          </div>
          <ox-trips-balances />
        </div>
      } @else {
        <ox-empty-state icon="pi pi-wallet" title="No costs yet" text="Note who paid for what. Everything is added up in euros, and at the end you see who owes whom." [actionLabel]="trips.mayEdit() ? 'Add a cost' : ''" (onAction)="desk.cost.set({})" />
      }
    </div>
  `,
  styles: [LOOK, `
    :host { display: block; }
    .parts { display: grid; grid-template-columns: minmax(0, 1fr) 24rem; align-items: start; gap: 1.25rem; }
    .main { gap: 1.25rem; }
    .top { display: grid; grid-template-columns: minmax(0, 1.1fr) 11rem minmax(0, 1.2fr); align-items: center; gap: 1.25rem; padding: 1.25rem; }
    .total { display: grid; gap: 0.375rem; }
    .big { font-size: 1.875rem; line-height: 1.2; }
    p-progressbar { display: block; --p-progressbar-height: 0.5rem; }
    .over { --p-progressbar-value-background: var(--p-red-500); }
    dl { display: flex; flex-wrap: wrap; gap: 0.25rem 1.25rem; margin-top: 0.375rem; }
    dd { font-weight: 600; }
    p-chart { display: block; }
    .kinds button { display: flex; align-items: center; gap: 0.625rem; box-sizing: border-box; width: 100%; padding: 0.375rem 0.625rem; border: 0; border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
    .kinds button:hover { background: var(--p-content-hover-background); }
    .kinds button:focus-visible { outline: 2px solid var(--p-primary-color); }
    .kinds [aria-pressed='true'], .kinds [aria-pressed='true']:hover { background: var(--p-highlight-background); color: var(--p-highlight-color); }
    .rows li + li { border-top: 1px solid var(--p-content-border-color); }
    .rows .plain { display: flex; align-items: center; gap: 0.875rem; box-sizing: border-box; width: 100%; padding: 0.625rem 1rem; }
    .rows .plain:not(:disabled):hover { background: var(--p-content-hover-background); --ox-avatar-stack-ground: var(--p-content-hover-background); }
    .rows .plain:disabled { cursor: default; }
    .what { display: grid; flex: 1; min-width: 0; line-height: 1.4; }
    .name { overflow-wrap: anywhere; }
    .end { display: grid; justify-items: end; line-height: 1.4; }
    strong { font-weight: 600; }
    @container (max-width: 62rem) { .parts { grid-template-columns: minmax(0, 1fr); } }
    @container (max-width: 40rem) { .top { grid-template-columns: minmax(0, 1fr); } .ring { display: none; } .who { display: none; } }
  `],
})
export class CostsPage {
  protected readonly costs = inject(Costs);
  protected readonly desk = inject(Desk);
  protected readonly trips = inject(Trips);
  readonly trip = input.required<Trip>();
  protected readonly kind = signal<CostKind | null>(null);
  protected readonly colors = COLORS;
  protected readonly euros = money;
  protected readonly money = money;
  protected readonly words = count;
  protected readonly kindOf = costKind;

  protected readonly left = computed(() => this.trip().budget - this.costs.total());
  protected readonly part = computed(() => Math.min(100, Math.round((this.costs.total() / this.trip().budget) * 100)));
  protected readonly each = computed(() => this.costs.total() / Math.max(1, this.trips.travellers(this.trip()).length));
  protected readonly mine = computed(() => sum(this.costs.current().map((own) => this.costs.mine(own))));
  /** A day of the trip, once it is over: before that the sum is not complete. */
  protected readonly daily = computed(() => (this.trips.phase(this.trip()) === 'past' ? this.costs.total() / Math.max(1, this.trips.days().length) : 0));
  protected readonly ring = computed(() => ({ labels: this.costs.byKind().map(({ name }) => name), datasets: [{ data: this.costs.byKind().map(({ amount }) => Math.round(amount)), backgroundColor: this.costs.byKind().map(({ hue }) => COLORS[hue]), borderWidth: 0, spacing: 2 }] }));
  protected readonly options = { cutout: '68%', maintainAspectRatio: false, animation: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: ({ parsed }: { parsed: number }) => ` ${money(parsed)}` } } } };

  protected readonly shown = computed(() => this.costs.current().filter((own) => !this.kind() || own.kind === this.kind()));
  protected readonly days = computed(() => [...new Set(this.shown().map(({ day }) => day))].map((day) => {
    const costs = this.shown().filter((own) => own.day === day);
    return { day, name: dayName(day), costs, total: sum(costs.map(({ amount, currency }) => inEuro(amount, currency))) };
  }));

  protected parties(own: Cost): readonly string[] {
    return Object.keys(own.split.parts).filter((id) => own.split.parts[id] > 0);
  }
  protected payer(own: Cost): string {
    const many = this.parties(own).length;
    return `${own.by === this.desk.viewer() ? 'You' : firstName(this.desk.person(own.by).name)} paid${many > 1 ? `, split between ${many}` : ''}`;
  }
  protected share(own: Cost): string {
    const mine = this.costs.mine(own);
    return [own.currency === 'EUR' ? '' : money(inEuro(own.amount, own.currency)), mine ? `yours ${money(mine)}` : 'not yours'].filter(Boolean).join(' · ');
  }
  protected save(): void {
    download(`${this.trip().id}-costs.csv`, toCsv([['Day', 'What', 'Kind', 'Amount', 'Currency', 'In euros', 'Paid by', 'Split between'], ...this.costs.current().map((own) => [own.day, own.what, COST_KINDS.find(({ id }) => id === own.kind)!.name, own.amount, own.currency, Math.round(inEuro(own.amount, own.currency) * 100) / 100, this.desk.person(own.by).name, this.parties(own).map((id) => this.desk.person(id).name).join(', ')])]));
  }
}
