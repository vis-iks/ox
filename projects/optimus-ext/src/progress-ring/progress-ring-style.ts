import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { progressRingTokens } from './progress-ring-tokens';

/** The CSS of `ox-progress-ring`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-progress-ring {
    position: relative;
    display: inline-grid;
    flex: none;
    place-items: center;
    width: dt('oxprogressring.normal.size');
    height: dt('oxprogressring.normal.size');
    color: dt('oxprogressring.text.color');
    --ox-progress-ring-color: dt('oxprogressring.primary.color');
    --ox-progress-ring-stroke: dt('oxprogressring.normal.stroke');
  }
  .ox-progress-ring-small { width: dt('oxprogressring.small.size'); height: dt('oxprogressring.small.size'); --ox-progress-ring-stroke: dt('oxprogressring.small.stroke'); }
  .ox-progress-ring-large { width: dt('oxprogressring.large.size'); height: dt('oxprogressring.large.size'); --ox-progress-ring-stroke: dt('oxprogressring.large.stroke'); }
  .ox-progress-ring-xlarge { width: dt('oxprogressring.xlarge.size'); height: dt('oxprogressring.xlarge.size'); --ox-progress-ring-stroke: dt('oxprogressring.xlarge.stroke'); }
  .ox-progress-ring-secondary { --ox-progress-ring-color: dt('oxprogressring.secondary.color'); }
  .ox-progress-ring-success { --ox-progress-ring-color: dt('oxprogressring.success.color'); }
  .ox-progress-ring-warn { --ox-progress-ring-color: dt('oxprogressring.warn.color'); }
  .ox-progress-ring-danger { --ox-progress-ring-color: dt('oxprogressring.danger.color'); }
  .ox-progress-ring-svg {
    grid-area: 1 / 1;
    width: 100%;
    height: 100%;
    transform: rotate(-90deg);
  }
  .ox-progress-ring-track {
    fill: none;
    stroke: dt('oxprogressring.track.color');
    stroke-width: var(--ox-progress-ring-stroke);
  }
  .ox-progress-ring-arc {
    fill: none;
    stroke: var(--ox-progress-ring-color);
    stroke-width: var(--ox-progress-ring-stroke);
    stroke-linecap: round;
    transition: stroke-dashoffset dt('oxprogressring.transition.duration') ease;
  }
  .ox-progress-ring-content {
    display: flex;
    grid-area: 1 / 1;
    align-items: center;
    justify-content: center;
    min-width: 0;
    font-size: dt('oxprogressring.normal.fontSize');
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    line-height: 1;
  }
  /* The icon font sets 1rem on the icon itself. */
  .ox-progress-ring-content > .pi { font-size: inherit; }
  .ox-progress-ring-large .ox-progress-ring-content { font-size: dt('oxprogressring.large.fontSize'); }
  .ox-progress-ring-xlarge .ox-progress-ring-content { font-size: dt('oxprogressring.xlarge.fontSize'); }
  .ox-progress-ring-value small {
    margin-left: 0.05em;
    font-size: 0.7em;
    font-weight: 500;
    color: dt('oxprogressring.text.mutedColor');
  }
  @media (prefers-reduced-motion: reduce) {
    .ox-progress-ring-arc { transition: none; }
  }
`;

const classes = {
  root: ({ instance }: { instance: { size(): string; tone(): string } }) => [
    'ox-progress-ring p-component',
    { [`ox-progress-ring-${instance.size()}`]: instance.size() !== 'normal' },
    { [`ox-progress-ring-${instance.tone()}`]: instance.tone() !== 'primary' },
  ],
  svg: 'ox-progress-ring-svg',
  track: 'ox-progress-ring-track',
  arc: 'ox-progress-ring-arc',
  content: 'ox-progress-ring-content',
  value: 'ox-progress-ring-value',
};

@Injectable()
export class ProgressRingStyle extends OxStyle {
  override name = 'oxprogressring';
  override tokens = progressRingTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum ProgressRingClasses {
  root = 'ox-progress-ring',
  svg = 'ox-progress-ring-svg',
  track = 'ox-progress-ring-track',
  arc = 'ox-progress-ring-arc',
  content = 'ox-progress-ring-content',
  value = 'ox-progress-ring-value',
}
