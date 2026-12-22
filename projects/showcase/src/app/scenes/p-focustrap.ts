import { Component } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { FocusTrap } from '@openng/optimus-ui/focustrap';
import { InputText } from '@openng/optimus-ui/inputtext';

@Component({
  selector: 'sc-scene-p-focustrap',
  imports: [Button, FocusTrap, InputText],
  template: `
    <div pFocusTrap>
      <input pInputText aria-label="Name" placeholder="Tab stays in here" />
      <p-button label="Save" />
    </div>
  `,
  styles: `
    div { display: grid; gap: 0.75rem; }
  `,
})
export class FocustrapScene {}
