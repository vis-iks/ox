import { Component } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { DataView } from '@openng/optimus-ui/dataview';

@Component({
  selector: 'sc-scene-p-dataview',
  imports: [Button, DataView],
  template: `
    <p-dataview [value]="tickets">
      <ng-template #list let-items>
        @for (ticket of items; track ticket.name) {
          <div class="row">
            <div><strong>{{ ticket.name }}</strong><small>{{ ticket.valid }}</small></div>
            <span>{{ ticket.price }}</span>
            <p-button icon="pi pi-shopping-cart" [rounded]="true" [outlined]="true" [ariaLabel]="'Add ' + ticket.name" />
          </div>
        }
      </ng-template>
    </p-dataview>
  `,
  styles: `
    .row { display: flex; align-items: center; gap: 1rem; padding: 0.75rem 0; border-bottom: 1px solid var(--p-content-border-color); }
    .row > div { flex: 1; }
    small { display: block; color: var(--p-text-muted-color); }
  `,
})
export class DataviewScene {
  readonly tickets = [{ name: 'Day return', valid: 'Valid today', price: '€ 27.50' }, { name: 'Return', valid: 'Valid for a year', price: '€ 31.00' }, { name: 'Bicycle', valid: 'With any ticket', price: '€ 14.20' }];
}
