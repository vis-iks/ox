import { Component } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Card } from '@openng/optimus-ui/card';

@Component({
  selector: 'sc-scene-p-card',
  imports: [Button, Card],
  template: `
    <p-card header="Day on Vlieland" subheader="Every Saturday in May">
      <p>Ferry, bicycle and lunch at the lighthouse.</p>
      <ng-template #footer><p-button label="Book" /></ng-template>
    </p-card>
  `,
  styles: `
    p { margin: 0; }
  `,
})
export class CardScene {}
