import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { signaturePadTokens } from './signature-pad-tokens';

/** The CSS of `ox-signature-pad`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-signature-pad {
    display: flex;
    flex-direction: column;
    gap: dt('oxsignaturepad.root.gap');
    min-width: 0;
  }
  .ox-signature-pad-surface {
    position: relative;
    height: dt('oxsignaturepad.surface.height');
    border: 1px dashed dt('oxsignaturepad.surface.border.color');
    border-radius: dt('oxsignaturepad.surface.border.radius');
    background: dt('oxsignaturepad.surface.background');
    overflow: hidden;
  }
  .ox-signature-pad-compact .ox-signature-pad-surface {
    height: dt('oxsignaturepad.compact.height');
    max-width: dt('oxsignaturepad.compact.max.width');
  }
  .ox-signature-pad-canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    color: dt('oxsignaturepad.ink.color');
    touch-action: none;
    cursor: crosshair;
  }
  .ox-signature-pad-canvas:focus-visible {
    outline: dt('oxsignaturepad.surface.focus.ring.width') dt('oxsignaturepad.surface.focus.ring.style') dt('oxsignaturepad.surface.focus.ring.color');
    outline-offset: -2px;
  }
  .ox-signature-pad-line {
    position: absolute;
    left: 1.25rem;
    right: 1.25rem;
    bottom: 2rem;
    border-bottom: 1px solid dt('oxsignaturepad.line.color');
    pointer-events: none;
  }
  .ox-signature-pad-x {
    position: absolute;
    left: 0;
    bottom: 0.125rem;
    color: dt('oxsignaturepad.line.color');
    font-size: 1rem;
  }
  .ox-signature-pad-hint {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0 1rem 1.5rem;
    color: dt('oxsignaturepad.hint.color');
    font-size: dt('oxsignaturepad.hint.font.size');
    text-align: center;
    pointer-events: none;
  }
  .ox-signature-pad-actions {
    display: flex;
    align-items: center;
    gap: dt('oxsignaturepad.actions.gap');
  }
  .ox-signature-pad-sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .ox-signature-pad.p-disabled .ox-signature-pad-canvas { cursor: default; opacity: 0.6; }
`;

const classes = {
  root: ({ instance }: { instance: { compact(): boolean; $disabled(): boolean } }) => [
    'ox-signature-pad p-component',
    { 'ox-signature-pad-compact': instance.compact(), 'p-disabled': instance.$disabled() },
  ],
  surface: 'ox-signature-pad-surface',
  canvas: 'ox-signature-pad-canvas',
  line: 'ox-signature-pad-line',
  x: 'ox-signature-pad-x',
  hint: 'ox-signature-pad-hint',
  actions: 'ox-signature-pad-actions',
  srOnly: 'ox-signature-pad-sr-only',
};

@Injectable()
export class SignaturePadStyle extends OxStyle {
  override name = 'oxsignaturepad';
  override tokens = signaturePadTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum SignaturePadClasses {
  root = 'ox-signature-pad',
  compact = 'ox-signature-pad-compact',
  surface = 'ox-signature-pad-surface',
  canvas = 'ox-signature-pad-canvas',
  line = 'ox-signature-pad-line',
  x = 'ox-signature-pad-x',
  hint = 'ox-signature-pad-hint',
  actions = 'ox-signature-pad-actions',
}
