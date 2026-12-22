import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { toolRailTokens } from './tool-rail-tokens';

/** The CSS of `ox-tool-rail`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-tool-rail { display: inline-flex; flex-direction: column; align-items: center; gap: dt('oxtoolrail.root.gap'); width: fit-content; }
  .ox-tool-rail-horizontal { flex-direction: row; }
  .ox-tool-rail-card {
    padding: dt('oxtoolrail.card.padding');
    border: 1px solid dt('oxtoolrail.card.borderColor');
    border-radius: dt('oxtoolrail.card.borderRadius');
    background: dt('oxtoolrail.card.background');
    box-shadow: dt('oxtoolrail.card.shadow');
    pointer-events: auto;
  }
  /* A field's height and square, whatever the preset draws a small button at; .p-button-icon-only too, or the preset's own width rule wins. */
  .p-button.ox-tool-rail-button.p-button-icon-only {
    width: dt('oxtoolrail.button.size');
    height: dt('oxtoolrail.button.size');
    min-height: dt('oxtoolrail.button.size');
  }
  .p-button.ox-tool-rail-button-active, .p-button.ox-tool-rail-button-active:not(:disabled):hover { background: dt('oxtoolrail.button.activeBackground'); color: dt('oxtoolrail.button.activeColor'); }
  .ox-tool-rail-divider { flex: none; width: dt('oxtoolrail.divider.length'); height: 1px; margin: dt('oxtoolrail.divider.margin') 0; background: dt('oxtoolrail.divider.color'); }
  .ox-tool-rail-horizontal .ox-tool-rail-divider { width: 1px; height: dt('oxtoolrail.divider.length'); margin: 0 dt('oxtoolrail.divider.margin'); }
`;

const classes = {
  root: ({ instance }: { instance: { orientation(): string; card(): boolean } }) => ['ox-tool-rail p-component', `ox-tool-rail-${instance.orientation()}`, { 'ox-tool-rail-card': instance.card() }],
  button: ({ active }: { active: boolean }) => ['ox-tool-rail-button', { 'ox-tool-rail-button-active': active }],
  divider: 'ox-tool-rail-divider',
};

@Injectable()
export class ToolRailStyle extends OxStyle {
  override name = 'oxtoolrail';
  override tokens = toolRailTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum ToolRailClasses {
  root = 'ox-tool-rail',
  button = 'ox-tool-rail-button',
  divider = 'ox-tool-rail-divider',
}
