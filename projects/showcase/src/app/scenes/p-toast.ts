import { Component, inject } from '@angular/core';
import { MessageService } from '@openng/optimus-ui/api';
import { Button } from '@openng/optimus-ui/button';
import { Toast } from '@openng/optimus-ui/toast';

@Component({
  selector: 'sc-scene-p-toast',
  imports: [Button, Toast],
  providers: [MessageService],
  template: `
    <p-toast />
    <p-button label="Success" severity="success" (onClick)="show('success', 'Saved')" />
    <p-button label="Warning" severity="warn" (onClick)="show('warn', 'Sailing delayed')" />
  `,
  styles: `
    :host { display: flex; gap: 0.75rem; }
  `,
})
export class ToastScene {
  private readonly messages = inject(MessageService);

  show(severity: string, summary: string): void {
    this.messages.add({ severity, summary, detail: '09:15 to Vlieland' });
  }
}
