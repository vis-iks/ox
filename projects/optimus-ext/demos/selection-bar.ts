import { Component, signal } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { OxSelectionBar } from 'optimus-ext/selection-bar';

/**
 * Basic
 * Appears while rows are selected, with the page's actions projected in. The page holds the selection; the bar only reports its two buttons.
 */
@Component({
  selector: 'ox-demo-selection-bar-basic',
  imports: [OxSelectionBar, ButtonModule],
  template: `
    <ox-selection-bar [count]="count()" [total]="120" selectAllVisible (onClear)="count.set(0)" (onSelectAll)="count.set(120)">
      <p-button label="Resolve" size="small" />
      <p-button label="Delete" size="small" severity="danger" [outlined]="true" />
    </ox-selection-bar>
  `,
})
export class SelectionBarBasicDemo {
  readonly count = signal(3);
}

/**
 * Floating
 * A pill over the bottom edge of the nearest positioned ancestor, so the list under it does not move.
 */
@Component({
  selector: 'ox-demo-selection-bar-floating',
  imports: [OxSelectionBar, ButtonModule],
  template: `
    <div style="position: relative; height: 8rem; border: 1px solid var(--p-content-border-color)">
      <ox-selection-bar floating [count]="count()" [total]="12" (onClear)="count.set(0)">
        <p-button label="Archive" size="small" />
      </ox-selection-bar>
    </div>
  `,
})
export class SelectionBarFloatingDemo {
  readonly count = signal(2);
}
