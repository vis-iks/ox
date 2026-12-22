import { Component, effect, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Tag } from '@openng/optimus-ui/tag';
import { type OxTimelineEvent, type OxTimelineLane, OxEventMarker, OxEventState, OxEventTimeline, OxEventToolbar } from 'optimus-ext/event-timeline';
import { MINUTE } from 'optimus-ext/time-scale';

const T0 = Date.parse('2026-10-10T09:00:00Z');
const LANES: readonly OxTimelineLane[] = [
  { id: 'web', label: 'Web', icon: 'pi-globe' },
  { id: 'api', label: 'API', icon: 'pi-server' },
  { id: 'jobs', label: 'Jobs', icon: 'pi-clock' },
];
const EVENTS: readonly OxTimelineEvent[] = [
  { id: 'e1', laneId: 'web', start: T0 + 2 * MINUTE, label: 'Deploy started', severity: 'info' },
  { id: 'e2', laneId: 'api', start: T0 + 6 * MINUTE, end: T0 + 21 * MINUTE, label: 'Slow responses', severity: 'warn', statusText: 'Warning' },
  { id: 'e3', laneId: 'api', start: T0 + 14 * MINUTE, label: 'Timeout', severity: 'danger', statusText: 'Critical' },
  { id: 'e4', laneId: 'jobs', start: T0 + 9 * MINUTE, end: T0 + 30 * MINUTE, label: 'Nightly import', tone: 'var(--p-teal-500)', icon: 'pi-download' },
  { id: 'e5', laneId: 'web', start: T0 + 26 * MINUTE, label: 'Recovered', severity: 'success', statusText: 'Resolved' },
];

/**
 * Basic
 * Lanes of markers and spans with a playhead. Press or drag on the lanes or the axis to scrub, or focus the axis: arrows step, Page Up and Down step ten, Home and End go to the ends, `[` and `]` jump between events, `+` and `-` zoom. Ctrl and the wheel zoom, Shift and the wheel pan. Binding `[(time)]` keeps the playhead in step.
 */
@Component({
  selector: 'ox-demo-event-timeline-basic',
  imports: [OxEventTimeline],
  template: `<ox-event-timeline [lanes]="lanes" [events]="events" [(time)]="time" [(selectedId)]="selected" />`,
})
export class EventTimelineBasicDemo {
  readonly lanes = LANES;
  readonly events = EVENTS;
  readonly time = signal<number | null>(T0 + 12 * MINUTE);
  readonly selected = signal<string | null>(null);
}

/**
 * Toolbar
 * The component has no play button: the clock is yours. `oxEventToolbar` puts a bar above the lanes; its context has the playhead in words and `zoom`, `pan` and `fit`. With `playing` and `follow` the window moves to keep the playhead in view.
 */
@Component({
  selector: 'ox-demo-event-timeline-toolbar',
  imports: [OxEventTimeline, OxEventToolbar, Button],
  template: `
    <ox-event-timeline [lanes]="lanes" [events]="events" [(time)]="time" [(window)]="window" [playing]="playing()" [follow]="true">
      <ng-template oxEventToolbar let-view>
        <div style="display: flex; align-items: center; gap: 0.25rem; padding: 0.25rem 0">
          <p-button size="small" [rounded]="true" [text]="true" [icon]="playing() ? 'pi pi-pause' : 'pi pi-play'" [ariaLabel]="playing() ? 'Pause' : 'Play'" (onClick)="playing.set(!playing())" />
          <strong style="flex: 1; font-variant-numeric: tabular-nums">{{ view.time }}</strong>
          <p-button size="small" [text]="true" icon="pi pi-search-minus" ariaLabel="Zoom out" (onClick)="view.zoom(1 / 1.6)" />
          <p-button size="small" [text]="true" icon="pi pi-search-plus" ariaLabel="Zoom in" (onClick)="view.zoom(1.6)" />
          <p-button size="small" [text]="true" icon="pi pi-expand" ariaLabel="Fit all events" (onClick)="view.fit()" />
        </div>
      </ng-template>
    </ox-event-timeline>
  `,
})
export class EventTimelineToolbarDemo {
  readonly lanes = LANES;
  readonly events = EVENTS;
  readonly time = signal<number | null>(T0 + 3 * MINUTE);
  readonly window = signal<{ from: number; to: number } | null>({ from: T0, to: T0 + 15 * MINUTE });
  readonly playing = signal(false);

  constructor() {
    // A page's own clock; the component only shows `time`.
    effect((onCleanup) => {
      if (!this.playing()) return;
      const timer = setInterval(() => this.time.update((t) => (t ?? T0) + 20_000), 500);
      onCleanup(() => clearInterval(timer));
    });
  }
}

/**
 * Template
 * `oxEventMarker` draws what is inside an event (here a tag for a span, a dot with its first letter for a marker); the element, its place, `role="button"`, its spoken description, the selection and Enter stay. `oxEventLane` would draw the lane's name cell the same way.
 */
@Component({
  selector: 'ox-demo-event-timeline-template',
  imports: [OxEventTimeline, OxEventMarker, Tag],
  template: `
    <ox-event-timeline [lanes]="lanes" [events]="events" [time]="T0 + 10 * 60000">
      <ng-template oxEventMarker let-view>
        @if (view.span) {
          <p-tag [value]="view.event.label" severity="secondary" />
        } @else {
          <b style="font-size: 0.625rem">{{ view.event.label.charAt(0) }}</b>
        }
      </ng-template>
    </ox-event-timeline>
  `,
})
export class EventTimelineTemplateDemo {
  readonly T0 = T0;
  readonly lanes = LANES;
  readonly events = EVENTS;
}

/**
 * Loading state
 * `oxEventState` stands in place of the lanes (a skeleton, an error message); the toolbar above stays.
 */
@Component({
  selector: 'ox-demo-event-timeline-state',
  imports: [OxEventTimeline, OxEventState, OxEventToolbar, Button],
  template: `
    <ox-event-timeline [lanes]="lanes" [events]="[]">
      <ng-template oxEventToolbar let-view><p-button size="small" [text]="true" icon="pi pi-expand" label="Fit all events" (onClick)="view.fit()" /></ng-template>
      <ng-template oxEventState><p>Loading events…</p></ng-template>
    </ox-event-timeline>
  `,
})
export class EventTimelineStateDemo {
  readonly lanes = LANES;
}
