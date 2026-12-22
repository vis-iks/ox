import { Component, signal } from '@angular/core';
import { Tag } from '@openng/optimus-ui/tag';
import { type LogFilters, type LogLevel, type LogViewerColumn, type LogViewerEntry, OxLogLine, OxLogMessage, OxLogViewer, OxLogState } from 'optimus-ext/log-viewer';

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
 * Sort and filter
 * `sortable` and `filterable` make it work like a table: a heading sorts up, down and back to the order the lines came in, the level and your columns filter by value, and the bar searches. `sortField`, `sortOrder`, `filters` and `search` are two-way, to keep them in the address or start with a choice.
 */
@Component({
  selector: 'ox-demo-log-viewer-table',
  imports: [OxLogViewer],
  template: `<ox-log-viewer [entries]="entries" [columns]="columns" sortable filterable height="16rem" [(sortField)]="sortField" [(sortOrder)]="sortOrder" [(filters)]="filters" [(search)]="search" />`,
})
export class LogViewerTableDemo {
  readonly entries = lines(600);
  readonly columns = COLUMNS;
  readonly sortField = signal<string | null>('time');
  readonly sortOrder = signal<1 | -1>(-1);
  readonly filters = signal<LogFilters>({ level: ['warn', 'error'] });
  readonly search = signal('');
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
