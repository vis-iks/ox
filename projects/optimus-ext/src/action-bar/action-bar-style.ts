import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { actionBarTokens } from './action-bar-tokens';

/** The CSS of `ox-action-bar`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-action-bar {
    position: relative;
    display: flex;
    align-items: center;
    flex-wrap: nowrap;
    gap: dt('oxactionbar.root.gap');
    min-width: 0;
    overflow: hidden;
  }
  /* Every action at its natural width, out of sight: what the overflow is measured against. */
  .ox-action-bar-measure {
    position: absolute;
    top: 0;
    inset-inline-start: 0;
    display: flex;
    align-items: center;
    gap: dt('oxactionbar.root.gap');
    visibility: hidden;
    pointer-events: none;
    white-space: nowrap;
  }
  .ox-action-bar-item {
    display: inline-flex;
    flex: none;
  }
  .ox-action-bar-disabled {
    border-radius: dt('oxactionbar.disabled.border.radius');
    outline: none;
  }
  .ox-action-bar-disabled:focus-visible {
    outline: dt('oxactionbar.disabled.focus.ring.width') dt('oxactionbar.disabled.focus.ring.style') dt('oxactionbar.disabled.focus.ring.color');
    outline-offset: dt('oxactionbar.disabled.focus.ring.offset');
  }
  .ox-action-bar-divider {
    flex: none;
    width: dt('oxactionbar.divider.width');
    height: dt('oxactionbar.divider.height');
    background: dt('oxactionbar.divider.color');
  }
  /* A danger action of the overflow menu (the bar's own use the button's danger severity). */
  .p-menu-item.ox-action-bar-danger .p-menu-item-label,
  .p-menu-item.ox-action-bar-danger .p-menu-item-icon {
    color: dt('oxactionbar.danger.color');
  }
`;

const classes = {
  root: 'ox-action-bar p-component',
  measure: 'ox-action-bar-measure',
  item: 'ox-action-bar-item',
  disabled: 'ox-action-bar-item ox-action-bar-disabled',
  divider: 'ox-action-bar-divider',
  button: 'ox-action-bar-button',
  more: 'ox-action-bar-item ox-action-bar-more',
};

@Injectable()
export class ActionBarStyle extends OxStyle {
  override name = 'oxactionbar';
  override tokens = actionBarTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum ActionBarClasses {
  root = 'ox-action-bar',
  measure = 'ox-action-bar-measure',
  item = 'ox-action-bar-item',
  disabled = 'ox-action-bar-disabled',
  divider = 'ox-action-bar-divider',
  more = 'ox-action-bar-more',
  danger = 'ox-action-bar-danger',
}
