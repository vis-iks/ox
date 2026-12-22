import { Component } from '@angular/core';
import { Message } from '@openng/optimus-ui/message';

@Component({
  selector: 'sc-scene-p-message',
  imports: [Message],
  template: `
    <p-message severity="success">Your booking is saved.</p-message>
    <p-message severity="info">Boarding starts at 08:45.</p-message>
    <p-message severity="warn">Strong wind this afternoon.</p-message>
    <p-message severity="error">The payment did not go through.</p-message>
  `,
  styles: `
    :host { display: grid; gap: 0.75rem; }
  `,
})
export class MessageScene {}
