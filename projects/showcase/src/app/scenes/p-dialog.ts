import { Component, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';

@Component({
  selector: 'sc-scene-p-dialog',
  imports: [Button, Dialog],
  template: `
    <p-button label="Open dialog" (onClick)="open.set(true)" />
    <p-dialog header="Change booking" [modal]="true" [(visible)]="open" [style]="{ width: '22rem' }">
      <p>Move this booking to the 11:30 sailing?</p>
      <ng-template #footer><p-button label="Cancel" severity="secondary" [text]="true" (onClick)="open.set(false)" /><p-button label="Move" (onClick)="open.set(false)" /></ng-template>
    </p-dialog>
  `,
})
export class DialogScene {
  readonly open = signal(false);
}
