import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { OxCollapsibleSelectButton } from 'optimus-ext/collapsible-selectbutton';

const RANGES = [
  { label: 'Today', value: 'day' },
  { label: 'This week', value: 'week' },
  { label: 'This month', value: 'month' },
  { label: 'This quarter', value: 'quarter' },
];

/**
 * Basic
 * A select button that turns into a select when its buttons do not fit the room; the value and the form control stay the same.
 */
@Component({
  selector: 'ox-demo-collapsible-selectbutton-basic',
  imports: [SelectButton, OxCollapsibleSelectButton, FormsModule],
  template: `
    <div style="width: 220px">
      <p-selectbutton oxCollapsible [options]="ranges" optionLabel="label" optionValue="value" [(ngModel)]="range" />
    </div>
    <p>Range: {{ range() }}</p>
  `,
})
export class CollapsibleSelectbuttonBasicDemo {
  readonly ranges = RANGES;
  readonly range = signal('week');
}

/**
 * Forced mode
 * `oxCollapsible="always"` shows the select at any width, `"never"` keeps the buttons; `onCollapse` says when it changes.
 */
@Component({
  selector: 'ox-demo-collapsible-selectbutton-always',
  imports: [SelectButton, OxCollapsibleSelectButton, FormsModule],
  template: `
    <p-selectbutton
      oxCollapsible="always"
      [options]="ranges"
      optionLabel="label"
      optionValue="value"
      [(ngModel)]="range"
      (onCollapse)="collapsed.set($event)"
    />
    <p>Collapsed: {{ collapsed() }}</p>
  `,
})
export class CollapsibleSelectbuttonAlwaysDemo {
  readonly ranges = RANGES;
  readonly range = signal('week');
  readonly collapsed = signal(false);
}
