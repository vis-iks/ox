import { Component, computed, signal } from '@angular/core';
import { Avatar } from '@openng/optimus-ui/avatar';
import { Button } from '@openng/optimus-ui/button';
import { OxLiveStatus } from 'optimus-ext/live-status';
import { OxNameColor } from 'optimus-ext/name-color';

const STAGES = [
  { heading: 'Your order is being packed', detail: 'It leaves around 14:10' },
  { heading: 'Bo is on the way', detail: 'Two stops before you' },
  { heading: 'Arrives in 4 minutes', detail: 'Around 14:32, Canal Street 8' },
  { heading: 'Delivered', detail: 'At 14:31, at the front door' },
];

/**
 * Basic
 * A sentence, a bar in as many parts as there are stages, and who is coming. Press "Next" to see it move on.
 */
@Component({
  selector: 'ox-demo-live-status-basic',
  imports: [Avatar, Button, OxLiveStatus, OxNameColor],
  template: `
    <ox-live-status style="max-width: 24rem" parts="4" [heading]="now().heading" [detail]="now().detail" [progress]="(stage() + 1) / 4">
      <p-avatar label="B" shape="circle" size="large" oxNameColor="Bo Janssen" />
      <span style="flex: 1"><strong>Bo Janssen</strong><br /><small>Green van, OX-42-NL</small></span>
      <p-button icon="pi pi-phone" severity="secondary" [rounded]="true" ariaLabel="Call Bo" />
      <p-button label="Next" severity="secondary" [text]="true" (onClick)="stage.set((stage() + 1) % 4)" />
    </ox-live-status>
  `,
})
export class LiveStatusBasicDemo {
  readonly stage = signal(2);
  readonly now = computed(() => STAGES[this.stage()]);
}
