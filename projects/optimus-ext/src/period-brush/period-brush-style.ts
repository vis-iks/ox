import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { periodBrushTokens } from './period-brush-tokens';

/** The CSS of `ox-period-brush`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-periodbrush {
    display: flex;
    flex-direction: column;
    gap: dt('oxperiodbrush.gap');
  }
  .ox-periodbrush-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    min-height: 1.75rem;
  }
  .ox-periodbrush-range {
    font-size: 0.75rem;
    font-variant-numeric: tabular-nums;
  }
  .ox-periodbrush-bars {
    display: flex;
    align-items: flex-end;
    gap: 1px;
    height: dt('oxperiodbrush.bars.height');
    border-bottom: 1px solid dt('oxperiodbrush.bars.border.color');
    touch-action: none;
    cursor: ew-resize;
    user-select: none;
  }
  .ox-periodbrush-column {
    flex: 1;
    min-width: 0;
    height: 100%;
    display: flex;
    align-items: flex-end;
  }
  .ox-periodbrush-bar {
    display: block;
    width: 100%;
    background: dt('oxperiodbrush.bar.background');
    border-radius: 1px 1px 0 0;
  }
  .ox-periodbrush-column-inside .ox-periodbrush-bar { background: dt('oxperiodbrush.bar.inside.background'); }
  .ox-periodbrush-note {
    margin: 0;
    font-size: 0.75rem;
    color: dt('oxperiodbrush.note.color');
  }
  /* Handles straddle each end of the track; keep them and their focus rings inside the control. */
  .ox-periodbrush-slider {
    display: block;
    padding: 0.5rem calc(dt('slider.handle.width') / 2 + 2px);
  }
`;

const classes = {
  root: 'ox-periodbrush p-component',
  head: 'ox-periodbrush-head',
  range: 'ox-periodbrush-range',
  bars: 'ox-periodbrush-bars',
  column: ({ inside }: { inside: boolean }) => ['ox-periodbrush-column', { 'ox-periodbrush-column-inside': inside }],
  bar: 'ox-periodbrush-bar',
  slider: 'ox-periodbrush-slider',
  note: 'ox-periodbrush-note',
};

@Injectable()
export class PeriodBrushStyle extends OxStyle {
  override name = 'oxperiodbrush';
  override tokens = periodBrushTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum PeriodBrushClasses {
  root = 'ox-periodbrush',
  head = 'ox-periodbrush-head',
  range = 'ox-periodbrush-range',
  bars = 'ox-periodbrush-bars',
  column = 'ox-periodbrush-column',
  bar = 'ox-periodbrush-bar',
  slider = 'ox-periodbrush-slider',
  note = 'ox-periodbrush-note',
}
