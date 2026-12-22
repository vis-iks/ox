import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToggleButton } from '@openng/optimus-ui/togglebutton';

@Component({
  selector: 'sc-scene-p-togglebutton',
  imports: [FormsModule, ToggleButton],
  template: `
    <p-togglebutton [(ngModel)]="muted" onLabel="Muted" offLabel="Sound on" onIcon="pi pi-volume-off" offIcon="pi pi-volume-up" />
    <p-togglebutton [(ngModel)]="pinned" onLabel="Pinned" offLabel="Pin" />
  `,
  styles: `
    :host { display: flex; gap: 0.75rem; }
  `,
})
export class TogglebuttonScene {
  readonly muted = signal(false);
  readonly pinned = signal(true);
}
