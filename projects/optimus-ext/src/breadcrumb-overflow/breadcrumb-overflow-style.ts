import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { breadcrumbOverflowTokens } from './breadcrumb-overflow-tokens';

/**
 * The CSS of `p-breadcrumb[oxOverflow]`: the trail stays on one line, every level keeps its width and
 * only the current page gives way (to an ellipsis), so a trail that does not fit overflows and the
 * middle folds.
 */
const style = `
  .p-breadcrumb.ox-breadcrumb-overflow {
    display: block;
    min-width: 0;
  }
  .ox-breadcrumb-overflow .p-breadcrumb-list {
    flex-wrap: nowrap;
    min-width: 0;
    overflow: hidden;
  }
  .ox-breadcrumb-overflow .p-breadcrumb-item,
  .ox-breadcrumb-overflow .p-breadcrumb-separator {
    flex: none;
    white-space: nowrap;
  }
  .ox-breadcrumb-overflow .p-breadcrumb-item:last-child {
    flex: 0 1 auto;
    min-width: dt('oxbreadcrumboverflow.current.min.width');
    overflow: hidden;
  }
  .ox-breadcrumb-overflow .p-breadcrumb-item:last-child .p-breadcrumb-item-link {
    min-width: 0;
  }
  .ox-breadcrumb-overflow .p-breadcrumb-item:last-child .p-breadcrumb-item-label {
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .ox-breadcrumb-overflow .ox-breadcrumb-overflow-more .p-breadcrumb-item-link {
    padding: dt('oxbreadcrumboverflow.more.padding');
    border: 1px solid dt('oxbreadcrumboverflow.more.border.color');
    border-radius: dt('oxbreadcrumboverflow.more.border.radius');
    color: dt('oxbreadcrumboverflow.more.color');
    cursor: pointer;
  }
  .ox-breadcrumb-overflow .ox-breadcrumb-overflow-more .p-breadcrumb-item-link:hover {
    background: dt('oxbreadcrumboverflow.more.hover.background');
  }
  .ox-breadcrumb-overflow .ox-breadcrumb-overflow-more .p-breadcrumb-item-link:focus-visible {
    outline: dt('oxbreadcrumboverflow.more.focus.ring.width') solid dt('oxbreadcrumboverflow.more.focus.ring.color');
    outline-offset: dt('oxbreadcrumboverflow.more.focus.ring.offset');
  }
`;

const classes = {
  root: 'ox-breadcrumb-overflow',
};

@Injectable()
export class BreadcrumbOverflowStyle extends OxStyle {
  override name = 'oxbreadcrumboverflow';
  override tokens = breadcrumbOverflowTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum BreadcrumbOverflowClasses {
  root = 'ox-breadcrumb-overflow',
  more = 'ox-breadcrumb-overflow-more',
}
