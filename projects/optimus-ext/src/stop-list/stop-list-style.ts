import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { stopListTokens } from './stop-list-tokens';

/** The CSS of `ox-stop-list`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-stop-list {
    display: grid;
    grid-template-columns: var(--ox-stop-list-mark-width, dt('oxstoplist.mark.width')) minmax(0, 1fr);
    column-gap: dt('oxstoplist.root.columnGap');
    row-gap: dt('oxstoplist.root.rowGap');
    align-items: center;
  }
  .ox-stop-list-has-action {
    grid-template-columns:
      var(--ox-stop-list-mark-width, dt('oxstoplist.mark.width'))
      minmax(0, 1fr)
      var(--ox-stop-list-action-width, dt('oxstoplist.action.width'));
  }
  .ox-stop-list-mark {
    grid-column: 1;
    justify-self: center;
    color: dt('oxstoplist.mark.color');
    font-size: dt('oxstoplist.mark.fontSize');
  }
  .ox-stop-list-mark-via { font-size: dt('oxstoplist.mark.viaFontSize'); }
  .ox-stop-list-mark-end {
    color: dt('oxstoplist.end.color');
    font-size: dt('oxstoplist.mark.endFontSize');
  }
  .ox-stop-list-way {
    grid-column: 1;
    justify-self: center;
    width: 2px;
    height: dt('oxstoplist.way.height');
    background: radial-gradient(circle, dt('oxstoplist.way.color') 1px, transparent 1.5px) center / 2px 5px repeat-y;
  }
  .ox-stop-list-stop {
    grid-column: 2;
    min-width: 0;
  }
  .ox-stop-list-action {
    grid-column: 3;
    grid-row: 1 / 3;
    justify-self: center;
  }
  .ox-stop-list-swap { grid-column: 3; justify-self: center; }
  .ox-stop-list-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
`;

interface Params {
  first?: boolean;
  last?: boolean;
  hasAction?: boolean;
}

const classes = {
  root: ({ hasAction }: Params) => ['ox-stop-list p-component', { 'ox-stop-list-has-action': hasAction }],
  mark: ({ first, last }: Params) => [
    'ox-stop-list-mark',
    { 'ox-stop-list-mark-via': !first && !last, 'ox-stop-list-mark-end': last && !first },
  ],
  way: 'ox-stop-list-way',
  stop: 'ox-stop-list-stop',
  action: 'ox-stop-list-action',
  swap: 'ox-stop-list-swap',
  hidden: 'ox-stop-list-hidden',
};

@Injectable()
export class StopListStyle extends OxStyle {
  override name = 'oxstoplist';
  override tokens = stopListTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum StopListClasses {
  root = 'ox-stop-list',
  mark = 'ox-stop-list-mark',
  way = 'ox-stop-list-way',
  stop = 'ox-stop-list-stop',
  action = 'ox-stop-list-action',
  swap = 'ox-stop-list-swap',
  hidden = 'ox-stop-list-hidden',
}
