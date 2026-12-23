import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { histogramSliderTokens } from './histogram-slider-tokens';

/** The CSS of `ox-histogram-slider`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-histogram-slider { display: block; min-width: 0; }
  /* The track ends half a handle in, so a handle at either end stays inside the control; the bars stand on the track. */
  .ox-histogram-slider-bars,
  .ox-histogram-slider .p-slider { margin: 0 calc(dt('slider.handle.width') / 2); }
  .ox-histogram-slider-bars {
    display: flex;
    align-items: flex-end;
    gap: dt('oxhistogramslider.bars.gap');
    height: dt('oxhistogramslider.bars.height');
  }
  .ox-histogram-slider-bar {
    flex: 1;
    min-height: 2px;
    border-start-start-radius: dt('oxhistogramslider.bar.borderRadius');
    border-start-end-radius: dt('oxhistogramslider.bar.borderRadius');
    background: dt('oxhistogramslider.bar.background');
    transition: background dt('oxhistogramslider.transitionDuration');
  }
  .ox-histogram-slider-bar-inside { background: dt('oxhistogramslider.bar.insideBackground'); }
  /* Without bars the top half of the handles needs the room. */
  .ox-histogram-slider > p-slider:first-child .p-slider { margin-top: calc(dt('slider.handle.height') / 2); }
  .ox-histogram-slider p-slider:last-child .p-slider { margin-bottom: calc(dt('slider.handle.height') / 2); }
  /* A short number is centred under the handle at its end, a long one starts at the handle's edge. */
  .ox-histogram-slider-labels {
    display: flex;
    justify-content: space-between;
    margin-top: calc(dt('slider.handle.height') / 2 + 0.25rem);
    color: dt('oxhistogramslider.labels.color');
    font-size: dt('oxhistogramslider.labels.fontSize');
    font-variant-numeric: tabular-nums;
  }
  .ox-histogram-slider-labels > * { min-width: dt('slider.handle.width'); text-align: center; }
`;

const classes = {
  root: 'ox-histogram-slider p-component',
  bars: 'ox-histogram-slider-bars',
  bar: ({ inside }: { inside?: boolean }) => ['ox-histogram-slider-bar', { 'ox-histogram-slider-bar-inside': inside }],
  slider: 'ox-histogram-slider-slider',
  labels: 'ox-histogram-slider-labels',
};

@Injectable()
export class HistogramSliderStyle extends OxStyle {
  override name = 'oxhistogramslider';
  override tokens = histogramSliderTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum HistogramSliderClasses {
  root = 'ox-histogram-slider',
  bars = 'ox-histogram-slider-bars',
  bar = 'ox-histogram-slider-bar',
  slider = 'ox-histogram-slider-slider',
  labels = 'ox-histogram-slider-labels',
}
