import { Component, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { StepperModule } from '@openng/optimus-ui/stepper';

@Component({
  selector: 'sc-scene-p-stepper',
  imports: [Button, StepperModule],
  template: `
    <p-stepper [(value)]="step">
      <p-step-list><p-step [value]="1">Trip</p-step><p-step [value]="2">Tickets</p-step><p-step [value]="3">Payment</p-step></p-step-list>
      <p-step-panels>
        @for (text of texts; track text; let i = $index) {
          <p-step-panel [value]="i + 1">
            <ng-template #content><p>{{ text }}</p><p-button label="Next" [disabled]="i === 2" (onClick)="step.set(i + 2)" /></ng-template>
          </p-step-panel>
        }
      </p-step-panels>
    </p-stepper>
  `,
  styles: `
    p { margin: 0 0 1rem; }
  `,
})
export class StepperScene {
  readonly step = signal<number | undefined>(2);
  readonly texts = ['Harlingen to Vlieland, 16 October.', '2 adults and 1 bicycle.', 'Pay by card or bank transfer.'];
}
