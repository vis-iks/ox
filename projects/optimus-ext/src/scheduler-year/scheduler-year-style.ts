import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { schedulerYearTokens } from './scheduler-year-tokens';

/** The CSS of `ox-scheduler-year`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-scheduler-year { position: relative; display: block; height: 100%; overflow: auto; }
  .ox-scheduler-year-body {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(dt('oxscheduleryear.month.minWidth'), 1fr));
    gap: 1.25rem 1.5rem;
    padding: 1rem;
  }
  .ox-scheduler-year-month { min-width: 0; }
  .ox-scheduler-year-name {
    display: inline-block;
    margin: 0 0 0.375rem 0.25rem;
    font-size: dt('oxscheduleryear.name.fontSize');
    font-weight: 600;
    color: dt('oxscheduleryear.name.color');
    text-decoration: none;
    text-transform: capitalize;
  }
  a.ox-scheduler-year-name:hover { color: dt('oxscheduleryear.name.hoverColor'); }
  .ox-scheduler-year-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 2px; }
  .ox-scheduler-year-weekday { font-size: 0.6875rem; text-align: center; color: dt('oxscheduleryear.weekday.color'); text-transform: uppercase; }
  .ox-scheduler-year-day {
    display: flex;
    align-items: center;
    justify-content: center;
    height: dt('oxscheduleryear.day.size');
    border-radius: dt('oxscheduleryear.day.borderRadius');
    font-size: 0.75rem;
    font-variant-numeric: tabular-nums;
    color: dt('oxscheduleryear.day.color');
    text-decoration: none;
  }
  .ox-scheduler-year-level-1 { background: color-mix(in srgb, dt('oxscheduleryear.day.tintColor') dt('oxscheduleryear.level.one'), transparent); }
  .ox-scheduler-year-level-2 { background: color-mix(in srgb, dt('oxscheduleryear.day.tintColor') dt('oxscheduleryear.level.two'), transparent); }
  .ox-scheduler-year-level-3 { background: color-mix(in srgb, dt('oxscheduleryear.day.tintColor') dt('oxscheduleryear.level.three'), transparent); }
  .ox-scheduler-year-level-4 { background: color-mix(in srgb, dt('oxscheduleryear.day.tintColor') dt('oxscheduleryear.level.four'), transparent); font-weight: 600; }
  .ox-scheduler-year-day-today { box-shadow: inset 0 0 0 1.5px dt('oxscheduleryear.day.todayColor'); font-weight: 700; }
  .ox-scheduler-year-day-outside { visibility: hidden; }
  a.ox-scheduler-year-day:hover { box-shadow: inset 0 0 0 1px dt('oxscheduleryear.day.hoverBorderColor'); }
  a.ox-scheduler-year-day:focus-visible { outline: 2px solid dt('oxscheduleryear.day.todayColor'); outline-offset: 1px; }
`;

const classes = {
  root: 'ox-scheduler-year p-component',
  body: 'ox-scheduler-year-body',
  month: 'ox-scheduler-year-month',
  name: 'ox-scheduler-year-name',
  grid: 'ox-scheduler-year-grid',
  weekday: 'ox-scheduler-year-weekday',
  day: ({ day }: { day: { level: number; today: boolean; outside: boolean } }) => [
    'ox-scheduler-year-day',
    day.level > 0 ? `ox-scheduler-year-level-${day.level}` : '',
    { 'ox-scheduler-year-day-today': day.today, 'ox-scheduler-year-day-outside': day.outside },
  ],
};

@Injectable()
export class SchedulerYearStyle extends OxStyle {
  override name = 'oxscheduleryear';
  override tokens = schedulerYearTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum SchedulerYearClasses {
  root = 'ox-scheduler-year',
  body = 'ox-scheduler-year-body',
  month = 'ox-scheduler-year-month',
  name = 'ox-scheduler-year-name',
  grid = 'ox-scheduler-year-grid',
  weekday = 'ox-scheduler-year-weekday',
  day = 'ox-scheduler-year-day',
}
