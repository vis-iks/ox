import { Component, inject } from '@angular/core';
import { Optimus } from '@openng/optimus-ui/config';
import { Ripple } from '@openng/optimus-ui/ripple';

@Component({
  selector: 'sc-scene-p-ripple',
  imports: [Ripple],
  template: `
    <div pRipple>Click me</div>
  `,
  styles: `
    div { display: grid; place-items: center; height: 5rem; border-radius: var(--p-content-border-radius); background: var(--p-highlight-background); color: var(--p-highlight-color); cursor: pointer; user-select: none; }
  `,
})
export class RippleScene {
  constructor() {
    inject(Optimus).ripple.set(true);
  }
}
