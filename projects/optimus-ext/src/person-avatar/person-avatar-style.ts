import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { personAvatarTokens } from './person-avatar-tokens';

/** The CSS of `ox-person-avatar`. One length, `--ox-person-avatar-size`, sets the circle and the letters in it. */
const style = `
  .ox-person-avatar { position: relative; display: inline-flex; flex: none; width: var(--ox-person-avatar-size); height: var(--ox-person-avatar-size); border-radius: 50%; vertical-align: middle; --ox-person-avatar-size: dt('oxpersonavatar.size'); }
  .ox-person-avatar-small { --ox-person-avatar-size: dt('oxpersonavatar.small.size'); }
  .ox-person-avatar-large { --ox-person-avatar-size: dt('oxpersonavatar.large.size'); }
  .ox-person-avatar-xlarge { --ox-person-avatar-size: dt('oxpersonavatar.xlarge.size'); }
  /* The letters grow slower than the circle: two of them have to fit in a small one, and need no more than half of a large one. */
  .p-avatar.ox-person-avatar-face { box-sizing: border-box; width: 100%; height: 100%; font-size: calc(0.25rem + var(--ox-person-avatar-size) * 0.28); line-height: 1; user-select: none; }
  .ox-person-avatar-face img { object-fit: cover; }
  .ox-person-avatar-face .p-avatar-icon { width: 1em; height: 1em; font-size: inherit; }
  .p-avatar.ox-person-avatar-nobody { border: 1px dashed dt('oxpersonavatar.nobody.border.color'); background: transparent; color: dt('oxpersonavatar.nobody.color'); }
`;

type Instance = { instance: { named(): string | null; nobody(): boolean } };

const classes = {
  root: ({ instance }: Instance) => ['ox-person-avatar p-component', instance.named() && `ox-person-avatar-${instance.named()}`],
  face: ({ instance }: Instance) => ['ox-person-avatar-face', { 'ox-person-avatar-nobody': instance.nobody() }],
};

@Injectable()
export class PersonAvatarStyle extends OxStyle {
  override name = 'oxpersonavatar';
  override tokens = personAvatarTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum PersonAvatarClasses {
  root = 'ox-person-avatar',
  face = 'ox-person-avatar-face',
  nobody = 'ox-person-avatar-nobody',
}
