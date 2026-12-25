import { Component } from '@angular/core';
import { OxTimeAgo } from 'optimus-ext/time-ago';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

/**
 * Basic
 * How long ago something was, or how long it still takes. It keeps up with the clock, and the whole date shows on hover.
 */
@Component({
  selector: 'ox-demo-time-ago-basic',
  imports: [OxTimeAgo],
  template: `
    <ul>
      @for (own of moments; track own.what) { <li>{{ own.what }} <ox-time-ago [at]="own.at" /></li> }
    </ul>
  `,
  styles: `ul { display: grid; gap: 0.5rem; margin: 0; padding: 0; list-style: none; } ox-time-ago { color: var(--p-text-muted-color); }`,
})
export class TimeAgoBasicDemo {
  readonly moments = [
    { what: 'Opened', at: Date.now() },
    { what: 'Saved', at: Date.now() - 12 * MINUTE },
    { what: 'Shared', at: Date.now() - DAY },
    { what: 'Made', at: Date.now() - 19 * DAY },
    { what: 'Due', at: Date.now() + 3 * DAY },
  ];
}

/**
 * Short, and a date
 * `format` makes the words shorter for a narrow column, and `dateAfter` shows the date of what is longer ago. `locale` is another language.
 */
@Component({
  selector: 'ox-demo-time-ago-short',
  imports: [OxTimeAgo],
  template: `
    <dl>
      <dt>Short</dt><dd><ox-time-ago [at]="hours" format="short" /></dd>
      <dt>Narrow</dt><dd><ox-time-ago [at]="hours" format="narrow" /></dd>
      <dt>A date after a week</dt><dd><ox-time-ago [at]="weeks" [dateAfter]="7" /></dd>
      <dt>Dutch</dt><dd><ox-time-ago [at]="hours" locale="nl" /></dd>
    </dl>
  `,
  styles: `dl { display: grid; grid-template-columns: auto auto; justify-content: start; gap: 0.5rem 1.5rem; margin: 0; } dt { color: var(--p-text-muted-color); } dd { margin: 0; }`,
})
export class TimeAgoShortDemo {
  readonly hours = Date.now() - 3 * 60 * MINUTE;
  readonly weeks = Date.now() - 19 * DAY;
}
