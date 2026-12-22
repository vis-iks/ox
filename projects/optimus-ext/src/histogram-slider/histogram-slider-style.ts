import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { histogramSliderTokens } from './histogram-slider-tokens';

/** The CSS of `ox-histogram-slider`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-histogram-slider { display: block; min-width: 0; }
  .ox-histogram-slider-bars {
    display: flex;
    align-items: flex-end;
    gap: 2px;
    height: dt('oxhistogramslider.bars.height');
    /* The slider's track starts half a handle in; the bars stand over the track. */
    margin: 0.25rem calc(dt('slider.handle.width') / 2 + 2px) 0.5rem;
  }
  .ox-histogram-slider-bar {
    flex: 1;
    min-height: 4%;
    border-radius: 2px 2px 0 0;
    background: dt('oxhistogramslider.bar.background');
  }
  .ox-histogram-slider-bar-inside { background: dt('oxhistogramslider.bar.insideBackground'); }
  /* Handles straddle each end of the track; keep them and their focus rings inside the control. */
  .ox-histogram-slider .p-slider {
    margin: 0.5rem calc(dt('slider.handle.width') / 2 + 2px);
  }
  .ox-histogram-slider-labels {
    display: flex;
    justify-content: space-between;
    margin-top: 1rem;
    color: dt('oxhistogramslider.labels.color');
    font-size: dt('oxhistogramslider.labels.fontSize');
    font-variant-numeric: tabular-nums;
  }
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
