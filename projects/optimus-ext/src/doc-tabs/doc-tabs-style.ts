import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { docTabsTokens } from './doc-tabs-tokens';

/**
 * The CSS of `p-tablist[oxDocTabs]` and `p-tab[oxDocTab]`: editor-style tabs, written over Optimus's
 * own tab parts. A tab is capped in width, holds a label that shortens with an ellipsis, an unsaved
 * dot and a close button that fades in; the one being dragged dims.
 */
const style = `
  .p-tab.ox-doc-tab {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: dt('oxdoctabs.tab.gap');
    max-width: dt('oxdoctabs.tab.max.width');
    padding-block: dt('oxdoctabs.tab.padding.y');
    padding-inline: dt('oxdoctabs.tab.padding.start') dt('oxdoctabs.tab.padding.end');
    font-size: dt('oxdoctabs.tab.font.size');
    white-space: nowrap;
    user-select: none;
  }
  .ox-doc-tab-label {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ox-doc-tab-dirty {
    flex: none;
    width: dt('oxdoctabs.dirty.size');
    height: dt('oxdoctabs.dirty.size');
    border-radius: 50%;
    background: dt('oxdoctabs.dirty.background');
  }
  .ox-doc-tab-close {
    display: inline-grid;
    flex: none;
    place-items: center;
    width: dt('oxdoctabs.close.size');
    height: dt('oxdoctabs.close.size');
    padding: 0;
    border: 0;
    border-radius: dt('oxdoctabs.close.border.radius');
    background: transparent;
    color: inherit;
    font-size: dt('oxdoctabs.close.font.size');
    line-height: 1;
    cursor: pointer;
    opacity: dt('oxdoctabs.close.opacity');
  }
  .ox-doc-tab-close:hover {
    background: dt('oxdoctabs.close.hover.background');
    opacity: 1;
  }
  .p-tab.ox-doc-tab[data-p-active='true'] .ox-doc-tab-close,
  .p-tab.ox-doc-tab:hover .ox-doc-tab-close {
    opacity: 1;
  }
  /* The tab being dragged leaves a dim gap; the CDK moves its neighbours aside. */
  .p-tab.ox-doc-tab.cdk-drag-placeholder {
    opacity: dt('oxdoctabs.drag.placeholder.opacity');
  }
  .p-tab.ox-doc-tab.cdk-drag-preview {
    background: dt('oxdoctabs.drag.preview.background');
    box-shadow: dt('oxdoctabs.drag.preview.shadow');
  }
  .p-tab.ox-doc-tab.cdk-drag-animating {
    transition: transform 150ms ease;
  }
  .ox-doc-tabs.cdk-drop-list-dragging .p-tab.ox-doc-tab:not(.cdk-drag-placeholder) {
    transition: transform 150ms ease;
  }
  @media (prefers-reduced-motion: reduce) {
    .p-tab.ox-doc-tab.cdk-drag-animating,
    .ox-doc-tabs.cdk-drop-list-dragging .p-tab.ox-doc-tab:not(.cdk-drag-placeholder) {
      transition: none;
    }
  }
`;

const classes = {
  root: 'ox-doc-tabs',
  tab: 'ox-doc-tab',
  label: 'ox-doc-tab-label',
  dirty: 'ox-doc-tab-dirty',
  close: 'ox-doc-tab-close',
};

@Injectable()
export class DocTabsStyle extends OxStyle {
  override name = 'oxdoctabs';
  override tokens = docTabsTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum DocTabsClasses {
  root = 'ox-doc-tabs',
  tab = 'ox-doc-tab',
  label = 'ox-doc-tab-label',
  dirty = 'ox-doc-tab-dirty',
  close = 'ox-doc-tab-close',
}
