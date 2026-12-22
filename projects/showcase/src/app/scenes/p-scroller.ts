import { Component } from '@angular/core';
import { Scroller } from '@openng/optimus-ui/scroller';

@Component({
  selector: 'sc-scene-p-scroller',
  imports: [Scroller],
  template: `
    <p-virtualscroller [items]="bookings" [itemSize]="40" scrollHeight="13rem">
      <ng-template #item let-booking><div class="row">{{ booking }}</div></ng-template>
    </p-virtualscroller>
  `,
  styles: `
    :host { display: block; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); }
    .row { display: flex; align-items: center; box-sizing: border-box; height: 40px; padding: 0 1rem; border-bottom: 1px solid var(--p-content-border-color); }
  `,
})
export class ScrollerScene {
  readonly bookings = Array.from({ length: 10_000 }, (_, i) => `Booking ${i + 1}`);
}
