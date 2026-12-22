import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { timeRangeTokens } from './time-range-tokens';

/** The CSS of `ox-time-range`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-time-range {
    display: inline-flex;
    align-items: center;
    gap: dt('oxtimerange.root.gap');
    min-width: 0;
  }
  .ox-time-range-trigger { min-width: 0; }
  .ox-time-range-zone,
  .ox-time-range-note {
    color: dt('oxtimerange.zone.color');
    font-size: dt('oxtimerange.zone.font.size');
    white-space: nowrap;
  }
  .ox-time-range-panel {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: dt('oxtimerange.panel.gap');
    max-width: min(dt('oxtimerange.panel.max.width'), calc(100vw - 2rem));
  }
  .ox-time-range-presets {
    display: flex;
    flex-direction: column;
    gap: dt('oxtimerange.presets.gap');
    margin: 0;
    padding: dt('oxtimerange.presets.padding');
    border-right: 1px solid dt('oxtimerange.presets.border.color');
    list-style: none;
  }
  .ox-time-range-presets .p-button { width: 100%; justify-content: flex-start; }
  .ox-time-range-custom {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    min-width: 0;
  }
  .ox-time-range-heading { font-size: dt('oxtimerange.heading.font.size'); }
  .ox-time-range-row {
    display: grid;
    grid-template-columns: dt('oxtimerange.row.label.width') minmax(8.5rem, 1fr) minmax(7rem, 8rem);
    align-items: center;
    gap: dt('oxtimerange.row.gap');
    font-size: dt('oxtimerange.row.font.size');
  }
  .ox-time-range-actions { display: flex; justify-content: flex-end; }
  @media (max-width: 40rem) {
    .ox-time-range-zone { display: none; }
    .ox-time-range-panel { grid-template-columns: minmax(0, 1fr); }
    .ox-time-range-presets {
      flex-direction: row;
      flex-wrap: wrap;
      padding: 0 0 0.5rem;
      border-right: 0;
      border-bottom: 1px solid dt('oxtimerange.presets.border.color');
    }
    .ox-time-range-row { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
    .ox-time-range-row label { grid-column: 1 / -1; }
  }
`;

const classes = {
  root: 'ox-time-range p-component',
  trigger: 'ox-time-range-trigger',
  zone: 'ox-time-range-zone',
  panel: 'ox-time-range-panel',
  presets: 'ox-time-range-presets',
  custom: 'ox-time-range-custom',
  heading: 'ox-time-range-heading',
  row: 'ox-time-range-row',
  note: 'ox-time-range-note',
  actions: 'ox-time-range-actions',
};

@Injectable()
export class TimeRangeStyle extends OxStyle {
  override name = 'oxtimerange';
  override tokens = timeRangeTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum TimeRangeClasses {
  root = 'ox-time-range',
  trigger = 'ox-time-range-trigger',
  zone = 'ox-time-range-zone',
  panel = 'ox-time-range-panel',
  presets = 'ox-time-range-presets',
  custom = 'ox-time-range-custom',
  heading = 'ox-time-range-heading',
  row = 'ox-time-range-row',
  note = 'ox-time-range-note',
  actions = 'ox-time-range-actions',
}
