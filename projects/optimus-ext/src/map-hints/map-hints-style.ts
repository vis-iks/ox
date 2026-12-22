import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { mapHintsTokens } from './map-hints-tokens';

/** The CSS of `ox-map-hints`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-map-hints { display: flex; flex-direction: column; align-items: center; gap: dt('oxmaphints.root.gap'); max-width: 100%; pointer-events: none; }
  .ox-map-hints-hint {
    display: inline-flex;
    box-sizing: border-box;
    align-items: center;
    gap: dt('oxmaphints.hint.gap');
    max-width: 100%;
    margin: 0;
    padding: dt('oxmaphints.hint.padding');
    border: 1px solid dt('oxmaphints.hint.borderColor');
    border-radius: dt('oxmaphints.hint.borderRadius');
    background: dt('oxmaphints.hint.background');
    color: dt('oxmaphints.hint.color');
    box-shadow: dt('oxmaphints.hint.shadow');
    font-size: dt('oxmaphints.hint.fontSize');
    text-align: center;
    pointer-events: auto;
  }
  .ox-map-hints-hint[data-tone='warn'] { border-color: dt('oxmaphints.warn.borderColor'); }
  .ox-map-hints-icon { flex: none; color: dt('oxmaphints.info.iconColor'); }
  .ox-map-hints-hint[data-tone='warn'] .ox-map-hints-icon { color: dt('oxmaphints.warn.iconColor'); }
  .ox-map-hints-text { min-width: 0; }
  .ox-map-hints-action.p-button { flex: none; padding: 0.125rem 0.5rem; font-size: inherit; }
  .ox-map-hints-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
`;

const classes = {
  root: 'ox-map-hints',
  hint: 'ox-map-hints-hint',
  icon: 'ox-map-hints-icon',
  text: 'ox-map-hints-text',
  action: 'ox-map-hints-action',
  hidden: 'ox-map-hints-hidden',
};

@Injectable()
export class MapHintsStyle extends OxStyle {
  override name = 'oxmaphints';
  override tokens = mapHintsTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum MapHintsClasses {
  root = 'ox-map-hints',
  hint = 'ox-map-hints-hint',
  icon = 'ox-map-hints-icon',
  text = 'ox-map-hints-text',
  action = 'ox-map-hints-action',
}
