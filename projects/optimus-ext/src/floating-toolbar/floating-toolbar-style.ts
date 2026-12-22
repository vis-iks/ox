import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { floatingToolbarTokens } from './floating-toolbar-tokens';

/**
 * The CSS of `p-toolbar[oxFloating]`, in Optimus's form: classes named per element, values as `dt()`
 * tokens. It is written over `.p-toolbar`, so it needs the toolbar's own style, which is always loaded.
 */
const style = `
  .p-toolbar.ox-floating-toolbar {
    z-index: dt('oxfloatingtoolbar.root.z.index');
    flex-wrap: nowrap;
    justify-content: flex-start;
    align-items: center;
    gap: dt('oxfloatingtoolbar.root.gap');
    max-width: calc(100% - 2 * dt('oxfloatingtoolbar.root.inset'));
    min-height: dt('oxfloatingtoolbar.root.min.height');
    padding: dt('oxfloatingtoolbar.root.padding');
    border: 1px solid dt('oxfloatingtoolbar.root.border.color');
    border-radius: dt('oxfloatingtoolbar.root.border.radius');
    background: dt('oxfloatingtoolbar.root.background');
    color: dt('oxfloatingtoolbar.root.color');
    box-shadow: dt('oxfloatingtoolbar.root.shadow');
    font-size: dt('oxfloatingtoolbar.root.font.size');
    pointer-events: auto;
  }
  /* A divider between groups of projected controls. */
  .ox-floating-toolbar-separator {
    flex: none;
    align-self: stretch;
    width: 1px;
    margin: 0.125rem;
    background: dt('oxfloatingtoolbar.separator.color');
  }
  .p-toolbar.ox-floating-toolbar-top,
  .p-toolbar.ox-floating-toolbar-top-start,
  .p-toolbar.ox-floating-toolbar-top-end,
  .p-toolbar.ox-floating-toolbar-bottom,
  .p-toolbar.ox-floating-toolbar-bottom-start,
  .p-toolbar.ox-floating-toolbar-bottom-end {
    position: absolute;
  }
  .p-toolbar.ox-floating-toolbar-top,
  .p-toolbar.ox-floating-toolbar-top-start,
  .p-toolbar.ox-floating-toolbar-top-end {
    inset-block-start: dt('oxfloatingtoolbar.root.inset');
  }
  .p-toolbar.ox-floating-toolbar-bottom,
  .p-toolbar.ox-floating-toolbar-bottom-start,
  .p-toolbar.ox-floating-toolbar-bottom-end {
    inset-block-end: dt('oxfloatingtoolbar.root.inset');
  }
  .p-toolbar.ox-floating-toolbar-top-start,
  .p-toolbar.ox-floating-toolbar-bottom-start {
    inset-inline-start: dt('oxfloatingtoolbar.root.inset');
  }
  .p-toolbar.ox-floating-toolbar-top-end,
  .p-toolbar.ox-floating-toolbar-bottom-end {
    inset-inline-end: dt('oxfloatingtoolbar.root.inset');
  }
  /* Centred without a transform, so it follows the writing direction and creates no stacking context. */
  .p-toolbar.ox-floating-toolbar-top,
  .p-toolbar.ox-floating-toolbar-bottom {
    inset-inline: 0;
    margin-inline: auto;
    width: fit-content;
  }
`;

const classes = {
  root: ({ instance }: { instance: { oxFloatingPosition(): string } }) => ['ox-floating-toolbar', `ox-floating-toolbar-${instance.oxFloatingPosition()}`],
  separator: 'ox-floating-toolbar-separator',
};

@Injectable()
export class FloatingToolbarStyle extends OxStyle {
  override name = 'oxfloatingtoolbar';
  override tokens = floatingToolbarTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum FloatingToolbarClasses {
  root = 'ox-floating-toolbar',
  separator = 'ox-floating-toolbar-separator',
}
