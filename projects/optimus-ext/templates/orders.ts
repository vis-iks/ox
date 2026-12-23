import { Component, ElementRef, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Button } from '@openng/optimus-ui/button';
import { TableModule } from '@openng/optimus-ui/table';
import { Tag } from '@openng/optimus-ui/tag';
import { OxInspectorSection } from 'optimus-ext/inspector-section';
import { OxPagerStepper } from 'optimus-ext/pager-stepper';
import { OxPropertyList, type PropertySection } from 'optimus-ext/property-list';
import { OxSideSheet } from 'optimus-ext/side-sheet';
import { fromEvent, map, of } from 'rxjs';

type Status = 'new' | 'packed' | 'sent' | 'returned';

interface OrderLine {
  readonly product: string;
  readonly quantity: number;
  readonly price: number;
}

interface Order {
  readonly id: string;
  readonly customer: string;
  readonly email: string;
  readonly city: string;
  readonly placed: string;
  readonly status: Status;
  readonly lines: readonly OrderLine[];
  readonly history: readonly { readonly at: string; readonly what: string }[];
}

const STATUS: Readonly<Record<Status, { readonly label: string; readonly severity: 'info' | 'warn' | 'success' | 'danger' }>> = {
  new: { label: 'New', severity: 'info' },
  packed: { label: 'Packed', severity: 'warn' },
  sent: { label: 'Sent', severity: 'success' },
  returned: { label: 'Returned', severity: 'danger' },
};

const LAMP: OrderLine = { product: 'Desk lamp', quantity: 1, price: 59 };
const NOTEBOOK: OrderLine = { product: 'Notebook, ruled', quantity: 3, price: 7.5 };
const CHAIR: OrderLine = { product: 'Office chair', quantity: 1, price: 249 };
const MUG: OrderLine = { product: 'Mug', quantity: 2, price: 12 };

const order = (id: string, customer: string, city: string, placed: string, status: Status, lines: readonly OrderLine[], history: Order['history'] = []): Order => ({
  id,
  customer,
  email: `${customer.split(' ')[0].toLowerCase()}@example.com`,
  city,
  placed,
  status,
  lines,
  history: [...history, { at: placed, what: 'Order placed' }],
});

const ORDERS: readonly Order[] = [
  order('1048', 'Ines Carvalho', 'Lisbon', '14 Oct, 09:12', 'new', [LAMP, NOTEBOOK]),
  order('1047', 'Tom Visser', 'Utrecht', '14 Oct, 08:40', 'new', [MUG]),
  order('1046', 'Mei Tanaka', 'Osaka', '13 Oct, 17:25', 'packed', [CHAIR, LAMP], [{ at: '14 Oct, 08:05', what: 'Packed' }]),
  order('1045', 'Ada Okafor', 'Leeds', '13 Oct, 11:02', 'sent', [NOTEBOOK, MUG], [{ at: '14 Oct, 07:30', what: 'Handed to the carrier' }, { at: '13 Oct, 15:48', what: 'Packed' }]),
  order('1044', 'Jonas Berg', 'Oslo', '12 Oct, 20:16', 'sent', [CHAIR], [{ at: '13 Oct, 16:10', what: 'Handed to the carrier' }, { at: '13 Oct, 10:20', what: 'Packed' }]),
  order('1043', 'Lucía Romero', 'Seville', '12 Oct, 13:55', 'returned', [LAMP], [{ at: '14 Oct, 10:00', what: 'Came back, box opened' }, { at: '13 Oct, 09:10', what: 'Handed to the carrier' }]),
  order('1042', 'Sam Whitfield', 'Bristol', '11 Oct, 16:31', 'sent', [NOTEBOOK], [{ at: '12 Oct, 09:45', what: 'Handed to the carrier' }]),
];

const EURO = new Intl.NumberFormat('en', { style: 'currency', currency: 'EUR' });
const PHONE = '(max-width: 40rem)';

export function totalOf(lines: readonly OrderLine[]): number {
  return lines.reduce((sum, line) => sum + line.quantity * line.price, 0);
}

/**
 * A table with the details of the picked row beside it. The panel is an `ox-side-sheet`: beside the
 * table on a wide screen, over its edge on a medium one and a bottom sheet on a phone. Escape closes
 * it and gives the focus back to the row. Replace `orders` with your own.
 */
@Component({
  selector: 'ox-orders-page',
  imports: [Button, OxInspectorSection, OxPagerStepper, OxPropertyList, OxSideSheet, TableModule, Tag],
  styles: `
    :host { position: relative; display: flex; height: 100%; overflow: hidden; }
    main { display: flex; flex: 1; flex-direction: column; gap: 1rem; min-width: 0; padding: 1.5rem; overflow: auto; }
    h2 { margin: 0; font-size: 1.25rem; font-weight: 600; }
    .number { text-align: end; font-variant-numeric: tabular-nums; }
    .top, .actions, .lines li, .history li { display: flex; align-items: center; gap: 0.5rem; }
    .top, .lines li { justify-content: space-between; }
    .sections { margin: 0.25rem -1rem 0; --p-oxinspectorsection-heading-padding-x: 1rem; --p-oxinspectorsection-body-padding: 0 1rem 0.75rem; }
    ul { display: flex; flex-direction: column; gap: 0.5rem; margin: 0; padding: 0; list-style: none; }
    .lines .total { padding-top: 0.5rem; border-top: 1px solid var(--p-content-border-color); font-weight: 600; }
    .history time { flex: none; width: 7rem; color: var(--p-text-muted-color); font-size: 0.875rem; font-variant-numeric: tabular-nums; }
    @media (max-width: 64rem) {
      ox-side-sheet:not(.ox-side-sheet-phone) { position: absolute; inset: 0 0 0 auto; z-index: 1; box-shadow: var(--p-overlay-modal-shadow); }
    }
    @media (max-width: 40rem) {
      main { padding: 1rem; }
      .placed { display: none; }
    }
  `,
  template: `
    <main (keydown.escape)="close()">
      <h2>Orders</h2>
      <p-table [value]="orders" dataKey="id" selectionMode="single" [selection]="selected()" (selectionChange)="selected.set($event ?? null)">
        <ng-template #header>
          <tr>
            <th scope="col">Order</th>
            <th scope="col">Customer</th>
            <th scope="col" class="placed">Placed</th>
            <th scope="col">Status</th>
            <th scope="col" class="number">Total</th>
          </tr>
        </ng-template>
        <ng-template #body let-order let-index="rowIndex">
          <tr [pSelectableRow]="order" [pSelectableRowIndex]="index" [attr.data-order]="order.id">
            <td>{{ order.id }}</td>
            <td>{{ order.customer }}</td>
            <td class="placed">{{ order.placed }}</td>
            <td><p-tag [value]="status(order).label" [severity]="status(order).severity" /></td>
            <td class="number">{{ euro(total(order.lines)) }}</td>
          </tr>
        </ng-template>
      </p-table>
    </main>

    @if (selected(); as order) {
      <ox-side-sheet side="end" [title]="'Order ' + order.id" [phone]="phone()" [(folded)]="folded" closable (onClose)="close()">
        <div class="top">
          <p-tag [value]="status(order).label" [severity]="status(order).severity" />
          <ox-pager-stepper [index]="index()" [total]="orders.length" label="Order" (onChange)="selected.set(orders[$event])" />
        </div>
        <div class="actions">
          <p-button size="small" icon="pi pi-print" label="Print label" />
          <p-button size="small" severity="secondary" icon="pi pi-envelope" label="Write to customer" />
        </div>
        <div class="sections">
          <ox-inspector-section heading="Customer"><ox-property-list [sections]="customer()" labelWidth="5rem" /></ox-inspector-section>
          <ox-inspector-section heading="Products" [count]="order.lines.length">
            <ul class="lines">
              @for (line of order.lines; track line.product) {
                <li><span>{{ line.quantity }} × {{ line.product }}</span><span class="number">{{ euro(line.quantity * line.price) }}</span></li>
              }
              <li class="total"><span>Total</span><span class="number">{{ euro(total(order.lines)) }}</span></li>
            </ul>
          </ox-inspector-section>
          <ox-inspector-section heading="History" [count]="order.history.length">
            <ul class="history">
              @for (step of order.history; track step.at) {
                <li><time>{{ step.at }}</time><span>{{ step.what }}</span></li>
              }
            </ul>
          </ox-inspector-section>
        </div>
      </ox-side-sheet>
    }
  `,
})
export class OrdersPage {
  readonly orders = [...ORDERS];
  readonly status = (order: Order) => STATUS[order.status];
  readonly total = totalOf;
  readonly euro = (amount: number): string => EURO.format(amount);
  readonly selected = signal<Order | null>(this.orders[2]);
  readonly folded = signal(false);
  readonly index = computed(() => this.orders.findIndex((order) => order.id === this.selected()?.id));
  readonly customer = computed<readonly PropertySection[]>(() => {
    const order = this.selected();
    if (!order) return [];
    return [{ items: [{ label: 'Name', value: order.customer }, { label: 'Email', value: order.email, href: `mailto:${order.email}` }, { label: 'City', value: order.city }] }];
  });
  readonly phone = phoneSignal();
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** Closes the details and puts the focus back on their row. */
  close(): void {
    const id = this.selected()?.id;
    if (!id) return;
    this.selected.set(null);
    this.folded.set(false);
    this.host.querySelector<HTMLElement>(`[data-order="${id}"]`)?.focus();
  }
}

/** Whether the screen is a phone's, following a turn or a resize. */
function phoneSignal() {
  const query = typeof matchMedia === 'function' ? matchMedia(PHONE) : null;
  return toSignal(query ? fromEvent(query, 'change').pipe(map(() => query.matches)) : of(false), { initialValue: query?.matches ?? false });
}
