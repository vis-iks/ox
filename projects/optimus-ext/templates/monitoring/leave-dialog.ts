import { Component, inject } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { ChangeList } from './change-list';
import { Current } from './current';
import { Desk } from './desk';
import { DIALOG } from './dialog';
import { LOOK } from './look';

/** Asks what to do with changes that are not saved, before you go somewhere else. */
@Component({
  selector: 'ox-monitoring-leave',
  imports: [Button, ChangeList, DIALOG],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="(current.saved()?.title ?? '') + ' is not saved'" [modal]="true" [draggable]="false" [resizable]="false" [style]="{ width: 'min(28rem, calc(100vw - 2rem))' }" [visible]="!!desk.leaving()" (visibleChange)="$event || desk.leaving.set(null)">
      @if (desk.leaving()) { <ox-monitoring-changes class="box" [changes]="current.changes()" /> }
      <ng-template #footer>
        <p-button severity="secondary" [text]="true" label="Stay here" (onClick)="desk.leaving.set(null)" />
        <p-button severity="danger" [text]="true" label="Throw away" (onClick)="leave(false)" />
        <p-button label="Save and go" (onClick)="leave(true)" />
      </ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `ox-monitoring-changes { max-height: 16rem; overflow: auto; }`],
})
export class LeaveDialog {
  protected readonly current = inject(Current);
  protected readonly desk = inject(Desk);

  protected leave(save: boolean): void {
    const to = this.desk.leaving()!;
    if (save) this.current.save('');
    else this.current.board.set(this.current.saved());
    this.desk.leaving.set(null);
    this.desk.place.set(to);
  }
}
