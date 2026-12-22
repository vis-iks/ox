import { Component, signal } from '@angular/core';
import { BlockUI } from '@openng/optimus-ui/blockui';
import { Button } from '@openng/optimus-ui/button';
import { Panel } from '@openng/optimus-ui/panel';

@Component({
  selector: 'sc-scene-p-blockui',
  imports: [BlockUI, Button, Panel],
  template: `
    <p-button [label]="blocked() ? 'Unblock' : 'Block'" severity="secondary" (onClick)="blocked.set(!blocked())" />
    <p-blockui [target]="panel" [blocked]="blocked()" />
    <p-panel #panel header="Payment"><p>Waiting for the bank.</p></p-panel>
  `,
  styles: `
    :host { display: grid; justify-items: start; gap: 1rem; }
    p-panel { width: 100%; }
    p { margin: 0; }
  `,
})
export class BlockuiScene {
  readonly blocked = signal(true);
}
