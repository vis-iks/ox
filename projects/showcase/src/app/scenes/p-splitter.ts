import { Component } from '@angular/core';
import { Splitter } from '@openng/optimus-ui/splitter';

@Component({
  selector: 'sc-scene-p-splitter',
  imports: [Splitter],
  template: `
    <p-splitter [panelSizes]="[35, 65]" [style]="{ height: '10rem' }">
      <ng-template #panel><div>Harbours</div></ng-template>
      <ng-template #panel><div>Map</div></ng-template>
    </p-splitter>
  `,
  styles: `
    div { display: grid; flex: 1; place-items: center; height: 100%; }
  `,
})
export class SplitterScene {}
