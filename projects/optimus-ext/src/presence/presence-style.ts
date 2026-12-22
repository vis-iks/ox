import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { presenceTokens } from './presence-tokens';

/** The CSS of `p-avatar-group[oxPresence]`: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-presence {
    align-items: center;
    gap: dt('oxpresence.gap');
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .ox-presence-item {
    display: inline-flex;
    border-radius: 50%;
  }
  /* Active: a ring set off from the avatar by a gap, in the person's colour when the item has one, so it is not a colour change alone. */
  .ox-presence-active {
    box-shadow:
      0 0 0 dt('oxpresence.ring.offset') dt('oxpresence.ring.offsetColor'),
      0 0 0 calc(dt('oxpresence.ring.offset') + dt('oxpresence.ring.width')) var(--ox-presence-color, dt('oxpresence.ring.color'));
  }
  .p-avatar.ox-presence-more {
    width: auto;
    min-width: dt('oxpresence.more.minWidth');
    padding: dt('oxpresence.more.padding');
    border-radius: calc(dt('oxpresence.more.minWidth') / 2);
    background: dt('oxpresence.more.background');
    color: dt('oxpresence.more.color');
    font-size: dt('oxpresence.more.fontSize');
    font-weight: dt('oxpresence.more.fontWeight');
  }
`;

const classes = {
  root: 'ox-presence',
  item: 'ox-presence-item',
  active: 'ox-presence-active',
  more: 'ox-presence-more',
};

@Injectable()
export class PresenceStyle extends OxStyle {
  override name = 'oxpresence';
  override tokens = presenceTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum PresenceClasses {
  root = 'ox-presence',
  item = 'ox-presence-item',
  active = 'ox-presence-active',
  more = 'ox-presence-more',
}
