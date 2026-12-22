import { Component, signal } from '@angular/core';
import { OxActivityCalendar } from 'optimus-ext/activity-calendar';

const DAYS = ['2026-10-05', '2026-10-06', '2026-10-07', '2026-10-08', '2026-10-12', '2026-10-13', '2026-10-20', '2026-10-21'];

/**
 * Basic
 * One month: marked days filled and joined into runs, a special day ringed, today outlined and the days after it muted.
 */
@Component({
  selector: 'ox-demo-activity-calendar-basic',
  imports: [OxActivityCalendar],
  template: `<ox-activity-calendar [days]="days" [special]="special" today="2026-10-23" locale="en" />`,
})
export class ActivityCalendarBasicDemo {
  readonly days = DAYS;
  readonly special = ['2026-10-09'];
}

/**
 * Month, range and values
 * `[(month)]` follows the arrows; `min` stops going back. `values` gives each marked day its spoken text, and `weekStart` 0 starts on Sunday.
 */
@Component({
  selector: 'ox-demo-activity-calendar-month',
  imports: [OxActivityCalendar],
  template: `
    <ox-activity-calendar
      [days]="days"
      today="2026-10-23"
      [(month)]="month"
      min="2026-08"
      [weekStart]="0"
      [values]="values"
      label="Training days"
      locale="en"
    />
    <p>Showing {{ month() ?? 'this month' }}</p>
  `,
})
export class ActivityCalendarMonthDemo {
  readonly days = DAYS;
  readonly month = signal<string | null>('2026-10');
  readonly values = { '2026-10-05': '30 XP', '2026-10-06': '45 XP' };
}
