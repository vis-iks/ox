import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { referenceChipTokens } from './reference-chip-tokens';

/** The CSS of `oxReferenceChip`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-reference-chip {
    display: inline-flex;
    align-items: baseline;
    gap: dt('oxreferencechip.gap');
    box-sizing: border-box;
    max-width: 100%;
    padding: dt('oxreferencechip.padding');
    border: 1px solid dt('oxreferencechip.border.color');
    border-radius: dt('oxreferencechip.border.radius');
    background: dt('oxreferencechip.background');
    color: dt('oxreferencechip.color');
    font: inherit;
    line-height: 1.4;
    text-decoration: none;
    vertical-align: baseline;
    cursor: pointer;
    transition: background dt('oxreferencechip.transition.duration');
  }
  .ox-reference-chip:hover { background: dt('oxreferencechip.hover.background'); }
  .ox-reference-chip-icon { flex: none; font-size: 0.875em; }
  .ox-reference-chip-success { color: dt('oxreferencechip.icon.success'); }
  .ox-reference-chip-info { color: dt('oxreferencechip.icon.info'); }
  .ox-reference-chip-warn { color: dt('oxreferencechip.icon.warn'); }
  .ox-reference-chip-danger { color: dt('oxreferencechip.icon.danger'); }
  .ox-reference-chip-secondary { color: dt('oxreferencechip.icon.secondary'); }
  .ox-reference-chip-label { overflow: hidden; font-weight: 500; text-overflow: ellipsis; white-space: nowrap; }
  .ox-reference-chip-number { flex: none; color: dt('oxreferencechip.number.color'); }
  .ox-reference-chip-status { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .ox-reference-chip { outline-color: transparent; }
  .ox-reference-chip:focus-visible {
    box-shadow: dt('oxreferencechip.focus.ring.shadow');
    outline: dt('oxreferencechip.focus.ring.width') dt('oxreferencechip.focus.ring.style') dt('oxreferencechip.focus.ring.color');
    outline-offset: dt('oxreferencechip.focus.ring.offset');
  }
  @media (prefers-reduced-motion: reduce) { .ox-reference-chip { transition: none; } }
`;

const classes = {
  root: 'ox-reference-chip p-component',
  icon: ({ severity }: { severity: string }) => ['ox-reference-chip-icon', `ox-reference-chip-${severity}`],
  label: 'ox-reference-chip-label',
  number: 'ox-reference-chip-number',
  status: 'ox-reference-chip-status',
};

@Injectable()
export class ReferenceChipStyle extends OxStyle {
  override name = 'oxreferencechip';
  override tokens = referenceChipTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum ReferenceChipClasses {
  root = 'ox-reference-chip',
  icon = 'ox-reference-chip-icon',
  label = 'ox-reference-chip-label',
  number = 'ox-reference-chip-number',
  status = 'ox-reference-chip-status',
}
