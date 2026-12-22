import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ColorPicker } from '@openng/optimus-ui/colorpicker';

@Component({
  selector: 'sc-scene-p-colorpicker',
  imports: [ColorPicker, FormsModule],
  template: `
    <p-colorpicker [(ngModel)]="color" [inline]="true" />
  `,
})
export class ColorpickerScene {
  readonly color = signal('#10b981');
}
