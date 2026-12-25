import { Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { Select } from '@openng/optimus-ui/select';
import { Current } from './current';
import { DIALOG } from './dialog';
import { COLUMNS, GAP, ROW } from './grid';
import { LOOK } from './look';
import type { Spot } from './model';
import { PanelActions } from './panel-actions';

const WIDTHS = [{ id: 6, name: 'A quarter' }, { id: 8, name: 'A third' }, { id: 12, name: 'Half' }, { id: 16, name: 'Two thirds' }, { id: 24, name: 'The whole width' }];

/** Where a panel is and how large, in numbers: the same as dragging it. */
@Component({
  selector: 'ox-monitoring-place',
  imports: [Button, DIALOG, FormsModule, InputNumber, Select],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="'Place and size of ' + (panel()?.title || 'the panel')" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(28rem, calc(100vw - 2rem))' }" [visible]="!!panel()" (visibleChange)="$event || actions.placing.set(null)">
      @if (panel(); as own) {
        <form class="two" (ngSubmit)="actions.placing.set(null)">
          @if (rows().length > 1) { <div class="field wide"><label for="monitoring-place-row">Row</label><p-select inputId="monitoring-place-row" name="row" fluid appendTo="body" optionLabel="name" optionValue="id" [options]="rows()" [ngModel]="row()" (ngModelChange)="current.toRow(own.id, $event)" /></div> }
          <div class="field"><label for="monitoring-place-w">Width</label><p-select inputId="monitoring-place-w" name="w" fluid appendTo="body" optionLabel="name" optionValue="id" [options]="widths()" [ngModel]="own.spot.w" (ngModelChange)="put({ w: $event })" /></div>
          <div class="field"><label for="monitoring-place-h">Height, in pixels</label><p-inputnumber inputId="monitoring-place-h" name="h" fluid [showButtons]="true" [min]="56" [max]="1200" [step]="unit" [useGrouping]="false" [ngModel]="own.spot.h * unit - gap" (ngModelChange)="$event && put({ h: Math.round(($event + gap) / unit) })" /></div>
          <div class="field"><label for="monitoring-place-x">Column, from the left</label><p-inputnumber inputId="monitoring-place-x" name="x" fluid [showButtons]="true" [min]="1" [max]="columns - own.spot.w + 1" [ngModel]="own.spot.x + 1" (ngModelChange)="$event && put({ x: $event - 1 })" /></div>
          <div class="field"><label for="monitoring-place-y">Line, from the top</label><p-inputnumber inputId="monitoring-place-y" name="y" fluid [showButtons]="true" [min]="1" [ngModel]="own.spot.y + 1" (ngModelChange)="$event && put({ y: $event - 1 })" /></div>
          <button type="submit" hidden></button>
        </form>
      }
      <ng-template #footer><p-button label="Done" (onClick)="actions.placing.set(null)" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `.wide { grid-column: 1 / -1; }`],
})
export class PlaceDialog {
  protected readonly actions = inject(PanelActions);
  protected readonly current = inject(Current);
  protected readonly Math = Math;
  protected readonly columns = COLUMNS;
  protected readonly gap = GAP;
  protected readonly unit = ROW + GAP;
  protected readonly panel = computed(() => this.current.panel(this.actions.placing()));
  protected readonly row = computed(() => this.current.rowOf(this.actions.placing() ?? '')?.id);
  protected readonly rows = computed(() => (this.current.board()?.sections ?? []).map(({ id, title }, at) => ({ id, name: title || (at ? 'Row without a name' : 'At the top') })));
  /** The usual widths, and its own if that is another. */
  protected readonly widths = computed(() => { const own = this.panel()?.spot.w ?? 12; return WIDTHS.some(({ id }) => id === own) ? WIDTHS : [...WIDTHS, { id: own, name: `${own} of ${COLUMNS} columns` }].sort((a, b) => a.id - b.id); });

  protected put(patch: Partial<Spot>): void {
    const own = this.panel()!;
    const next = { ...own.spot, ...patch };
    this.current.place(own.id, this.row()!, { ...next, x: Math.min(next.x, COLUMNS - next.w) });
  }
}
