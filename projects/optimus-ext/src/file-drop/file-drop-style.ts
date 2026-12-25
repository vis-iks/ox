import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import type { OxFileDrop } from './file-drop';
import type { OxFileTarget } from './file-target';
import { fileDropTokens } from './file-drop-tokens';

/** The CSS of `ox-file-drop` and `oxFileTarget`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-file-drop { display: grid; grid-template-columns: minmax(0, 1fr); gap: dt('oxfiledrop.gap'); }
  .ox-file-drop-box {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: dt('oxfiledrop.box.gap');
    box-sizing: border-box;
    min-width: 0;
    height: 100%;
    padding: dt('oxfiledrop.box.padding');
    border: 1px dashed dt('oxfiledrop.box.border.color');
    border-radius: dt('oxfiledrop.box.border.radius');
    background: dt('oxfiledrop.box.background');
    color: dt('oxfiledrop.box.color');
    outline-color: transparent;
    text-align: center;
    cursor: pointer;
    transition: background dt('oxfiledrop.transition.duration'), border-color dt('oxfiledrop.transition.duration'), color dt('oxfiledrop.transition.duration'), outline-color dt('oxfiledrop.transition.duration');
  }
  .ox-file-drop-small .ox-file-drop-box { flex-direction: row; justify-content: flex-start; padding: dt('oxfiledrop.box.small.padding'); text-align: start; }
  .ox-file-drop-box:hover { border-color: dt('oxfiledrop.box.hover.border.color'); background: dt('oxfiledrop.box.hover.background'); }
  .ox-file-drop-box:has(:focus-visible) {
    box-shadow: dt('oxfiledrop.box.focus.ring.shadow');
    outline: dt('oxfiledrop.box.focus.ring.width') dt('oxfiledrop.box.focus.ring.style') dt('oxfiledrop.box.focus.ring.color');
    outline-offset: dt('oxfiledrop.box.focus.ring.offset');
  }
  .ox-file-drop-disabled .ox-file-drop-box { border-color: dt('oxfiledrop.box.border.color'); background: dt('oxfiledrop.box.disabled.background'); color: dt('oxfiledrop.box.disabled.color'); cursor: default; }
  .ox-file-drop-box.ox-file-target-over { border-color: dt('oxfiledrop.box.over.border.color'); background: dt('oxfiledrop.box.over.background'); color: dt('oxfiledrop.box.over.color'); }
  /* There for the keyboard and for a screen reader; the pointer has the whole box. */
  .ox-file-drop-input { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; border: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .ox-file-drop-icon { display: grid; flex: none; place-items: center; color: dt('oxfiledrop.icon.color'); font-size: dt('oxfiledrop.icon.size'); transition: color dt('oxfiledrop.transition.duration'); }
  .ox-file-drop-icon > .pi { font-size: inherit; }
  .ox-file-drop-icon > svg { width: 1em; height: 1em; }
  .ox-file-drop-small .ox-file-drop-icon { font-size: dt('oxfiledrop.icon.small.size'); }
  .ox-file-drop-text { display: grid; gap: 0.25rem; min-width: 0; overflow-wrap: anywhere; }
  .ox-file-drop-small .ox-file-drop-text { display: flex; flex: 1; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 0 0.75rem; }
  .ox-file-drop-label { color: dt('oxfiledrop.label.color'); font-weight: dt('oxfiledrop.label.font.weight'); transition: color dt('oxfiledrop.transition.duration'); }
  .ox-file-drop-hint { color: dt('oxfiledrop.hint.color'); font-size: dt('oxfiledrop.hint.font.size'); transition: color dt('oxfiledrop.transition.duration'); }
  .ox-file-drop-disabled :is(.ox-file-drop-icon, .ox-file-drop-label, .ox-file-drop-hint),
  .ox-file-target-over :is(.ox-file-drop-icon, .ox-file-drop-label, .ox-file-drop-hint) { color: inherit; }
  .ox-file-drop-refused { margin: 0; color: dt('oxfiledrop.refused.color'); font-size: dt('oxfiledrop.refused.font.size'); overflow-wrap: anywhere; }
  /* Nobody drags a file with a finger. */
  @media (hover: none) and (pointer: coarse) { .ox-file-drop-or { display: none; } }

  .ox-file-target { position: relative; }
  .ox-file-target-over:not(.ox-file-drop-box)::after {
    content: attr(data-ox-drop-label);
    position: absolute;
    inset: 0;
    z-index: dt('oxfiledrop.veil.z.index');
    display: grid;
    place-content: center;
    box-sizing: border-box;
    padding: 0.5rem;
    border: 2px dashed dt('oxfiledrop.veil.border.color');
    border-radius: dt('oxfiledrop.veil.border.radius');
    background: dt('oxfiledrop.veil.background');
    color: dt('oxfiledrop.veil.color');
    font-weight: dt('oxfiledrop.veil.font.weight');
    text-align: center;
    pointer-events: none;
  }
  @media (prefers-reduced-motion: reduce) { .ox-file-drop * { transition: none; } }
`;

const classes = {
  root: ({ instance }: { instance: OxFileDrop }) => ['ox-file-drop p-component', { 'ox-file-drop-small': instance.size() === 'small', 'ox-file-drop-disabled': instance.disabled() }],
  box: 'ox-file-drop-box',
  input: 'ox-file-drop-input',
  icon: 'ox-file-drop-icon',
  text: 'ox-file-drop-text',
  label: 'ox-file-drop-label',
  or: 'ox-file-drop-or',
  hint: 'ox-file-drop-hint',
  refused: 'ox-file-drop-refused',
  target: ({ instance }: { instance: OxFileTarget }) => ['ox-file-target', { 'ox-file-target-over': instance.over() }],
};

@Injectable()
export class FileDropStyle extends OxStyle {
  override name = 'oxfiledrop';
  override tokens = fileDropTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum FileDropClasses {
  root = 'ox-file-drop',
  box = 'ox-file-drop-box',
  input = 'ox-file-drop-input',
  icon = 'ox-file-drop-icon',
  text = 'ox-file-drop-text',
  label = 'ox-file-drop-label',
  or = 'ox-file-drop-or',
  hint = 'ox-file-drop-hint',
  refused = 'ox-file-drop-refused',
  target = 'ox-file-target',
}
