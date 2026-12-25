import { Component, computed, inject } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Costs } from './costs';
import { Desk } from './desk';
import { LOOK } from './look';
import { exact } from './money';
import { Face } from './parts';
import { Trips } from './trips';
import { firstName, shortDay } from './words';

/** Who paid how much, who owes whom, and what was paid back. */
@Component({
  selector: 'ox-trips-balances',
  imports: [Button, Face],
  template: `
    <section class="box">
      <header><h3>Who owes whom</h3></header>
      <ul class="debts">
        @for (own of costs.debts(); track own.from + own.to) {
          <li><ox-trips-face size="small" [id]="own.from" /><span class="grow"><strong>{{ name(own.from) }}</strong> pays <strong>{{ name(own.to) }}</strong></span><span class="number strong">{{ euros(own.amount) }}</span>@if (trips.mayEdit()) { <p-button size="small" severity="secondary" [outlined]="true" label="Paid" [ariaLabel]="name(own.from) + ' paid ' + name(own.to)" (onClick)="desk.pay.set(own)" /> }</li>
        } @empty { <li class="muted">Nobody owes anybody anything.</li> }
      </ul>
      <table>
        <thead><tr><th scope="col">Traveller</th><th scope="col" class="end">Paid</th><th scope="col" class="end">Own part</th><th scope="col" class="end">Open</th></tr></thead>
        <tbody>@for (own of rows(); track own.id) { <tr><th scope="row"><span class="line"><ox-trips-face size="small" [id]="own.id" /><span class="cut">{{ own.name }}</span></span></th><td class="end number">{{ euros(own.paid) }}</td><td class="end number">{{ euros(own.share) }}</td><td class="end number" [class.good]="own.open > 0.04" [class.bad]="own.open < -0.04">{{ own.open > 0.04 ? '+' : '' }}{{ euros(own.open) }}</td></tr> }</tbody>
      </table>
      @if (costs.paid().length) {
        <ul class="paid small">
          @for (own of costs.paid(); track own.id) { <li><i class="pi pi-check good" aria-hidden="true"></i><span class="grow">{{ name(own.from) }} paid {{ name(own.to) }} {{ euros(own.amount) }}, <span class="muted">{{ day(own.day) }}</span></span>@if (trips.mayEdit()) { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" ariaLabel="This was not paid" title="This was not paid" (onClick)="costs.unpay(own)" /> }</li> }
        </ul>
      }
    </section>
  `,
  styles: [LOOK, `
    :host { display: block; container-type: inline-size; }
    .debts { display: grid; gap: 0.625rem; padding: 0.75rem 1rem; }
    li { display: flex; align-items: center; gap: 0.625rem; }
    .paid { padding: 0.5rem 0.5rem 0.5rem 1rem; border-top: 1px solid var(--p-content-border-color); }
    table { width: 100%; border-top: 1px solid var(--p-content-border-color); border-collapse: collapse; font-size: 0.875rem; }
    th, td { padding: 0.5rem 0.375rem; font-weight: 400; text-align: start; white-space: nowrap; }
    thead th { color: var(--p-text-muted-color); }
    tbody :is(th, td) { border-top: 1px solid var(--p-content-border-color); }
    :is(th, td):first-child { width: 30%; max-width: 0; padding-inline-start: 1rem; }
    :is(th, td):last-child { padding-inline-end: 1rem; }
    .end { text-align: end; }
  `],
})
export class Balances {
  protected readonly costs = inject(Costs);
  protected readonly desk = inject(Desk);
  protected readonly trips = inject(Trips);
  protected readonly euros = exact;
  protected readonly day = shortDay;
  protected readonly rows = computed(() => Object.entries(this.costs.balances()).map(([id, own]) => ({ id, name: this.name(id), ...own })));
  protected name(id: string): string {
    return firstName(this.desk.person(id).name);
  }
}
