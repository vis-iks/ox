import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Slider } from '@openng/optimus-ui/slider';

@Component({
  selector: 'sc-scene-p-slider',
  imports: [FormsModule, Slider],
  template: `
    <p-slider [(ngModel)]="speed" ariaLabel="Speed" />
    <p-slider [(ngModel)]="hours" [range]="true" ariaLabel="Hours" />
  `,
  styles: `
    :host { display: grid; gap: 2rem; padding: 0.5rem; }
  `,
})
export class SliderScene {
  readonly speed = signal(40);
  readonly hours = signal([25, 70]);
}
