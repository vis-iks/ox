import { Component, computed, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { OxItemPicker } from 'optimus-ext/item-picker';
import { Book } from './book';
import { total } from './data-book';
import { LOOK } from './look';
import type { Deal, Line } from './model';
import { PRODUCTS } from './names';
import { money } from './words';

/** What they buy: how many of what, with what off. The value of the deal follows it. */
@Component({
  selector: 'ox-crm-lines',
  imports: [Button, FormsModule, InputNumber, OxItemPicker],
  template: `
    @for (line of deal().lines; track line.product; let at = $index) {
      <div class="row">
        <span class="line"><span class="grow">{{ product(line).name }}</span><span class="number strong">{{ euros(sum([line])) }}</span></span>
        <span class="line small muted">
          <p-inputnumber size="small" inputStyleClass="many" [ariaLabel]="'How many of ' + product(line).name" [min]="1" [ngModel]="line.count" (ngModelChange)="set(at, { count: $event ?? 1 })" />
          <span class="grow number">× {{ euros(product(line).price) }}</span>
          <p-inputnumber size="small" inputStyleClass="off" suffix="% off" [ariaLabel]="'Off the price of ' + product(line).name" [min]="0" [max]="100" [ngModel]="line.off" (ngModelChange)="set(at, { off: $event ?? 0 })" />
          <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" [ariaLabel]="'Take off ' + product(line).name" title="Take it off" (onClick)="set(at, null)" />
        </span>
      </div>
    }
    <div class="line">
      <ox-item-picker label="Add" icon="pi pi-plus" [searchable]="false" [items]="rest()" [selected]="[]" (selectedChange)="add($event[0])" />
      <span class="grow"></span>
      @if (deal().lines.length) { <span class="muted small">For a year</span><span class="number strong">{{ euros(deal().value) }}</span> }
    </div>
  `,
  styles: [LOOK, `:host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.75rem; } .row { display: grid; gap: 0.375rem; padding-bottom: 0.75rem; border-bottom: 1px solid var(--p-content-border-color); } :host ::ng-deep .many { width: 3.5rem; } :host ::ng-deep .off { width: 5rem; }`],
})
export class Lines {
  private readonly book = inject(Book);
  readonly deal = input.required<Deal>();
  protected readonly euros = money;
  protected readonly sum = total;
  protected readonly rest = computed(() => PRODUCTS.filter(({ id }) => !this.deal().lines.some(({ product }) => product === id)).map(({ id, name, price }) => ({ id, label: name, detail: money(price) })));

  protected product({ product }: Line): (typeof PRODUCTS)[number] {
    return PRODUCTS.find(({ id }) => id === product)!;
  }
  protected set(at: number, patch: Partial<Line> | null): void {
    const lines = this.deal().lines;
    this.book.setLines(this.deal().id, patch ? lines.map((own, index) => (index === at ? { ...own, ...patch } : own)) : lines.filter((_, index) => index !== at));
  }
  protected add(product: string | undefined): void {
    if (product) this.book.setLines(this.deal().id, [...this.deal().lines, { product, count: 1, off: 0 }]);
  }
}
