import { Component, inject } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { DialogService } from '@openng/optimus-ui/dynamicdialog';

/** What the dialog shows: any component of yours. */
@Component({ selector: 'sc-timetable', template: 'Vlieland: 09:15, 11:30 and 17:05.' })
class Timetable {}

@Component({
  selector: 'sc-scene-p-dynamicdialog',
  imports: [Button],
  providers: [DialogService],
  template: `
    <p-button label="Open a component" (onClick)="open()" />
  `,
})
export class DynamicdialogScene {
  private readonly dialogs = inject(DialogService);

  open(): void {
    this.dialogs.open(Timetable, { header: 'Timetable', width: '20rem', modal: true, closable: true });
  }
}
