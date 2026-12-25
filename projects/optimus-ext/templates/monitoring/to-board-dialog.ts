import { Component, computed, inject, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { Boards } from './boards';
import { unitOf } from './builder';
import { Current } from './current';
import { Desk } from './desk';
import { DIALOG } from './dialog';
import { Explorer } from './explorer';
import { LOOK } from './look';
import { query } from './make';

/** Puts what you found on a dashboard, as a panel. */
@Component({
  selector: 'ox-monitoring-to-board',
  imports: [Button, DIALOG, FormsModule, InputText, Select],
  template: `
    <p-dialog closeAriaLabel="Close" header="Add to a dashboard" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(28rem, calc(100vw - 2rem))' }" [visible]="!!explorer.keeping()" (visibleChange)="$event || explorer.keeping.set(null)">
      @if (explorer.keeping()) {
        <form class="stack" (ngSubmit)="add()">
          <div class="field"><label for="monitoring-to-title">Title of the panel</label><input pInputText id="monitoring-to-title" name="title" autocomplete="off" [(ngModel)]="title" /></div>
          <div class="field"><label for="monitoring-to-board">Dashboard</label><p-select inputId="monitoring-to-board" name="board" fluid appendTo="body" [filter]="true" optionLabel="title" optionValue="id" [options]="$any(boards.all())" [(ngModel)]="board" /></div>
          <button type="submit" hidden></button>
        </form>
      }
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="explorer.keeping.set(null)" /><p-button label="Add" [disabled]="!title().trim()" (onClick)="add()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK],
})
export class ToBoardDialog {
  protected readonly boards = inject(Boards);
  protected readonly explorer = inject(Explorer);
  private readonly current = inject(Current);
  private readonly desk = inject(Desk);
  private readonly kind = computed(() => (this.explorer.keeping()?.kind === 'logs' ? 'logs' : 'lines'));
  protected readonly title = linkedSignal(() => (this.explorer.keeping() ? (this.kind() === 'logs' ? 'Log' : '') : ''));
  protected readonly board = linkedSignal(() => { this.explorer.keeping(); return this.boards.recent()[0] ?? this.boards.all()[0]?.id; });

  protected add(): void {
    const own = this.explorer.keeping();
    if (!own || !this.title().trim() || !this.board()) return;
    this.explorer.keeping.set(null);
    this.desk.open(this.board());
    this.current.editing.set(true);
    const id = this.current.addPanel(this.kind());
    const panel = this.current.panel(id)!;
    const queries = own.kind === 'logs' ? [query(own.log)] : own.queries;
    this.current.setPanel({ ...panel, title: this.title().trim(), queries, options: { ...panel.options, unit: unitOf(queries[0].text) } });
    this.desk.say('It is on the dashboard. Save the dashboard to keep it.');
  }
}
