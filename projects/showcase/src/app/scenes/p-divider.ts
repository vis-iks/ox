import { Component } from '@angular/core';
import { Divider } from '@openng/optimus-ui/divider';

@Component({
  selector: 'sc-scene-p-divider',
  imports: [Divider],
  template: `
    <span>Outbound</span>
    <p-divider align="center">or</p-divider>
    <span>Return</span>
    <div>Eider<p-divider layout="vertical" />Grutto<p-divider layout="vertical" />Wulp</div>
  `,
  styles: `
    :host { display: block; text-align: center; }
    div { display: flex; justify-content: center; margin-top: 1rem; }
  `,
})
export class DividerScene {}
