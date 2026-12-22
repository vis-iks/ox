import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { activityCalendarTokens } from './activity-calendar-tokens';

/** The CSS of `ox-activity-calendar`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-activity-calendar {
    display: flex;
    flex-direction: column;
    gap: dt('oxactivitycalendar.root.gap');
    min-width: 0;
  }
  .ox-activity-calendar-header { display: flex; align-items: center; gap: 0.25rem; }
  .ox-activity-calendar-title {
    flex: 1;
    margin: 0;
    font-size: dt('oxactivitycalendar.title.font.size');
    font-weight: dt('oxactivitycalendar.title.font.weight');
    text-transform: capitalize;
  }
  .ox-activity-calendar-weekdays,
  .ox-activity-calendar-days {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
  }
  .ox-activity-calendar-days {
    row-gap: dt('oxactivitycalendar.cell.row.gap');
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .ox-activity-calendar-weekday {
    color: dt('oxactivitycalendar.weekday.color');
    font-size: dt('oxactivitycalendar.weekday.font.size');
    font-weight: dt('oxactivitycalendar.weekday.font.weight');
    text-align: center;
    text-transform: uppercase;
  }
  .ox-activity-calendar-cell {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    height: dt('oxactivitycalendar.cell.height');
  }
  .ox-activity-calendar-join-previous::before,
  .ox-activity-calendar-join-next::before {
    content: '';
    position: absolute;
    top: 50%;
    left: 0;
    right: 0;
    height: dt('oxactivitycalendar.date.size');
    transform: translateY(-50%);
    background: dt('oxactivitycalendar.run.background');
  }
  .ox-activity-calendar-join-previous:not(.ox-activity-calendar-join-next)::before { right: 50%; }
  .ox-activity-calendar-join-next:not(.ox-activity-calendar-join-previous)::before { left: 50%; }
  .ox-activity-calendar-date {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: dt('oxactivitycalendar.date.size');
    height: dt('oxactivitycalendar.date.size');
    border-radius: 50%;
    font-size: dt('oxactivitycalendar.date.font.size');
    font-variant-numeric: tabular-nums;
  }
  .ox-activity-calendar-marked .ox-activity-calendar-date {
    background: dt('oxactivitycalendar.marked.background');
    color: dt('oxactivitycalendar.marked.color');
    font-weight: 600;
  }
  .ox-activity-calendar-special .ox-activity-calendar-date {
    box-shadow: inset 0 0 0 2px dt('oxactivitycalendar.special.ring.color');
    background: dt('oxactivitycalendar.special.background');
    color: dt('oxactivitycalendar.special.color');
  }
  .ox-activity-calendar-today .ox-activity-calendar-date {
    outline: 2px solid dt('oxactivitycalendar.today.outline.color');
    outline-offset: 2px;
  }
  .ox-activity-calendar-future .ox-activity-calendar-date {
    color: dt('oxactivitycalendar.future.color');
    opacity: dt('oxactivitycalendar.future.opacity');
  }
  .ox-activity-calendar-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
`;

interface Params {
  state?: string;
  today?: boolean;
  joinPrevious?: boolean;
  joinNext?: boolean;
}

const classes = {
  root: 'ox-activity-calendar p-component',
  header: 'ox-activity-calendar-header',
  title: 'ox-activity-calendar-title',
  button: 'ox-activity-calendar-button',
  grid: 'ox-activity-calendar-grid',
  weekdays: 'ox-activity-calendar-weekdays',
  weekday: 'ox-activity-calendar-weekday',
  days: 'ox-activity-calendar-days',
  cell: ({ state, today, joinPrevious, joinNext }: Params) => [
    'ox-activity-calendar-cell',
    {
      'ox-activity-calendar-marked': state === 'marked',
      'ox-activity-calendar-special': state === 'special',
      'ox-activity-calendar-future': state === 'future',
      'ox-activity-calendar-blank': state === 'blank',
      'ox-activity-calendar-today': today,
      'ox-activity-calendar-join-previous': joinPrevious,
      'ox-activity-calendar-join-next': joinNext,
    },
  ],
  date: 'ox-activity-calendar-date',
  spoken: 'ox-activity-calendar-hidden',
};

@Injectable()
export class ActivityCalendarStyle extends OxStyle {
  override name = 'oxactivitycalendar';
  override tokens = activityCalendarTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum ActivityCalendarClasses {
  root = 'ox-activity-calendar',
  header = 'ox-activity-calendar-header',
  title = 'ox-activity-calendar-title',
  button = 'ox-activity-calendar-button',
  grid = 'ox-activity-calendar-grid',
  weekdays = 'ox-activity-calendar-weekdays',
  weekday = 'ox-activity-calendar-weekday',
  days = 'ox-activity-calendar-days',
  cell = 'ox-activity-calendar-cell',
  date = 'ox-activity-calendar-date',
  spoken = 'ox-activity-calendar-hidden',
}
