import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { storyPagingTokens } from './story-paging-tokens';

/**
 * The CSS of `p-galleria[oxStoryPaging]`. The page bars are Galleria's own indicators, restyled:
 * a thin bar per item, filled up to the current one (the bars after it stay dim).
 */
const style = `
  .ox-story-paging {
    position: relative;
    outline: none;
  }
  /* A pager fills what holds it (a card's picture area): every level down to the item is as tall as the host. */
  .ox-story-paging,
  .ox-story-paging .p-galleria,
  .ox-story-paging .p-galleria-content,
  .ox-story-paging .p-galleria-items-container,
  .ox-story-paging .p-galleria-items,
  .ox-story-paging .p-galleria-item {
    display: block;
    width: 100%;
    height: 100%;
  }
  .ox-story-paging .p-galleria {
    border: 0;
    border-radius: 0;
    background: transparent;
  }
  .ox-story-paging:focus-visible {
    outline: 2px solid dt('oxstorypaging.focusRing.color');
    outline-offset: -2px;
  }
  .ox-story-paging .p-galleria.p-galleria-inset-indicators .p-galleria-indicator-list {
    gap: dt('oxstorypaging.bar.gap');
    padding: dt('oxstorypaging.padding');
    background: transparent;
    pointer-events: none;
  }
  .ox-story-paging .p-galleria.p-galleria-inset-indicators .p-galleria-indicator {
    flex: 1 1 0;
  }
  .ox-story-paging .p-galleria.p-galleria-inset-indicators .p-galleria-indicator-button {
    width: 100%;
    height: dt('oxstorypaging.bar.height');
    border-radius: dt('oxstorypaging.bar.borderRadius');
    background: dt('oxstorypaging.bar.activeBackground');
  }
  .ox-story-paging .p-galleria.p-galleria-inset-indicators .p-galleria-indicator[data-p-active='true'] ~ .p-galleria-indicator .p-galleria-indicator-button {
    background: dt('oxstorypaging.bar.background');
  }
  .ox-story-paging .p-galleria.p-galleria-inset-indicators .p-galleria-indicator-button,
  .ox-story-paging .p-galleria.p-galleria-inset-indicators .p-galleria-indicator-button:hover {
    transition: none;
  }
  .ox-story-paging-live {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
`;

const classes = {
  root: 'ox-story-paging',
  live: 'ox-story-paging-live',
};

@Injectable()
export class StoryPagingStyle extends OxStyle {
  override name = 'oxstorypaging';
  override tokens = storyPagingTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum StoryPagingClasses {
  root = 'ox-story-paging',
  live = 'ox-story-paging-live',
}
