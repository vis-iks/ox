import { Component, signal } from '@angular/core';
import { type DateScrubberMark, OxDateScrubber } from 'optimus-ext/date-scrubber';

const MARKS: readonly DateScrubberMark[] = [
  { key: '2026-10', at: Date.UTC(2026, 9, 15), top: 0 },
  { key: '2026-09', at: Date.UTC(2026, 8, 15), top: 900 },
  { key: '2026-06', at: Date.UTC(2026, 5, 15), top: 1800 },
  { key: '2025-12', at: Date.UTC(2025, 11, 15), top: 3200 },
  { key: '2025-03', at: Date.UTC(2025, 2, 15), top: 4400 },
];

/**
 * Basic
 * A rail beside a long list: years at the height where they start, a line where the view is. A click or drag emits `seek` in px of the content.
 */
@Component({
  selector: 'ox-demo-date-scrubber-basic',
  imports: [OxDateScrubber],
  template: `
    <div style="display: flex; gap: 1rem; height: 300px">
      <div style="flex: 1; overflow: auto" (scroll)="top.set($any($event.target).scrollTop)" #list>
        <div style="height: 5500px">Photos, newest first (scroll me)</div>
      </div>
      <ox-date-scrubber
        [marks]="marks"
        [scrollTop]="top()"
        [viewportHeight]="300"
        [contentHeight]="5500"
        locale="en"
        (seek)="list.scrollTop = $event"
      />
    </div>
  `,
})
export class DateScrubberBasicDemo {
  readonly marks = MARKS;
  readonly top = signal(0);
}
