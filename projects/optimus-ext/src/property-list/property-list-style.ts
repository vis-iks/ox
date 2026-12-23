import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { propertyListTokens } from './property-list-tokens';

/** The CSS of `ox-property-list`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-property-list {
    display: block;
    min-width: 0;
    font-size: dt('oxpropertylist.root.fontSize');
  }
  .ox-property-list-heading {
    margin: dt('oxpropertylist.heading.gap') 0 0.25rem;
    color: dt('oxpropertylist.heading.color');
    font-size: dt('oxpropertylist.heading.fontSize');
    font-weight: dt('oxpropertylist.heading.fontWeight');
  }
  .ox-property-list-heading:first-child { margin-top: 0; }
  .ox-property-list-list {
    display: grid;
    grid-template-columns: var(--ox-property-list-label, dt('oxpropertylist.label.width')) minmax(0, 1fr);
    margin: 0;
  }
  .ox-property-list-row { display: contents; }
  .ox-property-list-label,
  .ox-property-list-value {
    padding: dt('oxpropertylist.row.paddingY') 0;
    border-bottom: 1px solid dt('oxpropertylist.row.borderColor');
  }
  .ox-property-list-row:last-child > * { border-bottom: 0; }
  .ox-property-list-label {
    display: flex;
    align-items: center;
    gap: dt('oxpropertylist.label.gap');
    min-width: 0;
    padding-right: 0.75rem;
    color: dt('oxpropertylist.label.color');
  }
  .ox-property-list-label-text {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ox-property-list-value {
    display: flex;
    align-items: center;
    gap: dt('oxpropertylist.value.gap');
    min-width: 0;
    margin: 0;
  }
  .ox-property-list-value-chips { flex-wrap: wrap; gap: dt('oxpropertylist.chip.gap'); }
  .ox-property-list-value-mono .ox-property-list-text {
    font-family: dt('oxpropertylist.value.monoFontFamily');
    font-size: dt('oxpropertylist.value.monoFontSize');
  }
  .ox-property-list-text {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  a.ox-property-list-text { color: dt('oxpropertylist.link.color'); }
  .ox-property-list-text:has(+ .ox-property-list-note), .ox-property-list-note { align-self: baseline; }
  .ox-property-list-external { font-size: 0.625rem; }
  .ox-property-list-empty,
  .ox-property-list-note,
  .ox-property-list-copied {
    color: dt('oxpropertylist.muted.color');
    font-size: dt('oxpropertylist.muted.fontSize');
    white-space: nowrap;
  }
  .ox-property-list-chip.p-tag {
    padding: 0 dt('oxpropertylist.chip.paddingX');
    font-size: dt('oxpropertylist.chip.fontSize');
    line-height: dt('oxpropertylist.chip.lineHeight');
    white-space: nowrap;
  }
  /* The button takes no height of its own, so a row with one is as high as the others. */
  p-button.ox-property-list-copy { display: flex; margin-block: -0.5rem; }
  .ox-property-list-copy.p-button {
    flex: none;
    width: dt('oxpropertylist.copy.size');
    height: dt('oxpropertylist.copy.size');
    padding: 0;
    border-radius: dt('oxpropertylist.copy.borderRadius');
    color: dt('oxpropertylist.copy.color');
    opacity: dt('oxpropertylist.copy.opacity');
  }
  .ox-property-list-copy.p-button:hover,
  .ox-property-list-copy.p-button:focus-visible {
    background: dt('oxpropertylist.copy.hoverBackground');
    color: dt('oxpropertylist.copy.hoverColor');
    opacity: 1;
  }
  .ox-property-list-copy.p-button:focus-visible {
    outline: dt('oxpropertylist.copy.focusRing.width') dt('oxpropertylist.copy.focusRing.style') dt('oxpropertylist.copy.focusRing.color');
    outline-offset: dt('oxpropertylist.copy.focusRing.offset');
  }
  .ox-property-list-copy .pi { font-size: 0.75rem; }
  .ox-property-list-more {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    margin-top: 0.375rem;
    padding: 0.25rem 0;
    border: 0;
    background: none;
    color: dt('oxpropertylist.muted.color');
    font: inherit;
    cursor: pointer;
  }
  .ox-property-list-more:hover { color: dt('oxpropertylist.copy.hoverColor'); }
  .ox-property-list-more:focus-visible {
    outline: dt('oxpropertylist.copy.focusRing.width') dt('oxpropertylist.copy.focusRing.style') dt('oxpropertylist.copy.focusRing.color');
  }
  .ox-property-list-more .pi { font-size: 0.75rem; }
`;

const classes = {
  root: 'ox-property-list p-component',
  heading: 'ox-property-list-heading',
  list: 'ox-property-list-list',
  row: 'ox-property-list-row',
  label: 'ox-property-list-label',
  labelText: 'ox-property-list-label-text',
  value: ({ chips, mono }: { chips: boolean; mono: boolean }) => [
    'ox-property-list-value',
    { 'ox-property-list-value-chips': chips, 'ox-property-list-value-mono': mono },
  ],
  text: 'ox-property-list-text',
  external: 'ox-property-list-external',
  chip: 'ox-property-list-chip',
  empty: 'ox-property-list-empty',
  note: 'ox-property-list-note',
  copy: 'ox-property-list-copy',
  copied: 'ox-property-list-copied',
  more: 'ox-property-list-more',
};

@Injectable()
export class PropertyListStyle extends OxStyle {
  override name = 'oxpropertylist';
  override tokens = propertyListTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum PropertyListClasses {
  root = 'ox-property-list',
  heading = 'ox-property-list-heading',
  list = 'ox-property-list-list',
  row = 'ox-property-list-row',
  label = 'ox-property-list-label',
  labelText = 'ox-property-list-label-text',
  value = 'ox-property-list-value',
  text = 'ox-property-list-text',
  chip = 'ox-property-list-chip',
  empty = 'ox-property-list-empty',
  note = 'ox-property-list-note',
  copy = 'ox-property-list-copy',
  copied = 'ox-property-list-copied',
  more = 'ox-property-list-more',
}
