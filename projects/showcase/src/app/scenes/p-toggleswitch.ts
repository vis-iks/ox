import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';

@Component({
  selector: 'sc-scene-p-toggleswitch',
  imports: [FormsModule, ToggleSwitch],
  template: `
    <label>Delay messages <p-toggleswitch [(ngModel)]="delays" /></label>
    <label>Newsletter <p-toggleswitch [(ngModel)]="news" /></label>
  `,
  styles: `
    :host { display: grid; gap: 1rem; }
    label { display: flex; align-items: center; justify-content: space-between; }
  `,
})
export class ToggleswitchScene {
  readonly delays = signal(true);
  readonly news = signal(false);
}
