import { Injectable } from '@angular/core';
import { schedulerEventStyle } from 'optimus-ext/scheduler';
import { OxStyle } from 'optimus-ext/theme';
import { schedulerTimelineTokens } from './scheduler-timeline-tokens';

/** The CSS of `ox-scheduler-timeline`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style =
  schedulerEventStyle('oxschedulertimeline') +
  `
  .ox-scheduler-timeline { display: flex; flex-direction: column; min-height: 0; height: 100%; }
  .ox-scheduler-timeline-body { flex: 1 1 auto; min-height: 0; overflow: auto; }
  .ox-scheduler-timeline-grid {
    display: grid;
    grid-template-columns: dt('oxschedulertimeline.resource.width') var(--ox-track-width);
    width: max-content;
    min-width: 100%;
  }
  .ox-scheduler-timeline-corner,
  .ox-scheduler-timeline-resource {
    position: sticky;
    left: 0;
    z-index: 2;
    background: dt('oxschedulertimeline.background');
    border-right: 1px solid dt('oxschedulertimeline.borderColor');
  }
  .ox-scheduler-timeline-corner,
  .ox-scheduler-timeline-axis {
    position: sticky;
    top: 0;
    z-index: 3;
    background: dt('oxschedulertimeline.background');
    border-bottom: 1px solid dt('oxschedulertimeline.borderColor');
  }
  .ox-scheduler-timeline-corner {
    z-index: 4;
    display: flex;
    align-items: flex-end;
    padding: 0.5rem 0.75rem;
    font-size: dt('oxschedulertimeline.corner.fontSize');
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: dt('oxschedulertimeline.corner.color');
  }
  .ox-scheduler-timeline-days { position: relative; height: 1.75rem; border-bottom: 1px solid dt('oxschedulertimeline.borderColor'); }
  .ox-scheduler-timeline-day {
    position: absolute;
    top: 0;
    bottom: 0;
    display: flex;
    align-items: center;
    padding-inline: 0.5rem;
    border-left: 1px solid dt('oxschedulertimeline.borderColor');
    font-size: 0.75rem;
    font-weight: 600;
    color: dt('oxschedulertimeline.day.color');
    text-decoration: none;
    white-space: nowrap;
  }
  a.ox-scheduler-timeline-day:hover { background: dt('oxschedulertimeline.day.hoverBackground'); }
  .ox-scheduler-timeline-day-today { color: dt('oxschedulertimeline.day.todayColor'); }
  .ox-scheduler-timeline-hours { position: relative; height: 1.75rem; }
  .ox-scheduler-timeline-hours-scrub { cursor: col-resize; touch-action: none; }
  .ox-scheduler-timeline-hour {
    position: absolute;
    bottom: 0.375rem;
    padding-left: 0.25rem;
    font-size: dt('oxschedulertimeline.hour.fontSize');
    font-variant-numeric: tabular-nums;
    color: dt('oxschedulertimeline.hour.color');
    white-space: nowrap;
  }
  .ox-scheduler-timeline-resource {
    display: flex;
    flex-direction: column;
    justify-content: center;
    min-width: 0;
    padding-inline: 0.75rem;
    border-bottom: 1px solid dt('oxschedulertimeline.borderColor');
  }
  .ox-scheduler-timeline-resource-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; color: dt('oxschedulertimeline.resource.color'); }
  .ox-scheduler-timeline-resource-meta { font-size: dt('oxschedulertimeline.resource.metaFontSize'); color: dt('oxschedulertimeline.resource.metaColor'); }
  .ox-scheduler-timeline-track { position: relative; border-bottom: 1px solid dt('oxschedulertimeline.borderColor'); cursor: cell; }
  .ox-scheduler-timeline-line { position: absolute; top: 0; bottom: 0; border-left: 1px solid dt('oxschedulertimeline.line.color'); }
  .ox-scheduler-timeline-line-day-start { border-left-color: dt('oxschedulertimeline.borderColor'); }
  .ox-scheduler-timeline-bar {
    position: absolute;
    display: flex;
    align-items: center;
    gap: 0.375rem;
    height: 26px;
    padding-inline: 0.375rem;
    font-size: dt('oxschedulertimeline.event.fontSize');
    line-height: 1;
    white-space: nowrap;
    cursor: pointer;
  }
  .ox-scheduler-timeline-bar-title { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; font-weight: 600; }
  .ox-scheduler-timeline-bar-time { flex: none; opacity: 0.8; font-variant-numeric: tabular-nums; }
  .ox-scheduler-timeline-now { position: absolute; top: 0; bottom: 0; z-index: 1; border-left: 2px solid dt('oxschedulertimeline.now.color'); pointer-events: none; }
  .ox-scheduler-timeline-empty { grid-column: 1 / -1; margin: 1rem; color: dt('oxschedulertimeline.corner.color'); }
  .ox-scheduler-timeline-icon { display: inline-flex; flex: none; margin-right: 0.25rem; vertical-align: -2px; opacity: 0.85; line-height: 1; }
  /* As tall as the event's text; the icon font sets 1rem on the icon itself. */
  .ox-scheduler-timeline-icon > .pi { font-size: inherit; }
  .ox-scheduler-timeline-bar .ox-scheduler-timeline-icon { margin-right: 0; }
  .ox-scheduler-timeline-bar-editable { touch-action: none; user-select: none; cursor: grab; }
  .ox-scheduler-timeline-bar-editable.ox-scheduler-timeline-bar-dragging {
    cursor: grabbing;
    z-index: 2;
    box-shadow: 0 2px 8px color-mix(in srgb, dt('oxschedulertimeline.event.color') 25%, transparent);
  }
  .ox-scheduler-timeline-grip { position: absolute; top: 0; bottom: 0; width: 6px; cursor: ew-resize; }
  .ox-scheduler-timeline-grip-start { left: 0; }
  .ox-scheduler-timeline-grip-end { right: 0; }
  .ox-scheduler-timeline-grip:hover { background: color-mix(in srgb, var(--hue) 45%, transparent); }
  .ox-scheduler-timeline-bar.ox-scheduler-timeline-bar-hatched {
    background: repeating-linear-gradient(
      135deg,
      color-mix(in srgb, var(--hue) 22%, dt('oxschedulertimeline.event.background')) 0 5px,
      color-mix(in srgb, var(--hue) 6%, dt('oxschedulertimeline.event.background')) 5px 10px
    );
    border-left-style: dashed;
  }
  .ox-scheduler-timeline-bar.ox-scheduler-timeline-bar-warn { border-left-color: dt('oxschedulertimeline.warn.color'); box-shadow: inset 0 0 0 1px dt('oxschedulertimeline.warn.color'); }
  .ox-scheduler-timeline-bar-pending { opacity: 0.6; animation: ox-scheduler-timeline-pending 1.1s ease-in-out infinite alternate; }
  @keyframes ox-scheduler-timeline-pending { to { opacity: 0.35; } }
  @media (prefers-reduced-motion: reduce) {
    .ox-scheduler-timeline-bar-pending { animation: none; }
  }
  .ox-scheduler-timeline-playhead { position: absolute; top: 0; bottom: 0; z-index: 3; border-left: 2px solid dt('oxschedulertimeline.playhead.color'); pointer-events: none; }
  .ox-scheduler-timeline-playhead-head {
    position: absolute;
    bottom: 0;
    width: 0;
    height: 0;
    margin-left: -5px;
    border-inline: 5px solid transparent;
    border-top: 7px solid dt('oxschedulertimeline.playhead.color');
    pointer-events: none;
  }
  .ox-scheduler-timeline-link { position: absolute; z-index: 2; border-left: 2px solid dt('oxschedulertimeline.link.color'); pointer-events: none; }
  .ox-scheduler-timeline-link-warn { border-left-color: dt('oxschedulertimeline.warn.color'); }
  .ox-scheduler-timeline-link-dot {
    position: absolute;
    left: -5px;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: dt('oxschedulertimeline.link.color');
    box-shadow: 0 0 0 2px dt('oxschedulertimeline.background');
  }
  .ox-scheduler-timeline-link-dot-top { top: -4px; }
  .ox-scheduler-timeline-link-dot-bottom { bottom: -4px; }
  .ox-scheduler-timeline-link-warn .ox-scheduler-timeline-link-dot { background: dt('oxschedulertimeline.warn.color'); }
`;

const classes = {
  root: 'ox-scheduler-timeline p-component',
  body: 'ox-scheduler-timeline-body',
  grid: 'ox-scheduler-timeline-grid',
  corner: 'ox-scheduler-timeline-corner',
  axis: 'ox-scheduler-timeline-axis',
  days: 'ox-scheduler-timeline-days',
  day: ({ today }: { today: boolean }) => ['ox-scheduler-timeline-day', { 'ox-scheduler-timeline-day-today': today }],
  hours: ({ scrub }: { scrub: boolean }) => ['ox-scheduler-timeline-hours', { 'ox-scheduler-timeline-hours-scrub': scrub }],
  hour: 'ox-scheduler-timeline-hour',
  resource: 'ox-scheduler-timeline-resource',
  resourceName: 'ox-scheduler-timeline-resource-name',
  resourceMeta: 'ox-scheduler-timeline-resource-meta',
  track: 'ox-scheduler-timeline-track',
  line: ({ dayStart }: { dayStart: boolean }) => ['ox-scheduler-timeline-line', { 'ox-scheduler-timeline-line-day-start': dayStart }],
  bar: ({ bar }: { bar: { open: boolean; hatched: boolean; warn: boolean; pending: boolean; editable: boolean; dragging: boolean } }) => [
    'ox-scheduler-timeline-bar ox-scheduler-event',
    {
      'ox-scheduler-event-open': bar.open,
      'ox-scheduler-timeline-bar-hatched': bar.hatched,
      'ox-scheduler-timeline-bar-warn': bar.warn,
      'ox-scheduler-timeline-bar-pending': bar.pending,
      'ox-scheduler-timeline-bar-editable': bar.editable,
      'ox-scheduler-timeline-bar-dragging': bar.dragging,
    },
  ],
  barTitle: 'ox-scheduler-timeline-bar-title',
  barTime: 'ox-scheduler-timeline-bar-time',
  icon: 'ox-scheduler-timeline-icon',
  grip: ({ edge }: { edge: 'start' | 'end' }) => ['ox-scheduler-timeline-grip', `ox-scheduler-timeline-grip-${edge}`],
  now: 'ox-scheduler-timeline-now',
  playhead: 'ox-scheduler-timeline-playhead',
  playheadHead: 'ox-scheduler-timeline-playhead-head',
  link: ({ warn }: { warn: boolean }) => ['ox-scheduler-timeline-link', { 'ox-scheduler-timeline-link-warn': warn }],
  linkDot: ({ side }: { side: 'top' | 'bottom' }) => ['ox-scheduler-timeline-link-dot', `ox-scheduler-timeline-link-dot-${side}`],
  empty: 'ox-scheduler-timeline-empty',
};

@Injectable()
export class SchedulerTimelineStyle extends OxStyle {
  override name = 'oxschedulertimeline';
  override tokens = schedulerTimelineTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum SchedulerTimelineClasses {
  root = 'ox-scheduler-timeline',
  body = 'ox-scheduler-timeline-body',
  grid = 'ox-scheduler-timeline-grid',
  corner = 'ox-scheduler-timeline-corner',
  axis = 'ox-scheduler-timeline-axis',
  days = 'ox-scheduler-timeline-days',
  day = 'ox-scheduler-timeline-day',
  hours = 'ox-scheduler-timeline-hours',
  hour = 'ox-scheduler-timeline-hour',
  resource = 'ox-scheduler-timeline-resource',
  resourceName = 'ox-scheduler-timeline-resource-name',
  resourceMeta = 'ox-scheduler-timeline-resource-meta',
  track = 'ox-scheduler-timeline-track',
  line = 'ox-scheduler-timeline-line',
  bar = 'ox-scheduler-timeline-bar',
  barTitle = 'ox-scheduler-timeline-bar-title',
  barTime = 'ox-scheduler-timeline-bar-time',
  icon = 'ox-scheduler-timeline-icon',
  grip = 'ox-scheduler-timeline-grip',
  now = 'ox-scheduler-timeline-now',
  playhead = 'ox-scheduler-timeline-playhead',
  playheadHead = 'ox-scheduler-timeline-playhead-head',
  link = 'ox-scheduler-timeline-link',
  linkDot = 'ox-scheduler-timeline-link-dot',
  empty = 'ox-scheduler-timeline-empty',
}
