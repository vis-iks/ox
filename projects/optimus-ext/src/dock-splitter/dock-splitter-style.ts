import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { dockSplitterTokens } from './dock-splitter-tokens';

/** The CSS of `ox-dock-splitter`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-dock-splitter {
    position: relative;
    z-index: 2;
    flex: none;
    box-sizing: content-box;
    background: dt('oxdocksplitter.line.color');
    background-clip: content-box;
    touch-action: none;
    outline: none;
  }
  .ox-dock-splitter-x {
    width: dt('oxdocksplitter.line.size');
    margin: 0 calc(-1 * dt('oxdocksplitter.grab.size'));
    padding: 0 dt('oxdocksplitter.grab.size');
    cursor: col-resize;
  }
  .ox-dock-splitter-y {
    height: dt('oxdocksplitter.line.size');
    margin: calc(-1 * dt('oxdocksplitter.grab.size')) 0;
    padding: dt('oxdocksplitter.grab.size') 0;
    cursor: row-resize;
  }
  .ox-dock-splitter:hover,
  .ox-dock-splitter:focus-visible,
  .ox-dock-splitter-dragging {
    background: dt('oxdocksplitter.line.activeColor');
    background-clip: content-box;
    transition: background 0.1s 0.15s;
  }
  .ox-dock-splitter:focus-visible {
    outline: 2px solid dt('oxdocksplitter.focusRing.color');
    outline-offset: -1px;
  }
  .ox-dock-splitter-handle { position: absolute; inset: 50% auto auto 50%; transform: translate(-50%, -50%); pointer-events: none; }
  @media (prefers-reduced-motion: reduce) {
    .ox-dock-splitter:hover,
    .ox-dock-splitter:focus-visible,
    .ox-dock-splitter-dragging { transition: none; }
  }
`;

const classes = {
  root: ({ instance }: { instance: { axis(): string; dragging(): boolean } }) => [
    'ox-dock-splitter p-component',
    `ox-dock-splitter-${instance.axis()}`,
    { 'ox-dock-splitter-dragging': instance.dragging() },
  ],
  handle: 'ox-dock-splitter-handle',
};

@Injectable()
export class DockSplitterStyle extends OxStyle {
  override name = 'oxdocksplitter';
  override tokens = dockSplitterTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum DockSplitterClasses {
  root = 'ox-dock-splitter',
  handle = 'ox-dock-splitter-handle',
}
