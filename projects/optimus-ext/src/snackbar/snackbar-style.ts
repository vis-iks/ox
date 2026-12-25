import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { snackbarTokens } from './snackbar-tokens';

/** The CSS of `ox-snackbar`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  /* The whole width, so that the bar is in the middle; only the bar itself takes the pointer. */
  .ox-snackbar {
    position: fixed;
    inset-inline: 0;
    inset-block-end: calc(dt('oxsnackbar.inset') + env(safe-area-inset-bottom, 0px));
    z-index: dt('oxsnackbar.z.index');
    display: flex;
    justify-content: center;
    padding-inline: 1rem;
    pointer-events: none;
  }
  .ox-snackbar-bar {
    display: flex;
    align-items: center;
    gap: dt('oxsnackbar.bar.gap');
    box-sizing: border-box;
    min-width: 0;
    max-width: dt('oxsnackbar.bar.max.width');
    min-height: dt('oxsnackbar.bar.min.height');
    padding: dt('oxsnackbar.bar.padding');
    border: 1px solid dt('oxsnackbar.bar.border.color');
    border-radius: dt('oxsnackbar.bar.border.radius');
    background: dt('oxsnackbar.bar.background');
    color: dt('oxsnackbar.bar.color');
    box-shadow: dt('oxsnackbar.bar.shadow');
    pointer-events: auto;
    animation: ox-snackbar-in dt('oxsnackbar.bar.duration') ease-out;
  }
  .ox-snackbar-text { min-width: 0; margin-inline-end: auto; padding-inline-end: 0.5rem; overflow-wrap: anywhere; }
  .ox-snackbar-bar p-button { flex: none; }
  @keyframes ox-snackbar-in { from { opacity: 0; transform: translateY(0.5rem); } }
  @media (prefers-reduced-motion: reduce) { .ox-snackbar-bar { animation: none; } }
`;

const classes = { root: 'ox-snackbar p-component', bar: 'ox-snackbar-bar', text: 'ox-snackbar-text', action: 'ox-snackbar-action', close: 'ox-snackbar-close' };

@Injectable()
export class SnackbarStyle extends OxStyle {
  override name = 'oxsnackbar';
  override tokens = snackbarTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum SnackbarClasses {
  root = 'ox-snackbar',
  bar = 'ox-snackbar-bar',
  text = 'ox-snackbar-text',
  action = 'ox-snackbar-action',
  close = 'ox-snackbar-close',
}
