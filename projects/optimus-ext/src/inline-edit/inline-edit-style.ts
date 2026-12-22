import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { inlineEditTokens } from './inline-edit-tokens';

/** The CSS of `ox-inline-edit`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-inline-edit { display: block; position: relative; min-width: 0; }
  .ox-inline-edit-display {
    display: flex;
    align-items: center;
    gap: dt('oxinlineedit.display.gap');
    min-height: dt('oxinlineedit.display.minHeight');
    border-radius: dt('oxinlineedit.display.borderRadius');
    cursor: text;
  }
  .ox-inline-edit-display-end { justify-content: flex-end; font-variant-numeric: tabular-nums; }
  .ox-inline-edit-display:focus-visible {
    outline: dt('oxinlineedit.display.focus.ring.width') dt('oxinlineedit.display.focus.ring.style') dt('oxinlineedit.display.focus.ring.color');
    outline-offset: dt('oxinlineedit.display.focus.ring.offset');
  }
  .ox-inline-edit-text { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ox-inline-edit-pencil {
    flex: none;
    font-size: dt('oxinlineedit.pencil.fontSize');
    color: dt('oxinlineedit.pencil.color');
    opacity: dt('oxinlineedit.pencil.opacity');
  }
  .ox-inline-edit-display:hover .ox-inline-edit-pencil,
  .ox-inline-edit-display:focus-visible .ox-inline-edit-pencil { opacity: 1; }
  .ox-inline-edit-editor { display: block; min-width: 0; }
  .ox-inline-edit-field {
    width: 100%;
    min-width: 0;
    height: dt('oxinlineedit.field.height');
    padding-block: dt('oxinlineedit.field.paddingBlock');
    font: inherit;
  }
  .ox-inline-edit-problem {
    position: absolute;
    top: 100%;
    left: 0;
    z-index: 3;
    padding: dt('oxinlineedit.problem.padding');
    border: 1px solid dt('oxinlineedit.problem.borderColor');
    border-radius: dt('oxinlineedit.problem.borderRadius');
    background: dt('oxinlineedit.problem.background');
    color: dt('oxinlineedit.problem.color');
    font-size: dt('oxinlineedit.problem.fontSize');
    white-space: nowrap;
  }
`;

const classes = {
  root: 'ox-inline-edit p-component',
  display: ({ end }: { end: boolean }) => ['ox-inline-edit-display', { 'ox-inline-edit-display-end': end }],
  text: 'ox-inline-edit-text',
  pencil: 'ox-inline-edit-pencil',
  editor: 'ox-inline-edit-editor',
  field: 'ox-inline-edit-field',
  problem: 'ox-inline-edit-problem',
};

@Injectable()
export class InlineEditStyle extends OxStyle {
  override name = 'oxinlineedit';
  override tokens = inlineEditTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum InlineEditClasses {
  root = 'ox-inline-edit',
  display = 'ox-inline-edit-display',
  text = 'ox-inline-edit-text',
  pencil = 'ox-inline-edit-pencil',
  editor = 'ox-inline-edit-editor',
  field = 'ox-inline-edit-field',
  problem = 'ox-inline-edit-problem',
}
