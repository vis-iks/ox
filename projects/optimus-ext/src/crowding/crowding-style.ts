import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { crowdingTokens } from './crowding-tokens';

/** The CSS of `ox-crowding`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-crowding {
    display: inline-flex;
    align-items: center;
    gap: dt('oxcrowding.gap');
    color: dt('oxcrowding.color');
    font-size: dt('oxcrowding.font.size');
    white-space: nowrap;
  }
  .ox-crowding-figures { display: inline-flex; }
  .ox-crowding-figure { width: dt('oxcrowding.figure.size'); height: dt('oxcrowding.figure.size'); color: dt('oxcrowding.figure.color'); }
  .ox-crowding-figure + .ox-crowding-figure { margin-inline-start: -0.125rem; }
  .ox-crowding-1 .ox-crowding-figure-on { color: dt('oxcrowding.quiet.color'); }
  .ox-crowding-2 .ox-crowding-figure-on { color: dt('oxcrowding.busy.color'); }
  .ox-crowding-3 .ox-crowding-figure-on { color: dt('oxcrowding.full.color'); }
`;

const classes = {
  root: ({ instance }: { instance: { level(): number } }) => ['ox-crowding p-component', `ox-crowding-${instance.level()}`],
  figures: 'ox-crowding-figures',
  figure: ({ on }: { on: boolean }) => ['ox-crowding-figure', { 'ox-crowding-figure-on': on }],
  label: 'ox-crowding-label',
};

@Injectable()
export class CrowdingStyle extends OxStyle {
  override name = 'oxcrowding';
  override tokens = crowdingTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum CrowdingClasses {
  root = 'ox-crowding',
  figures = 'ox-crowding-figures',
  figure = 'ox-crowding-figure',
  label = 'ox-crowding-label',
}
