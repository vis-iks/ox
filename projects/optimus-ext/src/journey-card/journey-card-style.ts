import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { journeyCardTokens } from './journey-card-tokens';

/** The CSS of `ox-journey-card`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-journeycard { display: block; min-width: 0; }
  .ox-journeycard-box {
    display: grid;
    gap: dt('oxjourneycard.gap');
    box-sizing: border-box;
    width: 100%;
    margin: 0;
    padding: dt('oxjourneycard.padding');
    border: 1px solid dt('oxjourneycard.border.color');
    border-radius: dt('oxjourneycard.border.radius');
    background: dt('oxjourneycard.background');
    color: dt('oxjourneycard.color');
    font: inherit;
    text-align: start;
    text-decoration: none;
    outline-color: transparent;
    transition:
      background dt('oxjourneycard.transition.duration'),
      border-color dt('oxjourneycard.transition.duration'),
      box-shadow dt('oxjourneycard.transition.duration'),
      outline-color dt('oxjourneycard.transition.duration');
  }
  button.ox-journeycard-box, a.ox-journeycard-box { cursor: pointer; }
  button.ox-journeycard-box:hover, a.ox-journeycard-box:hover { background: dt('oxjourneycard.hover.background'); color: dt('oxjourneycard.hover.color'); }
  .ox-journeycard-selected .ox-journeycard-box { border-color: dt('oxjourneycard.selected.border.color'); box-shadow: inset 0 0 0 1px dt('oxjourneycard.selected.border.color'); }
  .ox-journeycard .ox-journeycard-box:focus-visible {
    box-shadow: dt('oxjourneycard.focus.ring.shadow');
    outline: dt('oxjourneycard.focus.ring.width') dt('oxjourneycard.focus.ring.style') dt('oxjourneycard.focus.ring.color');
    outline-offset: dt('oxjourneycard.focus.ring.offset');
  }
  .ox-journeycard-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 0 dt('oxjourneycard.times.gap'); }
  .ox-journeycard-times {
    display: inline-flex;
    align-items: baseline;
    gap: dt('oxjourneycard.times.gap');
    font-size: dt('oxjourneycard.times.font.size');
    font-weight: dt('oxjourneycard.times.font.weight');
  }
  .ox-journeycard-arrow { flex: none; align-self: center; width: dt('oxjourneycard.separator.size'); height: dt('oxjourneycard.separator.size'); color: dt('oxjourneycard.separator.color'); }
  .ox-journeycard-duration { font-weight: dt('oxjourneycard.duration.font.weight'); font-variant-numeric: tabular-nums; }
  .ox-journeycard-ride { display: flex; align-items: center; gap: 0.5rem; }
  .ox-journeycard-legs { display: flex; flex: 1; flex-wrap: wrap; align-items: center; gap: 0.1875rem; min-width: 0; }
  .ox-journeycard-separator { flex: none; width: dt('oxjourneycard.separator.size'); height: dt('oxjourneycard.separator.size'); color: dt('oxjourneycard.separator.color'); }
  .ox-journeycard-meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: dt('oxjourneycard.meta.gap');
    color: dt('oxjourneycard.meta.color');
    font-size: dt('oxjourneycard.meta.font.size');
  }
  .ox-journeycard-fare { flex: none; color: dt('oxjourneycard.meta.color'); font-size: dt('oxjourneycard.meta.font.size'); font-variant-numeric: tabular-nums; }
  .ox-journeycard-notice, .ox-journeycard-off { display: inline-flex; align-items: center; gap: 0.375rem; font-weight: 500; color: dt('oxjourneycard.notice.color'); }
  .ox-journeycard-off { color: dt('oxjourneycard.cancelled.color'); }
  .ox-journeycard-notice svg, .ox-journeycard-off svg { flex: none; width: 0.875rem; height: 0.875rem; }
  @media (prefers-reduced-motion: reduce) {
    .ox-journeycard-box { transition: none; }
  }
`;

const classes = {
  root: ({ instance }: { instance: { selected(): boolean } }) => ['ox-journeycard p-component', { 'ox-journeycard-selected': instance.selected() }],
  box: 'ox-journeycard-box',
  head: 'ox-journeycard-head',
  times: 'ox-journeycard-times',
  arrow: 'ox-journeycard-arrow',
  duration: 'ox-journeycard-duration',
  ride: 'ox-journeycard-ride',
  legs: 'ox-journeycard-legs',
  separator: 'ox-journeycard-separator',
  meta: 'ox-journeycard-meta',
  fare: 'ox-journeycard-fare',
  notice: 'ox-journeycard-notice',
  off: 'ox-journeycard-off',
};

@Injectable()
export class JourneyCardStyle extends OxStyle {
  override name = 'oxjourneycard';
  override tokens = journeyCardTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum JourneyCardClasses {
  root = 'ox-journeycard',
  box = 'ox-journeycard-box',
  head = 'ox-journeycard-head',
  times = 'ox-journeycard-times',
  arrow = 'ox-journeycard-arrow',
  duration = 'ox-journeycard-duration',
  ride = 'ox-journeycard-ride',
  legs = 'ox-journeycard-legs',
  separator = 'ox-journeycard-separator',
  meta = 'ox-journeycard-meta',
  fare = 'ox-journeycard-fare',
  notice = 'ox-journeycard-notice',
  off = 'ox-journeycard-off',
}
