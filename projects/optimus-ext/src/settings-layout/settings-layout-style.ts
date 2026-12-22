import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { settingsLayoutTokens } from './settings-layout-tokens';

/**
 * The CSS of `ox-settings-layout` and `ox-setting-row`, in Optimus's form: classes named per element,
 * values as `dt()` tokens. The layout stacks by its own width (a container query, 48rem; the row 30rem),
 * not the window's, so it works the same in a narrow pane.
 */
const style = `
  .ox-settings-layout { display: block; flex: 1; min-height: 0; min-width: 0; container-type: inline-size; }
  .ox-settings-layout-box { display: grid; grid-template-columns: dt('oxsettingslayout.nav.width') minmax(0, 1fr); height: 100%; min-height: 0; min-width: 0; }
  .ox-settings-layout-nav {
    display: flex;
    flex-direction: column;
    gap: dt('oxsettingslayout.nav.gap');
    padding: dt('oxsettingslayout.nav.padding');
    overflow-y: auto;
    border-inline-end: 1px solid dt('oxsettingslayout.nav.borderColor');
    background: dt('oxsettingslayout.nav.background');
  }
  .ox-settings-layout-group { display: flex; flex-direction: column; gap: dt('oxsettingslayout.group.gap'); }
  .ox-settings-layout-group-label {
    margin: 0 0.5rem 0.25rem;
    color: dt('oxsettingslayout.group.labelColor');
    font-size: dt('oxsettingslayout.group.labelFontSize');
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
  .ox-settings-layout-item {
    display: flex;
    align-items: center;
    gap: dt('oxsettingslayout.item.gap');
    box-sizing: border-box;
    width: 100%;
    min-height: dt('oxsettingslayout.item.minHeight');
    padding: dt('oxsettingslayout.item.padding');
    border: 0;
    border-radius: dt('oxsettingslayout.item.borderRadius');
    background: none;
    color: dt('oxsettingslayout.item.color');
    font: inherit;
    font-size: dt('oxsettingslayout.item.fontSize');
    text-align: start;
    text-decoration: none;
    cursor: pointer;
  }
  .ox-settings-layout-item:hover { background: dt('oxsettingslayout.item.hoverBackground'); }
  .ox-settings-layout-item:focus-visible { outline: 2px solid dt('oxsettingslayout.item.focusRingColor'); outline-offset: -2px; }
  .ox-settings-layout-item-active,
  .ox-settings-layout-item-active:hover {
    background: dt('oxsettingslayout.item.activeBackground');
    box-shadow: 0 0 0 1px dt('oxsettingslayout.item.activeBorderColor'), dt('oxsettingslayout.item.activeShadow');
    font-weight: 600;
  }
  .ox-settings-layout-panel { display: flex; flex-direction: column; min-height: 0; min-width: 0; }
  .ox-settings-layout-header {
    display: flex;
    align-items: center;
    gap: dt('oxsettingslayout.header.gap');
    min-height: dt('oxsettingslayout.header.minHeight');
    padding: dt('oxsettingslayout.header.padding');
    border-bottom: 1px solid dt('oxsettingslayout.header.borderColor');
  }
  .ox-settings-layout-body { flex: 1; min-height: 0; padding: dt('oxsettingslayout.body.padding'); overflow-y: auto; }
  @container (max-width: 48rem) {
    .ox-settings-layout-box { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr); }
    .ox-settings-layout-nav { max-height: dt('oxsettingslayout.nav.maxHeight'); border-inline-end: 0; border-bottom: 1px solid dt('oxsettingslayout.nav.borderColor'); }
    .ox-settings-layout-header, .ox-settings-layout-body { padding-inline: dt('oxsettingslayout.narrow.paddingInline'); }
  }

  .ox-setting-row { display: block; min-width: 0; border-bottom: 1px solid dt('oxsettingslayout.row.borderColor'); container-type: inline-size; }
  .ox-setting-row:last-child { border-bottom: 0; }
  .ox-setting-row-box { display: flex; align-items: center; justify-content: space-between; gap: dt('oxsettingslayout.row.gap'); padding: dt('oxsettingslayout.row.padding'); }
  .ox-setting-row-text { min-width: 0; }
  .ox-setting-row-title { margin: 0; font-size: dt('oxsettingslayout.row.titleFontSize'); font-weight: 600; }
  .ox-setting-row-description { margin: 0.125rem 0 0; color: dt('oxsettingslayout.row.descriptionColor'); font-size: dt('oxsettingslayout.row.descriptionFontSize'); }
  .ox-setting-row-control { flex: 0 1 dt('oxsettingslayout.row.controlWidth'); min-width: 0; }
  @container (max-width: 30rem) {
    .ox-setting-row-box { flex-direction: column; align-items: stretch; gap: 0.5rem; }
    .ox-setting-row-control { flex-basis: auto; }
  }
`;

const classes = {
  root: 'ox-settings-layout p-component',
  box: 'ox-settings-layout-box',
  nav: 'ox-settings-layout-nav',
  group: 'ox-settings-layout-group',
  groupLabel: 'ox-settings-layout-group-label',
  item: ({ active }: { active: boolean }) => ['ox-settings-layout-item', { 'ox-settings-layout-item-active': active }],
  panel: 'ox-settings-layout-panel',
  header: 'ox-settings-layout-header',
  body: 'ox-settings-layout-body',
  rowRoot: 'ox-setting-row p-component',
  rowBox: 'ox-setting-row-box',
  rowText: 'ox-setting-row-text',
  rowTitle: 'ox-setting-row-title',
  rowDescription: 'ox-setting-row-description',
  rowControl: 'ox-setting-row-control',
};

@Injectable()
export class SettingsLayoutStyle extends OxStyle {
  override name = 'oxsettingslayout';
  override tokens = settingsLayoutTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum SettingsLayoutClasses {
  root = 'ox-settings-layout',
  box = 'ox-settings-layout-box',
  nav = 'ox-settings-layout-nav',
  group = 'ox-settings-layout-group',
  groupLabel = 'ox-settings-layout-group-label',
  item = 'ox-settings-layout-item',
  panel = 'ox-settings-layout-panel',
  header = 'ox-settings-layout-header',
  body = 'ox-settings-layout-body',
  rowRoot = 'ox-setting-row',
  rowBox = 'ox-setting-row-box',
  rowText = 'ox-setting-row-text',
  rowTitle = 'ox-setting-row-title',
  rowDescription = 'ox-setting-row-description',
  rowControl = 'ox-setting-row-control',
}
