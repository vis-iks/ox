import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { kbdTokens } from './kbd-tokens';

/** The CSS of `ox-kbd`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-kbd {
    display: inline-flex;
    align-items: center;
    gap: dt('oxkbd.root.gap');
    vertical-align: middle;
  }
  .ox-kbd-key {
    min-width: dt('oxkbd.key.min.width');
    padding: dt('oxkbd.key.padding');
    border-style: solid;
    border-color: dt('oxkbd.key.border.color');
    border-width: dt('oxkbd.key.border.width');
    border-radius: dt('oxkbd.key.border.radius');
    background: dt('oxkbd.key.background');
    color: dt('oxkbd.key.color');
    font-family: inherit;
    font-size: dt('oxkbd.key.font.size');
    line-height: dt('oxkbd.key.line.height');
    text-align: center;
    box-sizing: border-box;
  }
  .ox-kbd-separator {
    color: dt('oxkbd.separator.color');
    font-size: dt('oxkbd.separator.font.size');
  }
`;

const classes = {
  root: 'ox-kbd p-component',
  key: 'ox-kbd-key',
  separator: 'ox-kbd-separator',
};

@Injectable()
export class KbdStyle extends OxStyle {
  override name = 'oxkbd';
  override tokens = kbdTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum KbdClasses {
  root = 'ox-kbd',
  key = 'ox-kbd-key',
  separator = 'ox-kbd-separator',
}
