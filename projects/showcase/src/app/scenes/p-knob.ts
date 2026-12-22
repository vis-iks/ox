import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Knob } from '@openng/optimus-ui/knob';

@Component({
  selector: 'sc-scene-p-knob',
  imports: [FormsModule, Knob],
  template: `
    <p-knob [(ngModel)]="load" valueTemplate="{value}%" [size]="120" />
  `,
})
export class KnobScene {
  readonly load = signal(72);
}
