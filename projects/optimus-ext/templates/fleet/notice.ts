import { Component, Injectable, inject } from '@angular/core';
import { type ToastMessageOptions, MessageService } from '@openng/optimus-ui/api';
import { Button } from '@openng/optimus-ui/button';
import { Toast } from '@openng/optimus-ui/toast';

/** Says in a few words what was done, with a way back. Only the last one shows. */
@Injectable()
export class Notices {
  private readonly messages = inject(MessageService);

  say(text: string, undo?: () => void): void {
    this.messages.clear('fleet');
    this.messages.add({ key: 'fleet', summary: text, severity: 'secondary', closable: true, life: undo ? 8000 : 4000, data: undo });
  }

  undo(message: ToastMessageOptions): void {
    (message.data as (() => void) | undefined)?.();
    this.messages.clear('fleet');
  }
}

/** Where the notices show. */
@Component({
  selector: 'ox-fleet-notices',
  imports: [Button, Toast],
  template: `
    <p-toast key="fleet" position="bottom-center">
      <ng-template #message let-message>
        <span class="text">{{ message.summary }}</span>
        @if (message.data) {
          <p-button size="small" [text]="true" label="Undo" (onClick)="notices.undo(message)" />
        }
      </ng-template>
    </p-toast>
  `,
  styles: `
    p-toast { --p-toast-width: min(24rem, calc(100vw - 2rem)); --p-toast-content-padding: 0.5rem 0.75rem 0.5rem 1rem; }
    p-toast ::ng-deep .p-toast-message-content { align-items: center; }
    p-toast ::ng-deep .p-toast-close-button { margin: 0; inset: auto; }
    /* Above the playback bar. */
    @media (min-width: 48rem) { :host(.raised) ::ng-deep .p-toast { bottom: 11.5rem !important; } }
    .text { flex: 1; align-self: center; min-width: 0; padding: 0.375rem 0; overflow-wrap: anywhere; }
  `,
})
export class NoticeArea {
  protected readonly notices = inject(Notices);
}
