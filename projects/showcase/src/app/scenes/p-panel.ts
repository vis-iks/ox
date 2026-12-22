import { Component } from '@angular/core';
import { Panel } from '@openng/optimus-ui/panel';

@Component({
  selector: 'sc-scene-p-panel',
  imports: [Panel],
  template: `
    <p-panel header="Sailing conditions" [toggleable]="true">
      <p>South-west 5, waves up to a metre. All sailings run.</p>
    </p-panel>
  `,
  styles: `
    p { margin: 0; }
  `,
})
export class PanelScene {}
