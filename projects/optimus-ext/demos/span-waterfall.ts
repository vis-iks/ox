import { Component, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Tag } from '@openng/optimus-ui/tag';
import { type OxSpan, OxSpanBar, OxSpanLabel, OxSpanState, OxSpanWaterfall } from 'optimus-ext/span-waterfall';

const SHAPE: readonly (readonly [string, string | null, string, string, number, number])[] = [
  ['s1', null, 'web', 'GET /checkout', 0, 260],
  ['s2', 's1', 'auth', 'verify session', 4, 18],
  ['s3', 's1', 'orders', 'POST /orders', 26, 220],
  ['s4', 's3', 'inventory', 'reserve items', 30, 64],
  ['s5', 's3', 'payments', 'charge card', 98, 140],
  ['s6', 's5', 'psp', 'authorise', 104, 120],
];

function spans(failing: boolean): readonly OxSpan[] {
  return SHAPE.map(([id, parentId, group, name, start, duration]) => ({ id, parentId, group, name, start, duration, error: failing && ['s6', 's5', 's3', 's1'].includes(id) }));
}

/**
 * Basic
 * A tree of spans beside bars on one time axis; the chain that decided the total duration (the critical path) is in the accent colour. Click a row or use the arrow keys: Right opens or enters, Left closes or goes up, Home and End jump, Enter selects. The component reports the pick, you set `selectedId`.
 */
@Component({
  selector: 'ox-demo-span-waterfall-basic',
  imports: [OxSpanWaterfall],
  template: `<ox-span-waterfall [spans]="spans" [selectedId]="selected()" (onSelect)="selected.set($event.id)" />`,
})
export class SpanWaterfallBasicDemo {
  readonly spans = spans(false);
  readonly selected = signal<string | null>(null);
}

/**
 * Errors
 * A failed span has an icon and a hatched bar, and its row says "Error" to a screen reader. `showCriticalPath` turns the accent colour and the legend off.
 */
@Component({
  selector: 'ox-demo-span-waterfall-errors',
  imports: [OxSpanWaterfall],
  template: `<ox-span-waterfall [spans]="spans" [showCriticalPath]="false" />`,
})
export class SpanWaterfallErrorsDemo {
  readonly spans = spans(true);
}

/**
 * Template
 * `oxSpanLabel` draws the name cell beside the twisty, `oxSpanBar` the time cell (here a bar with the duration inside). The row, the twisty, the keys and the ARIA stay.
 */
@Component({
  selector: 'ox-demo-span-waterfall-template',
  imports: [OxSpanWaterfall, OxSpanLabel, OxSpanBar, Tag],
  template: `
    <ox-span-waterfall [spans]="spans" [showSummary]="false">
      <ng-template oxSpanLabel let-view>
        <p-tag [value]="view.span.group ?? view.span.name" [severity]="view.error ? 'danger' : 'secondary'" />
        <span>{{ view.span.name }}</span>
      </ng-template>
      <ng-template oxSpanBar let-view>
        <span
          style="position: absolute; top: 2px; bottom: 2px; min-width: 2.5rem; border-radius: 4px; padding: 0 0.25rem; font-size: 0.6875rem; line-height: 1.1rem; color: var(--p-primary-contrast-color); background: var(--p-primary-color)"
          [style.left.%]="view.left"
          [style.width.%]="view.width"
          >{{ view.duration }}</span
        >
      </ng-template>
    </ox-span-waterfall>
  `,
})
export class SpanWaterfallTemplateDemo {
  readonly spans = spans(true);
}

/**
 * Loading state
 * `oxSpanState` stands in place of the grid (a skeleton, an error message); the summary above it stays.
 */
@Component({
  selector: 'ox-demo-span-waterfall-state',
  imports: [OxSpanWaterfall, OxSpanState, Button],
  template: `
    <p-button size="small" severity="secondary" [label]="loading() ? 'Show the spans' : 'Load again'" (onClick)="loading.set(!loading())" />
    <ox-span-waterfall [spans]="spans">
      @if (loading()) {
        <ng-template oxSpanState><p>Loading the trace…</p></ng-template>
      }
    </ox-span-waterfall>
  `,
})
export class SpanWaterfallStateDemo {
  readonly spans = spans(false);
  readonly loading = signal(true);
}
