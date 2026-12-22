import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { dateScrubberTokens } from './date-scrubber-tokens';

/** The CSS of `ox-date-scrubber`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-date-scrubber {
    display: block;
    width: dt('oxdatescrubber.root.width');
    min-height: 0;
    user-select: none;
  }
  .ox-date-scrubber-rail {
    position: relative;
    height: calc(100% - 2 * dt('oxdatescrubber.root.gap'));
    margin: dt('oxdatescrubber.root.gap') 0;
    cursor: pointer;
    touch-action: none;
  }
  .ox-date-scrubber-rail:focus-visible {
    outline: dt('oxdatescrubber.focus.ring.width') solid dt('oxdatescrubber.focus.ring.color');
    outline-offset: dt('oxdatescrubber.focus.ring.offset');
    border-radius: dt('oxdatescrubber.focus.ring.border.radius');
  }
  .ox-date-scrubber-dot {
    position: absolute;
    right: dt('oxdatescrubber.dot.offset');
    width: dt('oxdatescrubber.dot.size');
    height: dt('oxdatescrubber.dot.size');
    border-radius: 50%;
    background: dt('oxdatescrubber.dot.color');
    opacity: dt('oxdatescrubber.dot.opacity');
    transform: translateY(-50%);
  }
  .ox-date-scrubber-year {
    position: absolute;
    right: dt('oxdatescrubber.year.offset');
    color: dt('oxdatescrubber.year.color');
    font-size: dt('oxdatescrubber.year.font.size');
    font-variant-numeric: tabular-nums;
    transform: translateY(-50%);
  }
  /* Over the dots' column only, so it never strikes through a year. */
  .ox-date-scrubber-now {
    position: absolute;
    right: 0;
    width: dt('oxdatescrubber.now.width');
    height: dt('oxdatescrubber.now.height');
    border-radius: 1px;
    background: dt('oxdatescrubber.now.color');
    transform: translateY(-50%);
  }
  .ox-date-scrubber-bubble {
    position: absolute;
    right: 0;
    z-index: 1;
    padding: dt('oxdatescrubber.bubble.padding');
    border-radius: dt('oxdatescrubber.bubble.border.radius');
    background: dt('oxdatescrubber.bubble.background');
    color: dt('oxdatescrubber.bubble.color');
    font-size: dt('oxdatescrubber.bubble.font.size');
    white-space: nowrap;
    transform: translateY(-50%);
    pointer-events: none;
  }
`;

const classes = {
  root: 'ox-date-scrubber p-component',
  rail: 'ox-date-scrubber-rail',
  dot: 'ox-date-scrubber-dot',
  year: 'ox-date-scrubber-year',
  now: 'ox-date-scrubber-now',
  bubble: 'ox-date-scrubber-bubble',
};

@Injectable()
export class DateScrubberStyle extends OxStyle {
  override name = 'oxdatescrubber';
  override tokens = dateScrubberTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum DateScrubberClasses {
  root = 'ox-date-scrubber',
  rail = 'ox-date-scrubber-rail',
  dot = 'ox-date-scrubber-dot',
  year = 'ox-date-scrubber-year',
  now = 'ox-date-scrubber-now',
  bubble = 'ox-date-scrubber-bubble',
}
