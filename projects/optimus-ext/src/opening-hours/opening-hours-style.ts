import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { openingHoursTokens } from './opening-hours-tokens';

/** The CSS of `ox-opening-hours`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-opening-hours { display: grid; justify-items: start; gap: dt('oxopeninghours.gap'); min-width: 0; }
  .ox-opening-hours-summary { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0 dt('oxopeninghours.summary.gap'); min-width: 0; text-align: start; }
  /* The words line up with what is above and below; the room around them is for the pointer. */
  button.ox-opening-hours-summary {
    margin: calc(-1 * 0.25rem) calc(-1 * 0.5rem);
    padding: dt('oxopeninghours.summary.padding');
    border: 0;
    border-radius: dt('oxopeninghours.summary.border.radius');
    background: none;
    color: inherit;
    font: inherit;
    cursor: pointer;
    outline-color: transparent;
    transition: background dt('oxopeninghours.transition.duration');
  }
  button.ox-opening-hours-summary:hover { background: dt('oxopeninghours.summary.hover.background'); color: dt('oxopeninghours.summary.hover.color'); }
  button.ox-opening-hours-summary:focus-visible {
    box-shadow: dt('oxopeninghours.summary.focus.ring.shadow');
    outline: dt('oxopeninghours.summary.focus.ring.width') dt('oxopeninghours.summary.focus.ring.style') dt('oxopeninghours.summary.focus.ring.color');
    outline-offset: dt('oxopeninghours.summary.focus.ring.offset');
  }
  .ox-opening-hours-state { color: dt('oxopeninghours.state.closed.color'); font-weight: dt('oxopeninghours.state.font.weight'); }
  .ox-opening-hours-state-open { color: dt('oxopeninghours.state.open.color'); }
  .ox-opening-hours-state-soon { color: dt('oxopeninghours.state.soon.color'); }
  .ox-opening-hours-detail { color: dt('oxopeninghours.detail.color'); }
  .ox-opening-hours-icon { flex: none; width: dt('oxopeninghours.icon.size'); height: dt('oxopeninghours.icon.size'); color: dt('oxopeninghours.icon.color'); transition: transform dt('oxopeninghours.transition.duration'); }
  .ox-opening-hours-icon-open { transform: rotate(180deg); }
  .ox-opening-hours-week { display: grid; grid-template-columns: auto auto; gap: dt('oxopeninghours.week.gap'); margin: 0; font-size: dt('oxopeninghours.week.font.size'); }
  .ox-opening-hours-day { grid-column: 1; margin: 0; color: dt('oxopeninghours.day.color'); }
  .ox-opening-hours-time { grid-column: 2; margin: 0; color: dt('oxopeninghours.day.color'); font-variant-numeric: tabular-nums; }
  .ox-opening-hours-today { color: dt('oxopeninghours.day.today.color'); font-weight: dt('oxopeninghours.day.today.font.weight'); }
  .ox-opening-hours-time span { display: block; }
  @media (prefers-reduced-motion: reduce) { button.ox-opening-hours-summary, .ox-opening-hours-icon { transition: none; } }
`;

interface Params {
  open?: boolean;
  soon?: boolean;
  today?: boolean;
}

const classes = {
  root: 'ox-opening-hours p-component',
  summary: 'ox-opening-hours-summary',
  state: ({ open, soon }: Params) => ['ox-opening-hours-state', { 'ox-opening-hours-state-soon': soon, 'ox-opening-hours-state-open': open && !soon }],
  detail: 'ox-opening-hours-detail',
  icon: ({ open }: Params) => ['ox-opening-hours-icon', { 'ox-opening-hours-icon-open': open }],
  week: 'ox-opening-hours-week',
  day: ({ today }: Params) => ['ox-opening-hours-day', { 'ox-opening-hours-today': today }],
  time: ({ today }: Params) => ['ox-opening-hours-time', { 'ox-opening-hours-today': today }],
};

@Injectable()
export class OpeningHoursStyle extends OxStyle {
  override name = 'oxopeninghours';
  override tokens = openingHoursTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum OpeningHoursClasses {
  root = 'ox-opening-hours',
  summary = 'ox-opening-hours-summary',
  state = 'ox-opening-hours-state',
  detail = 'ox-opening-hours-detail',
  icon = 'ox-opening-hours-icon',
  week = 'ox-opening-hours-week',
  day = 'ox-opening-hours-day',
  time = 'ox-opening-hours-time',
}
