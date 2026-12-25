import { Injectable, computed, inject, signal } from '@angular/core';
import { settleUp } from 'optimus-ext/amount-split';
import { COSTS, PAYMENTS } from './data';
import { Desk, keep } from './desk';
import { COST_KINDS } from './kinds';
import type { Cost, CostKind, Payment, Trip } from './model';
import { balancesOf, inEuro, money, partsOf } from './money';
import { Trips } from './trips';
import { firstName, sum } from './words';

/** What the trip costs, who paid and who owes whom. Everything is added up in euros. */
@Injectable()
export class Costs {
  private readonly desk = inject(Desk);
  private readonly trips = inject(Trips);
  readonly all = signal<readonly Cost[]>(COSTS);
  readonly payments = signal<readonly Payment[]>(PAYMENTS);

  /** Of the trip on the screen, the last one first. */
  readonly current = computed(() => this.of(this.desk.place().trip ?? ''));
  readonly paid = computed(() => this.payments().filter((own) => own.trip === this.desk.place().trip));
  readonly total = computed(() => sum(this.current().map(({ amount, currency }) => inEuro(amount, currency))));
  readonly balances = computed(() => { const trip = this.trips.current(); return trip ? balancesOf(this.trips.travellers(trip), this.current(), this.paid()) : {}; });
  /** Who pays whom, in as few payments as it takes. */
  readonly debts = computed(() => settleUp(Object.fromEntries(Object.entries(this.balances()).map(([id, { open }]) => [id, open]))).filter(({ amount }) => amount >= 0.05));
  readonly byKind = computed(() => COST_KINDS.map((kind) => ({ ...kind, amount: this.sumOf(kind.id) })).filter(({ amount }) => amount > 0).sort((a, b) => b.amount - a.amount));

  of(trip: string): readonly Cost[] {
    return this.all().filter((own) => own.trip === trip).sort((a, b) => b.day.localeCompare(a.day));
  }
  private sumOf(kind: CostKind): number {
    return sum(this.current().filter((own) => own.kind === kind).map(({ amount, currency }) => inEuro(amount, currency)));
  }
  get(id: string | undefined): Cost | null {
    return this.all().find((own) => own.id === id) ?? null;
  }
  forBooking(id: string): readonly Cost[] {
    return this.all().filter(({ booking }) => booking === id);
  }
  /** What this viewer takes of it, in euros. */
  mine(cost: Cost): number {
    return partsOf(cost)[this.desk.viewer()] ?? 0;
  }

  save(draft: Omit<Cost, 'id'> & { readonly id?: string }): void {
    const made: Cost = { ...draft, id: draft.id ?? this.desk.id('cost') };
    const fresh = !draft.id;
    this.all.update((all) => (fresh ? [...all, made] : all.map((own) => (own.id === made.id ? made : own))));
    if (fresh) this.desk.tell(Object.keys(made.split.parts).filter((id) => made.split.parts[id] > 0), 'receipt', `${firstName(this.desk.person(made.by).name)} paid for ${made.what}`, money(made.amount, made.currency), { page: 'trip', trip: made.trip, tab: 'costs' });
  }
  remove(cost: Cost): void {
    const undo = keep(this.all);
    this.all.update((all) => all.filter(({ id }) => id !== cost.id));
    this.desk.undoable(`${cost.what} is gone`, undo);
  }
  pay(trip: Trip, from: string, to: string, amount: number): void {
    const undo = keep(this.payments);
    this.payments.update((all) => [...all, { id: this.desk.id('pay'), trip: trip.id, from, to, amount, day: this.desk.today() }]);
    const names = [from, to].map((id) => firstName(this.desk.person(id).name));
    this.desk.tell([from, to], 'euro', `${names[0]} paid ${names[1]} ${money(amount)}`, trip.name, { page: 'trip', trip: trip.id, tab: 'costs' });
    this.desk.undoable(`${names[0]} paid ${names[1]} ${money(amount)}`, undo);
  }
  unpay(payment: Payment): void {
    const undo = keep(this.payments);
    this.payments.update((all) => all.filter(({ id }) => id !== payment.id));
    this.desk.undoable('The payment is gone', undo);
  }
}
