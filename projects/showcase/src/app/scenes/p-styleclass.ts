import { Component } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { StyleClass } from '@openng/optimus-ui/styleclass';

@Component({
  selector: 'sc-scene-p-styleclass',
  imports: [Button, StyleClass],
  template: `
    <p-button label="Details" severity="secondary" pStyleClass="@next" toggleClass="hidden" />
    <p>Quay 2, gate B.</p>
  `,
  styles: `
    p { margin: 1rem 0 0; }
    .hidden { display: none; }
  `,
})
export class StyleclassScene {}
