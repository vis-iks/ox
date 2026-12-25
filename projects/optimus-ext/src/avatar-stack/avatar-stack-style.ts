import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { avatarStackTokens } from './avatar-stack-tokens';

/**
 * The CSS of `ox-avatar-stack`. Each avatar has a ring in the colour of the ground, so two that overlap stay two;
 * on another ground than the content's, set `--ox-avatar-stack-ground`.
 */
const style = `
  .ox-avatar-stack { display: inline-flex; flex: none; align-items: center; vertical-align: middle; }
  .ox-avatar-stack-person, .ox-avatar-stack-more { box-shadow: 0 0 0 dt('oxavatarstack.ring.width') var(--ox-avatar-stack-ground, dt('oxavatarstack.ring.color')); }
  .ox-avatar-stack-person { background: var(--ox-avatar-stack-ground, dt('oxavatarstack.ring.color')); }
  .ox-avatar-stack-person + .ox-avatar-stack-person, .ox-avatar-stack-person + .ox-avatar-stack-more { margin-inline-start: calc(var(--ox-person-avatar-size) * -1 * dt('oxavatarstack.overlap')); }
  .ox-avatar-stack-more .p-avatar.ox-person-avatar-face { background: dt('oxavatarstack.more.background'); color: dt('oxavatarstack.more.color'); font-variant-numeric: tabular-nums; }
`;

const classes = { root: 'ox-avatar-stack p-component', person: 'ox-avatar-stack-person', more: 'ox-avatar-stack-more' };

@Injectable()
export class AvatarStackStyle extends OxStyle {
  override name = 'oxavatarstack';
  override tokens = avatarStackTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum AvatarStackClasses {
  root = 'ox-avatar-stack',
  person = 'ox-avatar-stack-person',
  more = 'ox-avatar-stack-more',
}
