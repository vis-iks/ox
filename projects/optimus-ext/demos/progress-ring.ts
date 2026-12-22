import { Component } from '@angular/core';
import { OxProgressRing } from 'optimus-ext/progress-ring';

/**
 * Basic
 * How far something has come, out of `max`; the host is an accessible progress bar, so `label` is required.
 */
@Component({
  selector: 'ox-demo-progress-ring-basic',
  imports: [OxProgressRing],
  template: `<ox-progress-ring [value]="3" [max]="4" label="Days this week" valueText="3 of 4 days" size="large" />`,
})
export class ProgressRingBasicDemo {}

/**
 * Projected content
 * Content inside the ring replaces the per cent (a count, an icon); at 100 % `doneSeverity` takes over from `severity`.
 */
@Component({
  selector: 'ox-demo-progress-ring-content',
  imports: [OxProgressRing],
  template: `
    <ox-progress-ring [value]="3" [max]="5" [showValue]="false" label="Lessons" severity="warn">3/5</ox-progress-ring>
    <ox-progress-ring [value]="5" [max]="5" [showValue]="false" label="Lessons"><i class="pi pi-check"></i></ox-progress-ring>
    <ox-progress-ring [value]="100" label="Upload" doneSeverity="danger" />
  `,
})
export class ProgressRingContentDemo {}

/**
 * Sizes
 * `small` is a bare ring for dense rows; `xlarge` leaves room for a number.
 */
@Component({
  selector: 'ox-demo-progress-ring-sizes',
  imports: [OxProgressRing],
  template: `
    <ox-progress-ring [value]="40" label="Small" size="small" />
    <ox-progress-ring [value]="40" label="Normal" />
    <ox-progress-ring [value]="40" label="Large" size="large" />
    <ox-progress-ring [value]="40" label="Extra large" size="xlarge" severity="success" />
  `,
})
export class ProgressRingSizesDemo {}
