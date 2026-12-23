import { Component, signal } from '@angular/core';
import { Splitter } from '@openng/optimus-ui/splitter';
import { OxSplitter, type SplitterCollapseEvent } from 'optimus-ext/splitter';

/**
 * Collapsible
 * `oxCollapsible` lets a pane fold away: double-click its gutter or press Enter on the handle. The size goes to a neighbour and comes back with it.
 */
@Component({
  selector: 'ox-demo-splitter-collapsible',
  imports: [Splitter, OxSplitter],
  template: `
    <p-splitter oxCollapsible [panelSizes]="[25, 75]" (onCollapse)="last.set($event)" style="height: 10rem">
      <ng-template #panel><div style="padding: 0.75rem 1rem">Folders</div></ng-template>
      <ng-template #panel><div style="padding: 0.75rem 1rem">Messages</div></ng-template>
    </p-splitter>
    @if (last(); as event) {
      <p>Pane {{ event.index + 1 }} {{ event.collapsed ? 'folded' : 'came back' }}.</p>
    }
  `,
})
export class SplitterCollapsibleDemo {
  readonly last = signal<SplitterCollapseEvent | null>(null);
}

/**
 * Limits and stacking
 * `oxMaxSizes` caps each pane in percent (the pair of `minSizes`), and below `oxStackBelow` pixels the panes sit one above the other.
 */
@Component({
  selector: 'ox-demo-splitter-limits',
  imports: [Splitter, OxSplitter],
  template: `
    <p-splitter [oxMaxSizes]="[40, 0]" [oxStackBelow]="640" [minSizes]="[15, 30]" [panelSizes]="[30, 70]" style="height: 10rem">
      <ng-template #panel><div style="padding: 0.75rem 1rem">Navigation, at most 40 %</div></ng-template>
      <ng-template #panel><div style="padding: 0.75rem 1rem">Content</div></ng-template>
    </p-splitter>
  `,
})
export class SplitterLimitsDemo {}
