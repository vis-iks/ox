import { Injectable } from '@angular/core';
import { schedulerEventStyle } from 'optimus-ext/scheduler';
import { OxStyle } from 'optimus-ext/theme';
import { schedulerMonthTokens } from './scheduler-month-tokens';

/** The CSS of `ox-scheduler-month`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = schedulerEventStyle('oxschedulermonth') + `
  .ox-scheduler-month { display: block; height: 100%; min-height: 0; }
  .ox-scheduler-month-body { display: flex; flex-direction: column; height: 100%; }
  .ox-scheduler-month-weekdays {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    border-bottom: 1px solid dt('oxschedulermonth.borderColor');
  }
  .ox-scheduler-month-weekday {
    padding: dt('oxschedulermonth.weekday.padding');
    font-size: dt('oxschedulermonth.weekday.fontSize');
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: dt('oxschedulermonth.weekday.color');
  }
  .ox-scheduler-month-days {
    flex: 1 1 auto;
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    grid-template-rows: repeat(6, minmax(dt('oxschedulermonth.cell.minHeight'), 1fr));
    min-height: 0;
    overflow-y: auto;
  }
  .ox-scheduler-month-cell {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
    padding: dt('oxschedulermonth.cell.padding');
    border-right: 1px solid dt('oxschedulermonth.borderColor');
    border-bottom: 1px solid dt('oxschedulermonth.borderColor');
    cursor: cell;
  }
  .ox-scheduler-month-cell:nth-child(7n) { border-right: 0; }
  .ox-scheduler-month-cell-outside { background: dt('oxschedulermonth.cell.outsideBackground'); }
  .ox-scheduler-month-cell-outside .ox-scheduler-month-number { color: dt('oxschedulermonth.number.mutedColor'); font-weight: 400; }
  .ox-scheduler-month-cell-today .ox-scheduler-month-number { background: dt('oxschedulermonth.number.todayBackground'); color: dt('oxschedulermonth.number.todayColor'); }
  .ox-scheduler-month-number {
    align-self: flex-start;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 1.5rem;
    height: 1.5rem;
    padding: 0 0.25rem;
    border-radius: 999px;
    font-size: dt('oxschedulermonth.number.fontSize');
    font-weight: 600;
    color: dt('oxschedulermonth.number.color');
    text-decoration: none;
  }
  a.ox-scheduler-month-number:hover { background: dt('oxschedulermonth.hoverBackground'); }
  .ox-scheduler-month-event {
    --hue: var(--p-primary-color);
    display: flex;
    align-items: center;
    gap: 0.25rem;
    min-width: 0;
    padding: 1px 0.25rem;
    border-radius: 3px;
    font-size: dt('oxschedulermonth.event.fontSize');
    text-decoration: none;
    white-space: nowrap;
  }
  .ox-scheduler-month-event:not(.ox-scheduler-event) { color: dt('oxschedulermonth.event.plainColor'); }
  .ox-scheduler-month-event:not(.ox-scheduler-event):hover { background: dt('oxschedulermonth.hoverBackground'); }
  .ox-scheduler-month-event:not(.ox-scheduler-event):focus-visible { outline: 2px solid var(--hue); outline-offset: 1px; }
  .ox-scheduler-month-event-open:not(.ox-scheduler-event) { background: color-mix(in srgb, var(--hue) 20%, transparent); }
  .ox-scheduler-month-icon { display: inline-flex; flex: none; color: var(--hue); font-size: 13px; line-height: 1; }
  /* The icon font sets 1rem on the icon itself. */
  .ox-scheduler-month-icon > .pi { font-size: inherit; }
  .ox-scheduler-event .ox-scheduler-month-icon { color: inherit; }
  .ox-scheduler-month-time { flex: none; color: dt('oxschedulermonth.time.color'); font-variant-numeric: tabular-nums; }
  .ox-scheduler-month-title { overflow: hidden; text-overflow: ellipsis; }
  .ox-scheduler-month-more {
    padding: 0 0.25rem;
    font-size: dt('oxschedulermonth.event.fontSize');
    font-weight: 600;
    color: dt('oxschedulermonth.time.color');
    text-decoration: none;
  }
  a.ox-scheduler-month-more:hover { color: dt('oxschedulermonth.number.color'); }
`;

const classes = {
  root: 'ox-scheduler-month p-component',
  body: 'ox-scheduler-month-body',
  weekdays: 'ox-scheduler-month-weekdays',
  weekday: 'ox-scheduler-month-weekday',
  days: 'ox-scheduler-month-days',
  cell: ({ cell }: { cell: { inMonth: boolean; today: boolean } }) => ['ox-scheduler-month-cell', { 'ox-scheduler-month-cell-outside': !cell.inMonth, 'ox-scheduler-month-cell-today': cell.today }],
  number: 'ox-scheduler-month-number',
  event: ({ allDay, open }: { allDay: boolean; open: boolean }) => ['ox-scheduler-month-event', { 'ox-scheduler-event': allDay, 'ox-scheduler-event-open': allDay && open, 'ox-scheduler-month-event-open': open }],
  icon: 'ox-scheduler-month-icon',
  time: 'ox-scheduler-month-time',
  title: 'ox-scheduler-month-title',
  more: 'ox-scheduler-month-more',
};

@Injectable()
export class SchedulerMonthStyle extends OxStyle {
  override name = 'oxschedulermonth';
  override tokens = schedulerMonthTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum SchedulerMonthClasses {
  root = 'ox-scheduler-month',
  body = 'ox-scheduler-month-body',
  weekdays = 'ox-scheduler-month-weekdays',
  weekday = 'ox-scheduler-month-weekday',
  days = 'ox-scheduler-month-days',
  cell = 'ox-scheduler-month-cell',
  number = 'ox-scheduler-month-number',
  event = 'ox-scheduler-month-event',
  icon = 'ox-scheduler-month-icon',
  time = 'ox-scheduler-month-time',
  title = 'ox-scheduler-month-title',
  more = 'ox-scheduler-month-more',
}
