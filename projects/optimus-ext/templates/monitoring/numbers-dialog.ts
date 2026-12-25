import { Component, computed, inject } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Clock } from './clock';
import { Current } from './current';
import { DIALOG } from './dialog';
import { download, fileName } from './file';
import { spread } from './grid';
import type { Answer } from './model';
import { MomentsTable } from './moments-table';
import { Numbers } from './numbers';
import { PanelActions } from './panel-actions';
import { csvOf } from './table-data';

/** The numbers behind a panel in a table, newest first, and as a file. */
@Component({
  selector: 'ox-monitoring-numbers',
  imports: [Button, DIALOG, MomentsTable],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="title()" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(56rem, calc(100vw - 2rem))' }" [visible]="!!shown()" (visibleChange)="$event || current.behind.set(null)">
      @if (shown(); as own) {
        <ox-monitoring-moments [answer]="answer()" [options]="own.panel.options" [zone]="clock.zone()" />
      }
      <ng-template #footer><p-button severity="secondary" [outlined]="true" icon="pi pi-download" label="Download for a spreadsheet" (onClick)="save()" /><p-button label="Close" (onClick)="current.behind.set(null)" /></ng-template>
    </p-dialog>
  `,
  styles: `p-dialog { display: contents; }`,
})
export class NumbersDialog {
  protected readonly current = inject(Current);
  private readonly actions = inject(PanelActions);
  protected readonly clock = inject(Clock);
  private readonly numbers = inject(Numbers);
  protected readonly shown = computed(() => (this.current.behind() ? this.current.board()?.sections.flatMap(({ panels }) => spread(panels, this.current.values())).find(({ key }) => key === this.current.behind()) : undefined));
  protected readonly title = computed(() => (this.shown() ? `The numbers of ${this.actions.titleOf(this.shown()!)}` : ''));
  protected readonly answer = computed<Answer>(() => {
    const own = this.shown();
    return own ? this.numbers.ask(own.panel.queries, this.clock.span(), this.actions.valuesFor(own), own.panel.source) : { times: [], series: [], troubles: [] };
  });

  protected save(): void {
    download(fileName(this.actions.titleOf(this.shown()!), 'csv'), csvOf(this.answer()), 'text/csv');
  }
}
