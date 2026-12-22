import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { mapToolBarTokens } from './map-tool-bar-tokens';

/** The CSS of `ox-map-tool-bar`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-map-tool-bar { display: block; max-width: 100%; min-width: 0; pointer-events: none; }
  .ox-map-tool-bar-top-center,
  .ox-map-tool-bar-bottom-center { position: absolute; left: 50%; z-index: 3; max-width: calc(100% - 1rem); transform: translateX(-50%); }
  .ox-map-tool-bar-top-center { top: 0.5rem; }
  .ox-map-tool-bar-bottom-center { bottom: 0.5rem; }
  .ox-map-tool-bar-card {
    display: flex;
    flex-direction: column;
    gap: dt('oxmaptoolbar.card.gap');
    box-sizing: border-box;
    padding: dt('oxmaptoolbar.card.padding');
    border: 1px solid dt('oxmaptoolbar.card.borderColor');
    border-radius: dt('oxmaptoolbar.card.borderRadius');
    background: dt('oxmaptoolbar.card.background');
    color: dt('oxmaptoolbar.card.color');
    box-shadow: dt('oxmaptoolbar.card.shadow');
    pointer-events: auto;
  }
  .ox-map-tool-bar-row { display: flex; align-items: center; gap: dt('oxmaptoolbar.row.gap'); min-width: 0; }
  .ox-map-tool-bar-icon { color: dt('oxmaptoolbar.icon.color'); font-size: 0.875rem; }
  .ox-map-tool-bar-icon + .ox-map-tool-bar-title { margin-left: -0.375rem; }
  .ox-map-tool-bar-title { flex: none; font-size: dt('oxmaptoolbar.title.fontSize'); font-weight: 600; white-space: nowrap; }
  .ox-map-tool-bar-options { display: flex; flex: 1 1 auto; flex-wrap: wrap; align-items: center; gap: 0.25rem 0.5rem; min-width: 0; }
  .ox-map-tool-bar-options:empty { display: none; }
  /* A divider between groups of options: <span class="ox-map-tool-bar-separator"></span>. */
  .ox-map-tool-bar-options .ox-map-tool-bar-separator,
  .ox-map-tool-bar-history .ox-map-tool-bar-separator { flex: none; align-self: stretch; width: 1px; margin: 0.125rem; background: dt('oxmaptoolbar.card.borderColor'); }
  .ox-map-tool-bar-history { display: flex; flex: none; align-items: center; gap: 0.125rem; }
  /* Cancel and Done: their own group at the end, set off from the options by a line. */
  .ox-map-tool-bar-actions { display: flex; flex: none; align-items: center; gap: 0.25rem; margin-left: auto; }
  .ox-map-tool-bar-options:not(:empty) + .ox-map-tool-bar-actions { padding-left: 0.5rem; border-left: 1px solid dt('oxmaptoolbar.card.borderColor'); }
  .ox-map-tool-bar-button.p-button { width: dt('oxmaptoolbar.button.size'); height: dt('oxmaptoolbar.button.size'); padding: 0; border-radius: dt('oxmaptoolbar.button.borderRadius'); }
  .ox-map-tool-bar-button.p-button:focus-visible { outline: 2px solid dt('oxmaptoolbar.button.focusRingColor'); outline-offset: 1px; }
  .ox-map-tool-bar-hint { margin: 0; padding-right: 0.375rem; color: dt('oxmaptoolbar.hint.color'); font-size: dt('oxmaptoolbar.hint.fontSize'); line-height: 1.4; }
`;

const classes = {
  root: ({ instance }: { instance: { position(): string } }) => ['ox-map-tool-bar', `ox-map-tool-bar-${instance.position()}`],
  card: 'ox-map-tool-bar-card',
  row: 'ox-map-tool-bar-row',
  icon: 'ox-map-tool-bar-icon',
  title: 'ox-map-tool-bar-title',
  options: 'ox-map-tool-bar-options',
  history: 'ox-map-tool-bar-history',
  actions: 'ox-map-tool-bar-actions',
  button: 'ox-map-tool-bar-button',
  hint: 'ox-map-tool-bar-hint',
};

@Injectable()
export class MapToolBarStyle extends OxStyle {
  override name = 'oxmaptoolbar';
  override tokens = mapToolBarTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum MapToolBarClasses {
  root = 'ox-map-tool-bar',
  card = 'ox-map-tool-bar-card',
  row = 'ox-map-tool-bar-row',
  icon = 'ox-map-tool-bar-icon',
  title = 'ox-map-tool-bar-title',
  options = 'ox-map-tool-bar-options',
  history = 'ox-map-tool-bar-history',
  actions = 'ox-map-tool-bar-actions',
  button = 'ox-map-tool-bar-button',
  hint = 'ox-map-tool-bar-hint',
}
