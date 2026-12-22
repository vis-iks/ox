import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { levelMeterTokens } from './level-meter-tokens';

/** The CSS of `ox-level-meter`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-level-meter {
    display: inline-flex;
    min-width: 0;
    height: dt('oxlevelmeter.root.height');
  }
  .ox-level-meter-dots {
    width: dt('oxlevelmeter.dots.size');
    height: dt('oxlevelmeter.dots.size');
  }
  .ox-level-meter-meter {
    display: flex;
    flex: 1;
    align-items: center;
    gap: dt('oxlevelmeter.root.gap');
    min-width: 0;
    height: 100%;
  }
  .ox-level-meter-dots .ox-level-meter-meter {
    gap: dt('oxlevelmeter.dots.gap');
    justify-content: center;
  }
  .ox-level-meter-segment {
    flex: 1 1 0;
    min-width: dt('oxlevelmeter.segment.min.width');
    height: 100%;
    border-radius: dt('oxlevelmeter.segment.border.radius');
    background: dt('oxlevelmeter.segment.background');
    transition: background-color dt('oxlevelmeter.segment.transition.duration') linear;
  }
  .ox-level-meter-segment-lit {
    background: dt('oxlevelmeter.segment.lit.background');
  }
  .ox-level-meter-muted .ox-level-meter-segment-lit {
    background: dt('oxlevelmeter.segment.muted.background');
  }
  .ox-level-meter-dot {
    width: dt('oxlevelmeter.dots.width');
    min-height: dt('oxlevelmeter.dots.width');
    border-radius: dt('oxlevelmeter.dots.border.radius');
    background: currentColor;
    transition: height dt('oxlevelmeter.dots.transition.duration') linear;
  }
  @media (prefers-reduced-motion: reduce) {
    .ox-level-meter-segment,
    .ox-level-meter-dot {
      transition: none;
    }
  }
`;

const classes = {
  root: ({ instance }: { instance: { variant(): string; muted(): boolean } }) => [
    'ox-level-meter p-component',
    { 'ox-level-meter-dots': instance.variant() === 'dots', 'ox-level-meter-muted': instance.muted() },
  ],
  meter: 'ox-level-meter-meter',
  segment: ({ lit }: { lit: boolean }) => ['ox-level-meter-segment', { 'ox-level-meter-segment-lit': lit }],
  dot: 'ox-level-meter-dot',
};

@Injectable()
export class LevelMeterStyle extends OxStyle {
  override name = 'oxlevelmeter';
  override tokens = levelMeterTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum LevelMeterClasses {
  root = 'ox-level-meter',
  meter = 'ox-level-meter-meter',
  segment = 'ox-level-meter-segment',
  dot = 'ox-level-meter-dot',
}
