import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { columnManagerTokens } from './column-manager-tokens';

/** The CSS of `ox-column-manager`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-column-manager {
    display: flex;
    flex-direction: column;
    gap: dt('oxcolumnmanager.root.gap');
    min-width: dt('oxcolumnmanager.root.minWidth');
  }
  .ox-column-manager-list {
    display: flex;
    flex-direction: column;
    gap: dt('oxcolumnmanager.list.gap');
    max-height: dt('oxcolumnmanager.list.maxHeight');
    margin: 0;
    padding: 0;
    overflow-y: auto;
    list-style: none;
  }
  .ox-column-manager-item {
    display: flex;
    align-items: center;
    gap: dt('oxcolumnmanager.item.gap');
    padding: dt('oxcolumnmanager.item.padding');
    border-radius: dt('oxcolumnmanager.item.borderRadius');
  }
  .ox-column-manager-item.cdk-drag-preview {
    background: dt('oxcolumnmanager.item.draggingBackground');
    box-shadow: dt('oxcolumnmanager.item.draggingShadow');
  }
  .ox-column-manager-item.cdk-drag-placeholder { opacity: 0.4; }
  .ox-column-manager-list.cdk-drop-list-dragging .ox-column-manager-item:not(.cdk-drag-placeholder) { transition: transform 150ms ease; }
  .ox-column-manager-handle {
    display: inline-flex;
    flex: none;
    color: dt('oxcolumnmanager.handle.color');
    cursor: grab;
    touch-action: none;
  }
  .ox-column-manager-handle:hover { color: dt('oxcolumnmanager.handle.hoverColor'); }
  .ox-column-manager-item .p-button.p-button-icon-only {
    width: dt('oxcolumnmanager.action.size');
    height: dt('oxcolumnmanager.action.size');
    min-height: dt('oxcolumnmanager.action.size');
  }
  .ox-column-manager-label {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

const classes = {
  root: 'ox-column-manager p-component',
  list: 'ox-column-manager-list',
  item: 'ox-column-manager-item',
  handle: 'ox-column-manager-handle',
  label: 'ox-column-manager-label',
  reset: 'ox-column-manager-reset',
};

@Injectable()
export class ColumnManagerStyle extends OxStyle {
  override name = 'oxcolumnmanager';
  override tokens = columnManagerTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum ColumnManagerClasses {
  root = 'ox-column-manager',
  list = 'ox-column-manager-list',
  item = 'ox-column-manager-item',
  handle = 'ox-column-manager-handle',
  label = 'ox-column-manager-label',
  reset = 'ox-column-manager-reset',
}
