import { Component, computed, inject, linkedSignal, model } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import type { RideStop } from './data';
import { LOOK } from './look';
import { euro } from './money';
import { Rides } from './rides';
import { StopsEditor } from './stops-editor';

/** Another destination or a stop more, with what that does to the price before you agree. */
@Component({
  selector: 'ox-ride-change',
  imports: [Button, Dialog, StopsEditor],
  template: `
    <p-dialog closeAriaLabel="Close" header="Change your ride" modal [draggable]="false" [style]="{ width: 'min(26rem, calc(100vw - 2rem))' }" [visible]="open()" (visibleChange)="open.set($event)">
      <div class="body">
        <ox-ride-stops [fixedStart]="rides.phase() !== 'finding'" [(stops)]="stops" />
        @if (next(); as next) {
          <div class="line between price"><span class="muted">Was {{ euro(rides.live()!.price.total) }}</span><strong class="number">{{ euro(next.price.total) }}</strong></div>
        } @else { <span class="muted">Fill in every stop to see the new price.</span> }
      </div>
      <ng-template #footer>
        <p-button severity="secondary" [text]="true" label="Leave it" (onClick)="open.set(false)" />
        <p-button label="Change the ride" [disabled]="!next() || same()" (onClick)="open.set(false); rides.change(stops())" />
      </ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `
    .body { display: grid; gap: 1rem; min-height: 14rem; align-content: start; }
    .price { padding-top: 0.75rem; border-top: 1px solid var(--p-content-border-color); }
    .price strong { font-size: 1.25rem; font-weight: 600; }
  `],
})
export class ChangeDialog {
  protected readonly rides = inject(Rides);
  protected readonly euro = euro;
  readonly open = model(false);
  protected readonly stops = linkedSignal<boolean, readonly RideStop[]>({ source: this.open, computation: () => this.rides.live()?.stops ?? [] });
  protected readonly next = computed(() => this.rides.proposal(this.stops()));
  protected readonly same = computed(() => this.stops().map((stop) => stop.name).join('|') === this.rides.live()?.stops.map((stop) => stop.name).join('|'));
}
