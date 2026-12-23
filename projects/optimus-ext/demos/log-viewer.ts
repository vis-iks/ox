import { Component, signal } from '@angular/core';
import { Tag } from '@openng/optimus-ui/tag';
import { type LogLevel, type LogViewerColumn, type LogViewerEntry, OxLogLine, OxLogMessage, OxLogViewer, OxLogState } from 'optimus-ext/log-viewer';

interface Line extends LogViewerEntry {
  readonly service: string;
}

const LEVELS: readonly LogLevel[] = ['info', 'info', 'debug', 'warn', 'info', 'error'];
const MESSAGES = ['Request accepted', 'Cache hit for session', 'Connection pool at 80%', 'Payment provider slow: timeout after 2s', 'Order stored', 'Payment declined: card expired'];

function lines(count: number): readonly Line[] {
  const start = Date.parse('2026-10-10T09:42:00Z');
  return Array.from({ length: count }, (_, i) => ({
    id: `line-${i}`,
    time: new Date(start + i * 730).toISOString(),
    level: LEVELS[i % LEVELS.length],
    service: i % 3 === 0 ? 'checkout-api' : 'worker',
    message: MESSAGES[i % MESSAGES.length],
  }));
}

const COLUMNS: readonly LogViewerColumn[] = [{ id: 'service', label: 'Service', value: (entry) => (entry as Line).service, accent: true, minWidth: 420 }];

/**
 * Basic
 * Time, level, a column of your own and the message. Click a line or use the arrow keys, Page Up and Down, Home and End; `search` marks its matches.
 */
@Component({
  selector: 'ox-demo-log-viewer-basic',
  imports: [OxLogViewer],
  template: `<ox-log-viewer [entries]="entries" [columns]="columns" search="timeout" height="16rem" [(selectedId)]="selected" />`,
})
export class LogViewerBasicDemo {
  readonly entries = lines(60);
  readonly columns = COLUMNS;
  readonly selected = signal<string | null>(null);
}

/**
 * Follow mode
 * With `follow` it stays on the newest line as lines arrive; scrolling up pauses it and a "new" button jumps back. Only the rows on screen are in the page, so 100,000 lines cost the same as 50.
 */
@Component({
  selector: 'ox-demo-log-viewer-follow',
  imports: [OxLogViewer],
  template: `<ox-log-viewer [entries]="entries" [columns]="columns" height="16rem" [(follow)]="follow" [(wrap)]="wrap" />`,
})
export class LogViewerFollowDemo {
  readonly entries = lines(100_000);
  readonly columns = COLUMNS;
  readonly follow = signal(true);
  readonly wrap = signal(false);
}

/**
 * Output of a build
 * ANSI colours in a message become tones of the theme. Lines without a level or a time leave that column out, and `[showHeadings]="false"` with `[showToolbar]="false"` leaves only the lines. The Build log recipe puts one in each step of an accordion.
 */
@Component({
  selector: 'ox-demo-log-viewer-ansi',
  imports: [OxLogViewer],
  template: `<ox-log-viewer [entries]="entries" search="spec" height="8.75rem" [showHeadings]="false" [showToolbar]="false" timeZone="UTC" />`,
})
export class LogViewerAnsiDemo {
  readonly entries: readonly LogViewerEntry[] = [
    { id: '1', time: '2026-10-10T09:41:02Z', message: '\u001b[2m$ vitest run\u001b[0m' },
    { id: '2', time: '2026-10-10T09:41:15Z', message: '\u001b[32m✓\u001b[0m cart.spec.ts (12 tests)' },
    { id: '3', time: '2026-10-10T09:41:31Z', message: '\u001b[31m✗ FAIL\u001b[0m checkout.spec.ts > pays an order' },
    { id: '4', time: '2026-10-10T09:41:31Z', message: '\u001b[33mAssertionError:\u001b[0m expected 3 to be 4' },
    { id: '5', time: '2026-10-10T09:41:32Z', message: '\u001b[1mTests\u001b[0m \u001b[31m1 failed\u001b[0m | 93 passed (94)' },
  ];
}

/**
 * Template
 * `oxLogMessage` draws the message cell, `oxLogLine` the whole line; the row, the selection and the keys stay.
 */
@Component({
  selector: 'ox-demo-log-viewer-template',
  imports: [OxLogViewer, OxLogMessage, Tag],
  template: `
    <ox-log-viewer [entries]="entries" height="14rem" [showToolbar]="false">
      <ng-template oxLogMessage let-view>
        @if (view.entry.level === 'error') {
          <p-tag severity="danger" [value]="view.entry.message" />
        } @else {
          {{ view.entry.message }}
        }
      </ng-template>
    </ox-log-viewer>
  `,
})
export class LogViewerTemplateDemo {
  readonly entries = lines(30);
}

/**
 * Whole line
 * `oxLogLine` replaces every cell of a line, here with the level and the message only.
 */
@Component({
  selector: 'ox-demo-log-viewer-line',
  imports: [OxLogViewer, OxLogLine],
  template: `
    <ox-log-viewer [entries]="entries" height="14rem" [showToolbar]="false">
      <ng-template oxLogLine let-view>
        <span role="gridcell" style="grid-column: 1 / -1">{{ view.level }} · {{ view.entry.message }}</span>
      </ng-template>
    </ox-log-viewer>
  `,
})
export class LogViewerLineDemo {
  readonly entries = lines(30);
}

/**
 * Loading state
 * `oxLogState` stands in place of the grid (a skeleton, an error message); follow, wrap and the count stay.
 */
@Component({
  selector: 'ox-demo-log-viewer-state',
  imports: [OxLogViewer, OxLogState],
  template: `
    <ox-log-viewer [entries]="[]" height="8rem">
      <ng-template oxLogState><p>Loading the log…</p></ng-template>
    </ox-log-viewer>
  `,
})
export class LogViewerStateDemo {}
