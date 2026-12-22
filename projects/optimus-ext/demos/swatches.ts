import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { OxSwatches, type Swatch } from 'optimus-ext/swatches';

const COLOURS: readonly Swatch[] = [
  { value: 'red', color: '#ef4444', label: 'Red' },
  { value: 'amber', color: '#f59e0b', label: 'Amber' },
  { value: 'green', color: '#22c55e', label: 'Green' },
  { value: 'blue', color: '#3b82f6', label: 'Blue' },
  { value: 'violet', color: '#8b5cf6', label: 'Violet' },
];

/**
 * Basic
 * One colour from a set, as a radio group: Tab reaches the chosen swatch and the arrow keys move the choice. A form control.
 */
@Component({
  selector: 'ox-demo-swatches-basic',
  imports: [OxSwatches, FormsModule],
  template: `<ox-swatches [options]="colours" [(ngModel)]="colour" ariaLabel="Label colour" />`,
})
export class SwatchesBasicDemo {
  readonly colours = COLOURS;
  readonly colour = signal('green');
}

/**
 * Small
 * `size="small"` draws 1rem discs that keep a dense row, such as an inspector, on one line.
 */
@Component({
  selector: 'ox-demo-swatches-small',
  imports: [OxSwatches, FormsModule],
  template: `<ox-swatches [options]="colours" [(ngModel)]="colour" size="small" ariaLabel="Label colour" />`,
})
export class SwatchesSmallDemo {
  readonly colours = COLOURS;
  readonly colour = signal('blue');
}
