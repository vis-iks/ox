import { CdkDrag, CdkDragHandle, CdkDropList } from '@angular/cdk/drag-drop';
import { Component, ElementRef, Injector, afterNextRender, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AutoComplete } from '@openng/optimus-ui/autocomplete';
import { Button } from '@openng/optimus-ui/button';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { Select } from '@openng/optimus-ui/select';
import { OxReorderList, type ReorderMove, applyReorder } from 'optimus-ext/reorder-list';
import { RATES, named } from './accounts';
import { Books } from './books';
import { PRODUCTS } from './data';
import { LOOK, QUIET } from './look';
import type { Invoice, Line } from './model';
import { isIncomplete, lineCents } from './sums';
import { money } from './words';

/**
 * The lines of an invoice, typed where they stand. A few letters of something you sold before fill in the rest,
 * Enter in the price goes on to the next line, and the grip or Alt and an arrow moves one.
 */
@Component({
  selector: 'ox-ledger-lines',
  imports: [AutoComplete, Button, CdkDrag, CdkDragHandle, CdkDropList, FormsModule, InputNumber, OxReorderList, Select],
  template: `
    <div class="row head small muted" aria-hidden="true"><span class="what">Description</span><span class="end">Quantity</span><span class="end">Price</span><span class="end rate">VAT</span><span class="end">Amount</span></div>
    @if (writing()) {
      <ol cdkDropList aria-label="Lines" [oxReorderList]="ids()" (onReorder)="move($event)">
        @for (line of invoice().lines; track line.id; let at = $index) {
          <li cdkDrag cdkDragLockAxis="y" class="row" [attr.data-reorder-label]="line.text || 'Line ' + (at + 1)" [class.wrong]="tried() && wrong(line)">
            <button type="button" class="grip" cdkDragHandle [attr.aria-label]="'Move line ' + (at + 1) + ' with Alt and an arrow'" title="Drag, or Alt and an arrow"><i class="pi pi-bars" aria-hidden="true"></i></button>
            <div class="what">
              <p-autocomplete size="small" fluid data-first appendTo="body" [delay]="80" placeholder="What did you do" [ariaLabel]="'Description of line ' + (at + 1)" [suggestions]="$any(found())" [ngModel]="line.text" (ngModelChange)="set(line.id, { text: $event ?? '' })" (completeMethod)="find($event.query)" (onSelect)="fill(line, $event.value)">
                <ng-template #item let-text><span class="line offer"><span class="grow">{{ text }}</span><span class="muted number">{{ priceOf(text) }}</span></span></ng-template>
              </p-autocomplete>
              <p-select class="account" size="small" appendTo="body" optionLabel="label" optionValue="id" placeholder="Which income is it" [options]="$any(accounts)" [ariaLabel]="'Account of line ' + (at + 1)" [ngModel]="line.account" (ngModelChange)="set(line.id, { account: $event })" />
            </div>
            <p-inputnumber size="small" fluid locale="en" [inputStyle]="{ 'text-align': 'end' }" [maxFractionDigits]="2" [ariaLabel]="'Quantity of line ' + (at + 1)" [ngModel]="line.quantity" (ngModelChange)="set(line.id, { quantity: $event })" />
            <p-inputnumber size="small" fluid locale="en" [inputStyle]="{ 'text-align': 'end' }" placeholder="0.00" [minFractionDigits]="2" [maxFractionDigits]="2" [ariaLabel]="'Price of line ' + (at + 1)" [ngModel]="line.price" (ngModelChange)="set(line.id, { price: $event })" (keydown.enter)="next($event, at)" />
            <p-select class="rate" size="small" fluid appendTo="body" optionLabel="label" optionValue="rate" [options]="rates" [ariaLabel]="'VAT of line ' + (at + 1)" [ngModel]="line.vat" (ngModelChange)="set(line.id, { vat: $event })" />
            <span class="end number amount">{{ euros(line) }}</span>
            <p-button class="away" size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" [ariaLabel]="'Remove line ' + (at + 1)" (onClick)="remove(line.id)" />
          </li>
        }
      </ol>
      <p-button class="more" size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="Add a line" (onClick)="add()" />
    } @else {
      <ol aria-label="Lines">
        @for (line of invoice().lines; track line.id) {
          <li class="row"><span class="what">{{ line.text }}</span><span class="end number">{{ line.quantity }}</span><span class="end number">{{ price(line.price) }}</span><span class="end number rate">{{ line.vat }}%</span><span class="end number amount">{{ euros(line) }}</span></li>
        }
      </ol>
    }
  `,
  styles: [LOOK, QUIET, `
    :host { display: block; --columns: minmax(0, 1fr) 4.5rem 6rem 4.5rem 6.25rem; }
    .row { position: relative; display: grid; grid-template-columns: var(--columns); align-items: center; gap: 0 0.5rem; padding: 0.5rem 0; border-bottom: 1px solid var(--p-content-border-color); }
    .head { padding-top: 0; }
    /* The words over a column stand where the words in its fields do. */
    :host(.writing) .head { padding-inline: 0.625rem; margin-inline: 0; }
    :host(.writing) .row > .what { margin-inline-start: -0.625rem; }
    :host(.writing) .head > .what { margin-inline-start: -0.625rem; }
    :host(.writing) .head > :last-child { margin-inline-end: -0.625rem; }
    li.row { background: var(--p-content-background); }
    .what { min-width: 0; overflow-wrap: anywhere; }
    .account { --p-select-sm-padding-y: 0.125rem; --p-select-sm-font-size: 0.8125rem; --p-select-color: var(--p-text-muted-color); max-width: 100%; }
    :is(.account, .rate) ::ng-deep .p-select-dropdown { width: 1.5rem; }
    .rate ::ng-deep .p-select-label { padding-inline-end: 0; text-align: end; }
    .grip { position: absolute; inset: 0 auto 0 -2.125rem; display: grid; place-items: center; width: 1.5rem; padding: 0; border: 0; border-radius: var(--p-content-border-radius); background: none; color: var(--p-text-muted-color); font-size: 0.75rem; cursor: grab; opacity: 0; }
    .grip:focus-visible { outline: 2px solid var(--p-primary-color); }
    .away { position: absolute; inset-inline-end: -2.375rem; opacity: 0; }
    li:is(:hover, :focus-within) > :is(.grip, .away) { opacity: 1; }
    .more { display: inline-block; margin: 0.375rem 0 0 -0.625rem; }
    .offer { min-width: 18rem; }
    .wrong { background: color-mix(in srgb, var(--p-red-500) 8%, var(--p-content-background)); }
    .cdk-drag-preview { box-shadow: 0 0 0 1px var(--p-content-border-color), var(--p-overlay-navigation-shadow); }
    .cdk-drag-placeholder { opacity: 0.4; }
    .cdk-drag-animating, .cdk-drop-list-dragging .row:not(.cdk-drag-placeholder) { transition: transform 0.2s; }
    @media (hover: none) { .grip, .away { opacity: 1; } }
    /* On a narrow sheet the numbers go under the words. */
    @container sheet (max-width: 34rem) {
      :host { --columns: 4.25rem minmax(0, 1fr) 4.5rem minmax(4.75rem, auto); }
      .row { gap: 0 0.25rem; }
      .head { display: none; }
      .what { grid-column: 1 / -1; }
      li .what { padding-inline-end: 1.5rem; }
      li > .what + .end { text-align: start; }
      :host(.writing) li > p-inputnumber:nth-of-type(1) { margin-inline-start: -0.625rem; }
      .grip { display: none; }
      .away { inset: 0.25rem -0.5rem auto auto; opacity: 1; }
    }
  `],
  host: { '[class.writing]': 'writing()' },
})
export class SheetLines {
  private readonly books = inject(Books);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  readonly invoice = input.required<Invoice>();
  readonly writing = input(false);
  /** Somebody wanted to send it: show what is not filled in. */
  readonly tried = input(false);
  protected readonly rates = RATES;
  protected readonly accounts = named('income');
  protected readonly wrong = isIncomplete;
  protected readonly found = signal<readonly string[]>([]);
  protected readonly ids = computed(() => this.invoice().lines.map(({ id }) => id));
  protected readonly euros = (line: Line): string => money(lineCents(line));
  protected readonly price = (euros: number | null): string => money((euros ?? 0) * 100);
  protected readonly priceOf = (text: string): string => this.price(PRODUCTS.find((own) => own.text === text)?.price ?? null);

  protected set(id: string, change: Partial<Line>): void {
    this.books.change(this.invoice().id, { lines: this.invoice().lines.map((own) => (own.id === id ? { ...own, ...change } : own)) });
  }
  protected find(query: string): void {
    this.found.set(PRODUCTS.map(({ text }) => text).filter((text) => text.toLowerCase().includes(query.trim().toLowerCase())));
  }
  protected fill(line: Line, text: string): void {
    const own = PRODUCTS.find((one) => one.text === text);
    if (own) this.set(line.id, own);
  }
  protected add(): void {
    this.books.change(this.invoice().id, { lines: [...this.invoice().lines, this.books.newLine(this.invoice().lines.at(-1)?.vat)] });
    this.focus(this.invoice().lines.length);
  }
  /** Enter goes down a line, and makes one after the last. */
  protected next(event: Event, at: number): void {
    event.preventDefault();
    if (at === this.invoice().lines.length - 1) this.add();
    else this.focus(at + 1);
  }
  protected remove(id: string): void {
    this.books.change(this.invoice().id, { lines: this.invoice().lines.filter((own) => own.id !== id) });
  }
  protected move(move: ReorderMove): void {
    this.books.change(this.invoice().id, { lines: applyReorder(this.invoice().lines, move) });
  }
  private focus(at: number): void {
    afterNextRender(() => this.host.nativeElement.querySelectorAll<HTMLElement>('[data-first] input')[at]?.focus(), { injector: this.injector });
  }
}
