import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { accountMenuTokens } from './account-menu-tokens';

/** The CSS of `ox-account-menu`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-account-menu { position: relative; display: inline-flex; align-items: center; }
  .ox-account-menu-button {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: dt('oxaccountmenu.button.gap');
    box-sizing: border-box;
    max-width: dt('oxaccountmenu.button.maxWidth');
    height: dt('oxaccountmenu.button.height');
    padding: dt('oxaccountmenu.button.padding');
    border: 1px solid dt('oxaccountmenu.button.borderColor');
    border-radius: dt('oxaccountmenu.button.borderRadius');
    background: dt('oxaccountmenu.button.background');
    color: dt('oxaccountmenu.button.color');
    font: inherit;
    font-weight: dt('oxaccountmenu.button.fontWeight');
    cursor: pointer;
  }
  .ox-account-menu-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ox-account-menu-icon { color: dt('oxaccountmenu.button.iconColor'); transition: transform 0.2s ease; }
  .ox-account-menu-button:is(:hover, [aria-expanded='true']) { border-color: dt('oxaccountmenu.button.activeColor'); }
  .ox-account-menu-button:is(:hover, [aria-expanded='true']) .ox-account-menu-icon { color: dt('oxaccountmenu.button.activeColor'); }
  .ox-account-menu-button:is(:hover, [aria-expanded='true']) .ox-account-menu-icon.pi-cog { transform: rotate(45deg); }
  .ox-account-menu-button:focus-visible { outline: 2px solid dt('oxaccountmenu.button.activeColor'); outline-offset: 2px; }
  .ox-account-menu-small .ox-account-menu-button { justify-content: center; width: dt('oxaccountmenu.button.height'); padding: 0; }
  .ox-account-menu-small .ox-account-menu-name { display: none; }
  .ox-account-menu-panel {
    position: absolute;
    /* From the button, which is in the middle: a bar or a row can stretch the menu's own box. */
    top: calc(50% + dt('oxaccountmenu.button.height') / 2 + dt('oxaccountmenu.panel.offset'));
    right: 0;
    z-index: dt('oxaccountmenu.panel.zIndex');
    box-sizing: border-box;
    min-width: dt('oxaccountmenu.panel.minWidth');
    max-width: calc(100vw - 1rem);
    max-height: calc(100dvh - 4.5rem);
    padding: dt('oxaccountmenu.panel.padding');
    overflow-y: auto;
    overscroll-behavior: contain;
    border: 1px solid dt('oxaccountmenu.panel.borderColor');
    border-radius: dt('oxaccountmenu.panel.borderRadius');
    background: dt('oxaccountmenu.panel.background');
    box-shadow: dt('oxaccountmenu.panel.shadow');
  }
  .ox-account-menu-head {
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
    margin-bottom: 0.25rem;
    padding: dt('oxaccountmenu.head.padding');
    border-bottom: 1px solid dt('oxaccountmenu.panel.borderColor');
  }
  .ox-account-menu-detail { color: dt('oxaccountmenu.head.detailColor'); font-size: dt('oxaccountmenu.head.detailFontSize'); }
  .ox-account-menu-group { margin-top: 0.25rem; padding-top: 0.25rem; border-top: 1px solid dt('oxaccountmenu.panel.borderColor'); }
  .ox-account-menu-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding: dt('oxaccountmenu.item.padding');
    color: dt('oxaccountmenu.item.valueColor');
    font-size: 0.85rem;
  }
  .ox-account-menu-item {
    display: flex;
    align-items: center;
    gap: dt('oxaccountmenu.item.gap');
    box-sizing: border-box;
    width: 100%;
    padding: dt('oxaccountmenu.item.padding');
    border: 0;
    border-radius: dt('oxaccountmenu.item.borderRadius');
    background: none;
    color: dt('oxaccountmenu.item.color');
    font: inherit;
    font-size: dt('oxaccountmenu.item.fontSize');
    text-align: left;
    text-decoration: none;
    cursor: pointer;
  }
  .ox-account-menu-item:is(:hover, :focus) { background: dt('oxaccountmenu.item.focusBackground'); }
  .ox-account-menu-item:focus-visible { outline: 2px solid dt('oxaccountmenu.button.activeColor'); outline-offset: -2px; }
  .ox-account-menu-value { margin-left: auto; color: dt('oxaccountmenu.item.valueColor'); font-size: dt('oxaccountmenu.item.valueFontSize'); }
  .ox-account-menu-more { color: dt('oxaccountmenu.item.valueColor'); font-size: 0.75rem; }
  .ox-account-menu-label:last-of-type + .ox-account-menu-more { margin-left: auto; }
  @media (prefers-reduced-motion: reduce) {
    .ox-account-menu-icon { transition: none; }
  }
`;

const classes = {
  root: ({ instance }: { instance: { small(): boolean } }) => ['ox-account-menu p-component', { 'ox-account-menu-small': instance.small() }],
  button: 'ox-account-menu-button',
  name: 'ox-account-menu-name',
  icon: 'ox-account-menu-icon',
  panel: 'ox-account-menu-panel',
  head: 'ox-account-menu-head',
  detail: 'ox-account-menu-detail',
  item: 'ox-account-menu-item',
  itemLabel: 'ox-account-menu-label',
  itemValue: 'ox-account-menu-value',
  itemMore: 'ox-account-menu-more',
};

@Injectable()
export class AccountMenuStyle extends OxStyle {
  override name = 'oxaccountmenu';
  override tokens = accountMenuTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum AccountMenuClasses {
  root = 'ox-account-menu',
  button = 'ox-account-menu-button',
  name = 'ox-account-menu-name',
  icon = 'ox-account-menu-icon',
  panel = 'ox-account-menu-panel',
  head = 'ox-account-menu-head',
  detail = 'ox-account-menu-detail',
  group = 'ox-account-menu-group',
  row = 'ox-account-menu-row',
  item = 'ox-account-menu-item',
  itemLabel = 'ox-account-menu-label',
  itemValue = 'ox-account-menu-value',
  itemMore = 'ox-account-menu-more',
}
