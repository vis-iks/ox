import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { OX_DENSE_TOGGLEBUTTON } from 'optimus-ext/dense-togglebutton';

/**
 * Basic
 * `oxDense` is a size below `small` for a toggle that is a chip; a mark or a count goes in the `content` template.
 */
@Component({
  selector: 'ox-demo-dense-togglebutton-basic',
  imports: [OX_DENSE_TOGGLEBUTTON, FormsModule],
  template: `
    <p-togglebutton oxDense [ngModel]="on()" (onChange)="on.set($event.checked)" ariaLabel="Vehicles">
      <ng-template #content>Vehicles <strong>12</strong></ng-template>
    </p-togglebutton>
  `,
})
export class DenseTogglebuttonBasicDemo {
  readonly on = signal(true);
}

/**
 * Row of chips
 * Several dense toggles side by side, for the layers of a map or the filters of a toolbar.
 */
@Component({
  selector: 'ox-demo-dense-togglebutton-row',
  imports: [OX_DENSE_TOGGLEBUTTON, FormsModule],
  template: `
    <div style="display: flex; gap: 0.25rem">
      @for (layer of layers; track layer.id) {
        <p-togglebutton oxDense [ngModel]="active().includes(layer.id)" (onChange)="toggle(layer.id)" [ariaLabel]="layer.label">
          <ng-template #content>{{ layer.label }}</ng-template>
        </p-togglebutton>
      }
    </div>
  `,
})
export class DenseTogglebuttonRowDemo {
  readonly layers = [
    { id: 'vehicles', label: 'Vehicles' },
    { id: 'stops', label: 'Stops' },
    { id: 'traffic', label: 'Traffic' },
  ];
  readonly active = signal<readonly string[]>(['vehicles', 'stops']);

  toggle(id: string): void {
    this.active.update((list) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]));
  }
}
