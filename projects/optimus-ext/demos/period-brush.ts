import { Component, signal } from '@angular/core';
import { type BrushBucket, OxPeriodBrush } from 'optimus-ext/period-brush';

const MONTHS: readonly BrushBucket[] = [
  { key: '2026-01', label: 'Jan', count: 12 },
  { key: '2026-02', label: 'Feb', count: 30 },
  { key: '2026-03', label: 'Mar', count: 18 },
  { key: '2026-04', label: 'Apr', count: 44 },
  { key: '2026-05', label: 'May', count: 27 },
  { key: '2026-06', label: 'Jun', count: 9 },
];

/**
 * Basic
 * A histogram by month: drag across the columns to pick a period. `from` and `until` are bucket keys, `null` while open on that side.
 */
@Component({
  selector: 'ox-demo-period-brush-basic',
  imports: [OxPeriodBrush],
  template: `
    <ox-period-brush ariaLabel="Messages per month" [buckets]="months" [(from)]="from" [(until)]="until" />
    <p>{{ from() ?? 'start' }} to {{ until() ?? 'now' }}</p>
  `,
})
export class PeriodBrushBasicDemo {
  readonly months = MONTHS;
  readonly from = signal<string | null>('2026-02');
  readonly until = signal<string | null>('2026-04');
}

/**
 * Undated items
 * `undated` counts what has no date: it is never filtered out, and the brush says how many there are.
 */
@Component({
  selector: 'ox-demo-period-brush-undated',
  imports: [OxPeriodBrush],
  template: `<ox-period-brush ariaLabel="Messages per month" [buckets]="months" [undated]="7" [(from)]="from" [(until)]="until" />`,
})
export class PeriodBrushUndatedDemo {
  readonly months = MONTHS;
  readonly from = signal<string | null>(null);
  readonly until = signal<string | null>(null);
}
