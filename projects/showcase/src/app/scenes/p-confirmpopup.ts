import { Component, inject } from '@angular/core';
import { ConfirmationService } from '@openng/optimus-ui/api';
import { Button } from '@openng/optimus-ui/button';
import { ConfirmPopup } from '@openng/optimus-ui/confirmpopup';

@Component({
  selector: 'sc-scene-p-confirmpopup',
  imports: [Button, ConfirmPopup],
  providers: [ConfirmationService],
  template: `
    <p-button label="Delete" icon="pi pi-trash" severity="danger" [outlined]="true" (onClick)="ask($event)" />
    <p-confirmpopup />
  `,
})
export class ConfirmpopupScene {
  private readonly confirmation = inject(ConfirmationService);

  ask(event: Event): void {
    this.confirmation.confirm({ target: event.currentTarget as HTMLElement, message: 'Delete this booking?', acceptLabel: 'Delete', rejectLabel: 'Keep' });
  }
}
