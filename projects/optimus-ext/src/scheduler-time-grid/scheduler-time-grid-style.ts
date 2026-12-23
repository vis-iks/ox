import { Injectable } from '@angular/core';
import { schedulerEventStyle } from 'optimus-ext/scheduler';
import { OxStyle } from 'optimus-ext/theme';
import { schedulerTimeGridTokens } from './scheduler-time-grid-tokens';

/** The CSS of `ox-scheduler-time-grid`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style =
  schedulerEventStyle('oxschedulertimegrid') +
  `
  .ox-scheduler-time-grid { display: flex; flex-direction: column; min-height: 0; height: 100%; }
  .ox-scheduler-time-grid-body { display: flex; flex-direction: column; min-height: 0; height: 100%; container: ox-scheduler-time-grid / inline-size; }
  .ox-scheduler-time-grid-head,
  .ox-scheduler-time-grid-all-day,
  .ox-scheduler-time-grid-grid { display: grid; grid-template-columns: var(--ox-columns); }
  .ox-scheduler-time-grid-head,
  .ox-scheduler-time-grid-all-day { flex: none; overflow-y: hidden; scrollbar-gutter: stable; }
  .ox-scheduler-time-grid-head { border-bottom: 1px solid dt('oxschedulertimegrid.borderColor'); }
  .ox-scheduler-time-grid-day-head {
    display: flex;
    align-items: baseline;
    justify-content: center;
    gap: 0.375rem;
    padding: dt('oxschedulertimegrid.head.padding');
    color: dt('oxschedulertimegrid.head.color');
    text-decoration: none;
    border-left: 1px solid dt('oxschedulertimegrid.borderColor');
  }
  a.ox-scheduler-time-grid-day-head:hover .ox-scheduler-time-grid-day-number { background: dt('oxschedulertimegrid.dayNumber.hoverBackground'); }
  .ox-scheduler-time-grid-day-head-today { color: dt('oxschedulertimegrid.head.todayColor'); }
  .ox-scheduler-time-grid-day-head-today .ox-scheduler-time-grid-day-number { background: dt('oxschedulertimegrid.dayNumber.todayBackground'); color: dt('oxschedulertimegrid.dayNumber.todayColor'); }
  .ox-scheduler-time-grid-weekday { font-size: dt('oxschedulertimegrid.weekday.fontSize'); text-transform: uppercase; letter-spacing: 0.04em; }
  .ox-scheduler-time-grid-day-number {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: dt('oxschedulertimegrid.dayNumber.size');
    height: dt('oxschedulertimegrid.dayNumber.size');
    border-radius: 999px;
    font-size: dt('oxschedulertimegrid.dayNumber.fontSize');
    font-weight: 600;
    color: dt('oxschedulertimegrid.dayNumber.color');
  }
  .ox-scheduler-time-grid-resource-head {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0;
    min-width: 0;
    padding: dt('oxschedulertimegrid.head.padding');
    padding-inline: 0.25rem;
    border-left: 1px solid dt('oxschedulertimegrid.borderColor');
  }
  .ox-scheduler-time-grid-resource-name {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-weight: 600;
    color: dt('oxschedulertimegrid.resource.color');
  }
  .ox-scheduler-time-grid-resource-meta { font-size: dt('oxschedulertimegrid.resource.metaFontSize'); color: dt('oxschedulertimegrid.resource.metaColor'); }
  .ox-scheduler-time-grid-all-day { border-bottom: 1px solid dt('oxschedulertimegrid.borderColor'); }
  .ox-scheduler-time-grid-all-day-label {
    align-self: center;
    padding-right: 0.5rem;
    font-size: dt('oxschedulertimegrid.allDay.labelFontSize');
    color: dt('oxschedulertimegrid.allDay.labelColor');
    text-align: right;
  }
  .ox-scheduler-time-grid-all-day-cell { display: flex; flex-direction: column; gap: 2px; padding: 3px 2px; min-height: 1.5rem; border-left: 1px solid dt('oxschedulertimegrid.borderColor'); }
  .ox-scheduler-time-grid-chip {
    display: block;
    padding: 1px 0.375rem;
    font-size: dt('oxschedulertimegrid.event.fontSize');
    font-weight: 500;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  .ox-scheduler-time-grid-scroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; scrollbar-gutter: stable; }
  .ox-scheduler-time-grid-grid { position: relative; height: calc(var(--ox-hour) * 24); }
  .ox-scheduler-time-grid-hours { position: relative; }
  .ox-scheduler-time-grid-hour {
    position: absolute;
    right: 0.5rem;
    transform: translateY(-50%);
    font-size: dt('oxschedulertimegrid.hour.fontSize');
    color: dt('oxschedulertimegrid.hour.color');
    font-variant-numeric: tabular-nums;
  }
  .ox-scheduler-time-grid-column {
    --ox-off: dt('oxschedulertimegrid.column.offHoursBackground');
    position: relative;
    border-left: 1px solid dt('oxschedulertimegrid.borderColor');
    cursor: cell;
    background-image:
      linear-gradient(to bottom, dt('oxschedulertimegrid.borderColor') 1px, transparent 1px),
      linear-gradient(to bottom, dt('oxschedulertimegrid.column.halfHourColor') 1px, transparent 1px);
    background-size: 100% var(--ox-hour), 100% calc(var(--ox-hour) / 2);
  }
  .ox-scheduler-time-grid-dense .ox-scheduler-time-grid-column {
    background-image: linear-gradient(to bottom, dt('oxschedulertimegrid.borderColor') 1px, transparent 1px);
    background-size: 100% var(--ox-hour);
  }
  .ox-scheduler-time-grid-column-today { background-color: dt('oxschedulertimegrid.column.todayBackground'); }
  .ox-scheduler-time-grid-column::before {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(
      to bottom,
      var(--ox-off) calc(var(--ox-hour) * var(--ox-work-start)),
      transparent calc(var(--ox-hour) * var(--ox-work-start)),
      transparent calc(var(--ox-hour) * var(--ox-work-end)),
      var(--ox-off) calc(var(--ox-hour) * var(--ox-work-end))
    );
    pointer-events: none;
  }
  .ox-scheduler-time-grid-column-weekend::before { background: var(--ox-off); }
  .ox-scheduler-time-grid-event {
    position: absolute;
    display: flex;
    flex-direction: column;
    gap: 1px;
    padding: 2px 0.375rem;
    font-size: dt('oxschedulertimegrid.event.fontSize');
    line-height: 1.25;
    z-index: 1;
    box-shadow: 0 0 0 1px dt('oxschedulertimegrid.event.background');
    container-type: inline-size;
    touch-action: none;
    user-select: none;
  }
  .ox-scheduler-time-grid-event-tiny { padding-block: 0; line-height: 1.1; }
  .ox-scheduler-time-grid-event-compact { flex-direction: row; align-items: baseline; gap: 0.375rem; white-space: nowrap; }
  .ox-scheduler-time-grid-event-compact .ox-scheduler-time-grid-event-time { flex: 1 1 0; min-width: 0; }
  .ox-scheduler-time-grid-event-title { display: flex; align-items: flex-start; gap: 0.25rem; min-width: 0; font-weight: 600; }
  .ox-scheduler-time-grid-event-title .ox-scheduler-time-grid-icon { margin: 1px 0 0; }
  .ox-scheduler-time-grid-event-text { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  .ox-scheduler-time-grid-event-time,
  .ox-scheduler-time-grid-event-where { opacity: 0.85; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ox-scheduler-time-grid-icon { display: inline-flex; margin-right: 0.25rem; vertical-align: -2px; opacity: 0.85; line-height: 1; }
  /* As tall as the event's text; the icon font sets 1rem on the icon itself. */
  .ox-scheduler-time-grid-icon > .pi { font-size: inherit; }
  .ox-scheduler-time-grid-event-dragging { z-index: 3; outline: 1px solid dt('oxschedulertimegrid.dragOutlineColor'); outline-offset: -1px; cursor: grabbing; }
  .ox-scheduler-time-grid-resize { position: absolute; inset: auto 0 0; height: 6px; cursor: ns-resize; }
  .ox-scheduler-time-grid-event-background {
    z-index: 0;
    background: color-mix(in srgb, var(--hue) dt('oxschedulertimegrid.backdrop.tint'), dt('oxschedulertimegrid.event.background'));
    border-left: 0;
    box-shadow: none;
    color: dt('oxschedulertimegrid.backdrop.color');
    flex-direction: row;
    align-items: baseline;
    gap: 0.375rem;
    white-space: nowrap;
  }
  .ox-scheduler-time-grid-event-background .ox-scheduler-time-grid-event-title { font-weight: 500; }
  .ox-scheduler-time-grid-event-background .ox-scheduler-time-grid-event-time { flex: 1 1 0; min-width: 0; }
  .ox-scheduler-time-grid-event-background .ox-scheduler-time-grid-event-where { display: none; }
  .ox-scheduler-time-grid-event.ox-scheduler-time-grid-event-background:hover { background: color-mix(in srgb, var(--hue) dt('oxschedulertimegrid.backdrop.hoverTint'), dt('oxschedulertimegrid.event.background')); }
  .ox-scheduler-time-grid-event.ox-scheduler-time-grid-event-background.ox-scheduler-event-open {
    background: color-mix(in srgb, var(--hue) dt('oxschedulertimegrid.backdrop.openTint'), dt('oxschedulertimegrid.event.background'));
    color: dt('oxschedulertimegrid.backdrop.openColor');
    outline: 1px solid var(--hue);
    outline-offset: -1px;
  }
  .ox-scheduler-time-grid-now { position: absolute; left: -1px; right: 0; height: 2px; background: dt('oxschedulertimegrid.now.color'); z-index: 2; pointer-events: none; }
  .ox-scheduler-time-grid-now::before { content: ''; position: absolute; left: -5px; top: -4px; width: 10px; height: 10px; border-radius: 50%; background: dt('oxschedulertimegrid.now.color'); }
  @container ox-scheduler-time-grid (max-width: 40rem) {
    .ox-scheduler-time-grid-day-head:not(.ox-scheduler-time-grid-resource-head) { flex-direction: column; align-items: center; gap: 0.125rem; padding: 0.375rem 0; }
    .ox-scheduler-time-grid-weekday { font-size: 0.625rem; letter-spacing: 0; }
    .ox-scheduler-time-grid-day-number { min-width: 1.5rem; height: 1.5rem; font-size: 0.875rem; }
  }
  @container (max-width: 5.5rem) {
    .ox-scheduler-time-grid-event-time,
    .ox-scheduler-time-grid-event-where { display: none; }
  }
  @container (max-width: 2.75rem) {
    .ox-scheduler-time-grid-event-title { visibility: hidden; }
  }
`;

const classes = {
  root: 'ox-scheduler-time-grid p-component',
  body: ({ dense }: { dense: boolean }) => ['ox-scheduler-time-grid-body', { 'ox-scheduler-time-grid-dense': dense }],
  head: 'ox-scheduler-time-grid-head',
  gutter: 'ox-scheduler-time-grid-gutter',
  dayHead: ({ today }: { today: boolean }) => ['ox-scheduler-time-grid-day-head', { 'ox-scheduler-time-grid-day-head-today': today }],
  weekday: 'ox-scheduler-time-grid-weekday',
  dayNumber: 'ox-scheduler-time-grid-day-number',
  resourceHead: 'ox-scheduler-time-grid-day-head ox-scheduler-time-grid-resource-head',
  resourceName: 'ox-scheduler-time-grid-resource-name',
  resourceMeta: 'ox-scheduler-time-grid-resource-meta',
  allDay: 'ox-scheduler-time-grid-all-day',
  allDayLabel: 'ox-scheduler-time-grid-gutter ox-scheduler-time-grid-all-day-label',
  allDayCell: 'ox-scheduler-time-grid-all-day-cell',
  chip: ({ open }: { open: boolean }) => ['ox-scheduler-time-grid-chip ox-scheduler-event', { 'ox-scheduler-event-open': open }],
  scroll: 'ox-scheduler-time-grid-scroll',
  grid: 'ox-scheduler-time-grid-grid',
  hours: 'ox-scheduler-time-grid-gutter ox-scheduler-time-grid-hours',
  hour: 'ox-scheduler-time-grid-hour',
  column: ({ today, weekend }: { today: boolean; weekend: boolean }) => [
    'ox-scheduler-time-grid-column',
    { 'ox-scheduler-time-grid-column-today': today, 'ox-scheduler-time-grid-column-weekend': weekend },
  ],
  event: ({ block, open, dragging }: { block: { compact: boolean; tiny: boolean; background: boolean }; open: boolean; dragging: boolean }) => [
    'ox-scheduler-time-grid-event ox-scheduler-event',
    {
      'ox-scheduler-time-grid-event-compact': block.compact,
      'ox-scheduler-time-grid-event-tiny': block.tiny,
      'ox-scheduler-time-grid-event-background': block.background,
      'ox-scheduler-event-open': open,
      'ox-scheduler-time-grid-event-dragging': dragging,
    },
  ],
  eventTitle: 'ox-scheduler-time-grid-event-title',
  eventText: 'ox-scheduler-time-grid-event-text',
  eventTime: 'ox-scheduler-time-grid-event-time',
  eventWhere: 'ox-scheduler-time-grid-event-where',
  icon: 'ox-scheduler-time-grid-icon',
  resize: 'ox-scheduler-time-grid-resize',
  now: 'ox-scheduler-time-grid-now',
};

@Injectable()
export class SchedulerTimeGridStyle extends OxStyle {
  override name = 'oxschedulertimegrid';
  override tokens = schedulerTimeGridTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum SchedulerTimeGridClasses {
  root = 'ox-scheduler-time-grid',
  body = 'ox-scheduler-time-grid-body',
  head = 'ox-scheduler-time-grid-head',
  gutter = 'ox-scheduler-time-grid-gutter',
  dayHead = 'ox-scheduler-time-grid-day-head',
  weekday = 'ox-scheduler-time-grid-weekday',
  dayNumber = 'ox-scheduler-time-grid-day-number',
  resourceHead = 'ox-scheduler-time-grid-resource-head',
  resourceName = 'ox-scheduler-time-grid-resource-name',
  resourceMeta = 'ox-scheduler-time-grid-resource-meta',
  allDay = 'ox-scheduler-time-grid-all-day',
  allDayLabel = 'ox-scheduler-time-grid-all-day-label',
  allDayCell = 'ox-scheduler-time-grid-all-day-cell',
  chip = 'ox-scheduler-time-grid-chip',
  scroll = 'ox-scheduler-time-grid-scroll',
  grid = 'ox-scheduler-time-grid-grid',
  hours = 'ox-scheduler-time-grid-hours',
  hour = 'ox-scheduler-time-grid-hour',
  column = 'ox-scheduler-time-grid-column',
  event = 'ox-scheduler-time-grid-event',
  eventTitle = 'ox-scheduler-time-grid-event-title',
  eventText = 'ox-scheduler-time-grid-event-text',
  eventTime = 'ox-scheduler-time-grid-event-time',
  eventWhere = 'ox-scheduler-time-grid-event-where',
  icon = 'ox-scheduler-time-grid-icon',
  resize = 'ox-scheduler-time-grid-resize',
  now = 'ox-scheduler-time-grid-now',
}
