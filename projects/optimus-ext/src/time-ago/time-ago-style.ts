import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { timeAgoTokens } from './time-ago-tokens';

/** The CSS of `ox-time-ago`: it is text among text. */
const style = `
  .ox-time-ago { white-space: dt('oxtimeago.white.space'); }
`;

const classes = { root: 'ox-time-ago', time: 'ox-time-ago-time' };

@Injectable()
export class TimeAgoStyle extends OxStyle {
  override name = 'oxtimeago';
  override tokens = timeAgoTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum TimeAgoClasses {
  root = 'ox-time-ago',
  time = 'ox-time-ago-time',
}
