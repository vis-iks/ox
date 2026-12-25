import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { ExplorePane } from './explore-pane';
import { Explorer } from './explorer';
import { TimeTools } from './time-tools';
import { ToBoardDialog } from './to-board-dialog';

/** Looking around without a dashboard: one side, or two next to each other. */
@Component({
  selector: 'ox-monitoring-explore',
  imports: [ExplorePane, FormsModule, TimeTools, ToBoardDialog, ToggleSwitch],
  template: `
    @if (explorer.panes().length > 1) {
      <div class="tools">
        <label><p-toggleswitch [ngModel]="explorer.together()" (ngModelChange)="explorer.sync($event)" />Both sides show the same time</label>
        <span class="grow"></span>
        @if (explorer.together()) { <ox-monitoring-time /> }
      </div>
    }
    <div class="sides" [class.two]="explorer.panes().length > 1">@for (pane of explorer.panes(); track pane.id) { <ox-monitoring-pane [pane]="pane" /> }</div>
    <ox-monitoring-to-board />
  `,
  styles: `
    :host { display: block; }
    .tools { position: sticky; top: 0; z-index: 6; display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 1rem; min-height: 2.25rem; margin: 0 -1rem; padding: 0.5rem 1rem; background: var(--p-content-background); }
    label { display: inline-flex; align-items: center; gap: 0.625rem; font-size: 0.875rem; cursor: pointer; }
    .grow { flex: 1; }
    .sides { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.5rem; }
    .two > * + * { padding-top: 1rem; border-top: 1px solid var(--p-content-border-color); }
    @container (min-width: 56rem) {
      .two { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }
      .two > * + * { padding: 0 0 0 1rem; border-top: 0; border-inline-start: 1px solid var(--p-content-border-color); }
    }
  `,
})
export class ExplorePage {
  protected readonly explorer = inject(Explorer);
}
