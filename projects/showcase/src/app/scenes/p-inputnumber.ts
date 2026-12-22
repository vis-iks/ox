import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputNumber } from '@openng/optimus-ui/inputnumber';

@Component({
  selector: 'sc-scene-p-inputnumber',
  imports: [FormsModule, InputNumber],
  template: `
    <p-inputnumber [(ngModel)]="price" mode="currency" currency="EUR" locale="en-IE" ariaLabel="Price" fluid />
    <p-inputnumber [(ngModel)]="cars" [showButtons]="true" buttonLayout="horizontal" [min]="0" [max]="60" ariaLabel="Cars" fluid>
      <ng-template #incrementbuttonicon><span class="pi pi-plus"></span></ng-template>
      <ng-template #decrementbuttonicon><span class="pi pi-minus"></span></ng-template>
    </p-inputnumber>
  `,
  styles: `
    :host { display: grid; gap: 0.75rem; }
  `,
})
export class InputnumberScene {
  readonly price = signal(27.5);
  readonly cars = signal(12);
}
