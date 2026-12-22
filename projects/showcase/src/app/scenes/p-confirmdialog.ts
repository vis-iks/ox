import { Component, inject } from '@angular/core';
import { ConfirmationService } from '@openng/optimus-ui/api';
import { Button } from '@openng/optimus-ui/button';
import { ConfirmDialog } from '@openng/optimus-ui/confirmdialog';

@Component({
  selector: 'sc-scene-p-confirmdialog',
  imports: [Button, ConfirmDialog],
  providers: [ConfirmationService],
  template: `
    <p-button label="Cancel sailing" severity="danger" (onClick)="ask()" />
    <p-confirmdialog />
  `,
})
export class ConfirmdialogScene {
  private readonly confirmation = inject(ConfirmationService);

  ask(): void {
    this.confirmation.confirm({ header: 'Cancel sailing', message: 'Cancel the 09:15 to Vlieland? 280 passengers get a message.', icon: 'pi pi-exclamation-triangle', acceptLabel: 'Cancel sailing', rejectLabel: 'Keep it' });
  }
}
