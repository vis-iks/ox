import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { selectionBarTokens } from './selection-bar-tokens';

/** The CSS of `ox-selection-bar`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-selection-bar { display: block; }
  .ox-selection-bar .p-toolbar.ox-selection-bar-toolbar {
    flex-wrap: wrap;
    justify-content: flex-start;
    gap: dt('oxselectionbar.root.gap');
    padding: dt('oxselectionbar.root.padding');
    border: 1px solid color-mix(in srgb, dt('oxselectionbar.root.border.color') dt('oxselectionbar.root.border.mix'), transparent);
    border-radius: dt('oxselectionbar.root.border.radius');
    background: color-mix(in srgb, dt('oxselectionbar.root.background') dt('oxselectionbar.root.background.mix'), dt('oxselectionbar.root.surface'));
    color: inherit;
  }
  .ox-selection-bar-start,
  .ox-selection-bar-end,
  .ox-selection-bar-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: dt('oxselectionbar.root.gap');
  }
  .ox-selection-bar-actions { gap: 0.25rem; }
  .ox-selection-bar-end { margin-inline-start: auto; }
  .ox-selection-bar-count {
    font-weight: dt('oxselectionbar.count.font.weight');
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  /* A pill over the bottom edge of the nearest positioned ancestor, centred, fading in. */
  .ox-selection-bar-floating {
    position: absolute;
    inset-inline: 0;
    bottom: dt('oxselectionbar.floating.inset');
    z-index: dt('oxselectionbar.floating.z.index');
    width: max-content;
    max-width: calc(100% - 2rem);
    margin-inline: auto;
    pointer-events: none;
  }
  .ox-selection-bar-floating .p-toolbar.ox-selection-bar-toolbar {
    flex-wrap: nowrap;
    padding: dt('oxselectionbar.floating.padding');
    border-color: dt('oxselectionbar.floating.border.color');
    border-radius: dt('oxselectionbar.floating.border.radius');
    background: dt('oxselectionbar.floating.background');
    box-shadow: dt('oxselectionbar.floating.shadow');
    animation: ox-selection-bar-in dt('oxselectionbar.floating.duration') ease-out;
    pointer-events: auto;
  }
  @keyframes ox-selection-bar-in {
    from { opacity: 0; transform: translateY(0.5rem); }
  }
  @media (prefers-reduced-motion: reduce) {
    .ox-selection-bar-floating .p-toolbar.ox-selection-bar-toolbar { animation: none; }
  }
`;

const classes = {
  root: ({ instance }: { instance: { floating(): boolean } }) => ['ox-selection-bar p-component', { 'ox-selection-bar-floating': instance.floating() }],
  toolbar: 'ox-selection-bar-toolbar',
  start: 'ox-selection-bar-start',
  count: 'ox-selection-bar-count',
  actions: 'ox-selection-bar-actions',
  end: 'ox-selection-bar-end',
};

@Injectable()
export class SelectionBarStyle extends OxStyle {
  override name = 'oxselectionbar';
  override tokens = selectionBarTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum SelectionBarClasses {
  root = 'ox-selection-bar',
  toolbar = 'ox-selection-bar-toolbar',
  start = 'ox-selection-bar-start',
  count = 'ox-selection-bar-count',
  actions = 'ox-selection-bar-actions',
  end = 'ox-selection-bar-end',
}
