import { Component, inject } from '@angular/core';
import { Desk } from './desk';
import { HistoryDialog } from './history-dialog';
import { LeaveDialog } from './leave-dialog';
import { MarkDialog } from './mark-dialog';
import { NumbersDialog } from './numbers-dialog';
import { PlaceDialog } from './place-dialog';
import { SaveDialog } from './save-dialog';
import { SettingsDialog } from './settings-dialog';
import { ShareDialog } from './share-dialog';

/** The dialogs that belong to an open dashboard. Those that change something are only there for who may. */
@Component({
  selector: 'ox-monitoring-board-dialogs',
  imports: [HistoryDialog, LeaveDialog, MarkDialog, NumbersDialog, PlaceDialog, SaveDialog, SettingsDialog, ShareDialog],
  template: `
    <ox-monitoring-share /><ox-monitoring-numbers /><ox-monitoring-history />
    @if (desk.edits()) { <ox-monitoring-save /><ox-monitoring-leave /><ox-monitoring-settings /><ox-monitoring-place /><ox-monitoring-mark /> }
  `,
  styles: `:host { display: contents; }`,
})
export class BoardDialogs {
  protected readonly desk = inject(Desk);
}
