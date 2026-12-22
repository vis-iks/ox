import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { schedulerAgendaTokens } from './scheduler-agenda-tokens';

/** The CSS of `ox-scheduler-agenda`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-scheduler-agenda { display: block; min-height: 0; overflow-y: auto; }
  .ox-scheduler-agenda-body { display: flex; flex-direction: column; max-width: dt('oxscheduleragenda.maxWidth'); padding: dt('oxscheduleragenda.padding'); }
  .ox-scheduler-agenda-past { opacity: 0.7; }
  .ox-scheduler-agenda-date {
    position: sticky;
    top: 0;
    z-index: 1;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin: 0;
    padding: dt('oxscheduleragenda.date.padding');
    border-bottom: 1px solid dt('oxscheduleragenda.borderColor');
    background: dt('oxscheduleragenda.date.background');
    color: dt('oxscheduleragenda.date.color');
  }
  .ox-scheduler-agenda-date-text { font-size: dt('oxscheduleragenda.date.fontSize'); font-weight: 600; }
  .ox-scheduler-agenda-today {
    padding: 0 0.375rem;
    border-radius: dt('oxscheduleragenda.today.borderRadius');
    background: dt('oxscheduleragenda.today.background');
    color: dt('oxscheduleragenda.today.color');
    font-size: 0.75rem;
    font-weight: 600;
  }
  .ox-scheduler-agenda-entries { margin: 0; padding: 0; list-style: none; }
  .ox-scheduler-agenda-row {
    --hue: var(--p-primary-color);
    display: grid;
    grid-template-columns: dt('oxscheduleragenda.row.timeWidth') 3px auto minmax(0, 1fr) auto;
    align-items: center;
    gap: dt('oxscheduleragenda.row.gap');
    padding: dt('oxscheduleragenda.row.padding');
    border-bottom: 1px solid dt('oxscheduleragenda.borderColor');
    color: dt('oxscheduleragenda.row.color');
    text-decoration: none;
    cursor: pointer;
  }
  .ox-scheduler-agenda-row:hover { background: dt('oxscheduleragenda.row.hoverBackground'); }
  .ox-scheduler-agenda-row-open { background: dt('oxscheduleragenda.row.openBackground'); }
  .ox-scheduler-agenda-row:focus-visible { outline: 2px solid dt('oxscheduleragenda.row.focusRingColor'); outline-offset: -2px; }
  .ox-scheduler-agenda-time {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    min-width: 0;
    color: dt('oxscheduleragenda.time.color');
    font-size: dt('oxscheduleragenda.time.fontSize');
    font-variant-numeric: tabular-nums;
  }
  .ox-scheduler-agenda-mark { align-self: stretch; border-radius: 2px; background: var(--hue); }
  .ox-scheduler-agenda-icon { display: inline-flex; color: dt('oxscheduleragenda.icon.color'); font-size: 16px; line-height: 1; }
  .ox-scheduler-agenda-main { display: flex; flex-direction: column; min-width: 0; }
  .ox-scheduler-agenda-title,
  .ox-scheduler-agenda-where,
  .ox-scheduler-agenda-time-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ox-scheduler-agenda-title { font-weight: 600; }
  .ox-scheduler-agenda-where { color: dt('oxscheduleragenda.where.color'); font-size: dt('oxscheduleragenda.where.fontSize'); }
  .ox-scheduler-agenda-people { color: dt('oxscheduleragenda.where.color'); font-size: dt('oxscheduleragenda.where.fontSize'); }
  .ox-scheduler-agenda-empty { color: dt('oxscheduleragenda.where.color'); }
  @media (max-width: 40rem) {
    .ox-scheduler-agenda-row { grid-template-columns: 4.5rem 3px minmax(0, 1fr); }
    .ox-scheduler-agenda-icon,
    .ox-scheduler-agenda-people { display: none; }
  }
`;

const classes = {
  root: 'ox-scheduler-agenda p-component',
  body: 'ox-scheduler-agenda-body',
  day: ({ past }: { past: boolean }) => ['ox-scheduler-agenda-day', { 'ox-scheduler-agenda-past': past }],
  date: 'ox-scheduler-agenda-date',
  dateText: 'ox-scheduler-agenda-date-text',
  today: 'ox-scheduler-agenda-today',
  entries: 'ox-scheduler-agenda-entries',
  row: ({ open }: { open: boolean }) => ['ox-scheduler-agenda-row', { 'ox-scheduler-agenda-row-open': open }],
  time: 'ox-scheduler-agenda-time',
  timeText: 'ox-scheduler-agenda-time-text',
  mark: 'ox-scheduler-agenda-mark',
  icon: 'ox-scheduler-agenda-icon',
  main: 'ox-scheduler-agenda-main',
  title: 'ox-scheduler-agenda-title',
  where: 'ox-scheduler-agenda-where',
  people: 'ox-scheduler-agenda-people',
  empty: 'ox-scheduler-agenda-empty',
};

@Injectable()
export class SchedulerAgendaStyle extends OxStyle {
  override name = 'oxscheduleragenda';
  override tokens = schedulerAgendaTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum SchedulerAgendaClasses {
  root = 'ox-scheduler-agenda',
  body = 'ox-scheduler-agenda-body',
  day = 'ox-scheduler-agenda-day',
  date = 'ox-scheduler-agenda-date',
  dateText = 'ox-scheduler-agenda-date-text',
  today = 'ox-scheduler-agenda-today',
  entries = 'ox-scheduler-agenda-entries',
  row = 'ox-scheduler-agenda-row',
  time = 'ox-scheduler-agenda-time',
  timeText = 'ox-scheduler-agenda-time-text',
  mark = 'ox-scheduler-agenda-mark',
  icon = 'ox-scheduler-agenda-icon',
  main = 'ox-scheduler-agenda-main',
  title = 'ox-scheduler-agenda-title',
  where = 'ox-scheduler-agenda-where',
  people = 'ox-scheduler-agenda-people',
  empty = 'ox-scheduler-agenda-empty',
}
