import { Component, signal } from '@angular/core';
import { OxMiniMonth } from 'optimus-ext/mini-month';

/**
 * Basic
 * The week on screen is banded, busy days have a dot, today has a ring. The chevrons browse without moving the date.
 */
@Component({
  selector: 'ox-demo-mini-month-basic',
  imports: [OxMiniMonth],
  template: `
    <ox-mini-month [date]="date()" today="2026-10-14" [range]="week" [marked]="busy" (onDayClick)="date.set($event.date)" />
    <p>Picked: {{ date() }}</p>
  `,
})
export class MiniMonthBasicDemo {
  readonly date = signal('2026-10-13');
  readonly week = { from: '2026-10-12', to: '2026-10-19' };
  readonly busy: ReadonlySet<string> = new Set(['2026-10-05', '2026-10-12', '2026-10-14', '2026-10-15', '2026-10-28']);
}

/**
 * Links
 * With `dayHref` every day is a real link, so it opens in a new tab like any other.
 */
@Component({
  selector: 'ox-demo-mini-month-links',
  imports: [OxMiniMonth],
  template: `<ox-mini-month date="2026-10-13" today="2026-10-14" [dayHref]="href" (onDayClick)="$event.originalEvent.preventDefault()" />`,
})
export class MiniMonthLinksDemo {
  readonly href = (day: string): string => `#/calendar?date=${day}`;
}
