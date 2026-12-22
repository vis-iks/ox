import { Component } from '@angular/core';
import { OrderList } from '@openng/optimus-ui/orderlist';

@Component({
  selector: 'sc-scene-p-orderlist',
  imports: [OrderList],
  template: `
    <p-orderlist [value]="stops" [dragdrop]="true">
      <ng-template #item let-stop>{{ stop }}</ng-template>
    </p-orderlist>
  `,
})
export class OrderlistScene {
  readonly stops = ['Harlingen', 'Vlieland', 'Terschelling', 'Ameland'];
}
