import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { justifiedGridTokens } from './justified-grid-tokens';

/** The CSS of `ox-justified-grid`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-justified-grid {
    position: relative;
    display: block;
    min-height: 0;
    overflow-x: hidden;
    overflow-y: auto;
    overscroll-behavior: contain;
    /* Room for the scrollbar is kept, so the layout does not jump when the list grows past the view. */
    scrollbar-gutter: stable;
  }
  .ox-justified-grid-content {
    position: relative;
    contain: strict;
    width: 100%;
  }
  .ox-justified-grid-header {
    position: absolute;
    top: 0;
    left: 0;
    display: flex;
    align-items: flex-end;
    gap: dt('oxjustifiedgrid.header.gap');
    width: 100%;
    padding-bottom: dt('oxjustifiedgrid.header.padding.bottom');
    box-sizing: border-box;
    color: dt('oxjustifiedgrid.header.color');
  }
  .ox-justified-grid-header-month .ox-justified-grid-header-label {
    font-size: dt('oxjustifiedgrid.header.month.font.size');
    font-weight: dt('oxjustifiedgrid.header.month.font.weight');
  }
  .ox-justified-grid-header-day .ox-justified-grid-header-label {
    color: dt('oxjustifiedgrid.header.day.color');
    font-size: dt('oxjustifiedgrid.header.day.font.size');
    font-weight: dt('oxjustifiedgrid.header.day.font.weight');
  }
  .ox-justified-grid-header:hover .ox-justified-grid-check-group,
  .ox-justified-grid-check-group[aria-checked='true'] {
    opacity: 1;
  }
  .ox-justified-grid-tile {
    position: absolute;
    top: 0;
    left: 0;
    display: block;
    overflow: hidden;
    border-radius: dt('oxjustifiedgrid.tile.border.radius');
    background: dt('oxjustifiedgrid.tile.background');
    color: inherit;
    outline: none;
    contain: strict;
  }
  .ox-justified-grid-tile:focus-visible,
  .ox-justified-grid-tile-current {
    box-shadow: inset 0 0 0 dt('oxjustifiedgrid.tile.ring.width') dt('oxjustifiedgrid.tile.ring.color');
  }
  .ox-justified-grid-tile:hover .ox-justified-grid-check,
  .ox-justified-grid-tile:focus-visible .ox-justified-grid-check {
    opacity: 1;
  }
  /* A darker veil at the top while hovered, so the white check reads on a light picture. */
  .ox-justified-grid-tile::before {
    content: '';
    position: absolute;
    inset: 0 0 auto;
    z-index: 1;
    height: dt('oxjustifiedgrid.tile.veil.height');
    background: linear-gradient(dt('oxjustifiedgrid.tile.veil.color'), transparent);
    opacity: 0;
    pointer-events: none;
    transition: opacity dt('oxjustifiedgrid.tile.transition.duration');
  }
  .ox-justified-grid-tile:hover::before {
    opacity: 1;
  }
  .ox-justified-grid-picture {
    position: absolute;
    inset: 0;
    display: block;
    transition: inset dt('oxjustifiedgrid.tile.transition.duration') ease-out;
  }
  @media (prefers-reduced-motion: reduce) {
    .ox-justified-grid-picture {
      transition: none;
    }
  }
  .ox-justified-grid-picture > * {
    width: 100%;
    height: 100%;
  }
  /* Selected: the picture draws in from the edges on a highlight ground, the check filled. */
  .ox-justified-grid-tile-selected {
    background: dt('oxjustifiedgrid.selected.background');
  }
  .ox-justified-grid-tile-selected .ox-justified-grid-picture {
    inset: dt('oxjustifiedgrid.picture.selected.inset');
    overflow: hidden;
    border-radius: dt('oxjustifiedgrid.tile.border.radius');
  }
  .ox-justified-grid-tile-selected .ox-justified-grid-check {
    opacity: 1;
    border-color: dt('oxjustifiedgrid.check.checked.border.color');
    background: dt('oxjustifiedgrid.check.checked.background');
    color: dt('oxjustifiedgrid.check.checked.color');
  }
  .ox-justified-grid-check {
    position: absolute;
    top: dt('oxjustifiedgrid.check.offset');
    left: dt('oxjustifiedgrid.check.offset');
    z-index: 2;
    display: inline-grid;
    place-items: center;
    width: dt('oxjustifiedgrid.check.size');
    height: dt('oxjustifiedgrid.check.size');
    box-sizing: border-box;
    border: dt('oxjustifiedgrid.check.border.width') solid dt('oxjustifiedgrid.check.border.color');
    border-radius: 50%;
    background: dt('oxjustifiedgrid.check.background');
    color: dt('oxjustifiedgrid.check.color');
    opacity: 0;
    cursor: pointer;
    transition: opacity dt('oxjustifiedgrid.tile.transition.duration');
  }
  .ox-justified-grid-check svg {
    width: dt('oxjustifiedgrid.check.icon.size');
    height: dt('oxjustifiedgrid.check.icon.size');
  }
  .ox-justified-grid-check-shown {
    opacity: 1;
  }
  .ox-justified-grid-check-group {
    position: static;
    margin-bottom: 0.125rem;
    border-color: dt('oxjustifiedgrid.check.group.border.color');
    background: none;
  }
  .ox-justified-grid-check-group[aria-checked='true'] {
    border-color: dt('oxjustifiedgrid.check.checked.border.color');
    background: dt('oxjustifiedgrid.check.checked.background');
    color: dt('oxjustifiedgrid.check.checked.color');
  }
  .ox-justified-grid-empty {
    margin: 0;
    padding: dt('oxjustifiedgrid.empty.padding');
    color: dt('oxjustifiedgrid.empty.color');
    text-align: center;
  }
`;

const classes = {
  root: 'ox-justified-grid p-component',
  content: 'ox-justified-grid-content',
  header: ({ kind }: { kind?: string }) => ['ox-justified-grid-header', `ox-justified-grid-header-${kind ?? 'day'}`],
  headerLabel: 'ox-justified-grid-header-label',
  headerCheck: 'ox-justified-grid-check ox-justified-grid-check-group',
  tile: ({ selected, current }: { selected?: boolean; current?: boolean }) => [
    'ox-justified-grid-tile',
    { 'ox-justified-grid-tile-selected': !!selected, 'ox-justified-grid-tile-current': !!current },
  ],
  picture: 'ox-justified-grid-picture',
  check: ({ shown }: { shown?: boolean }) => ['ox-justified-grid-check', { 'ox-justified-grid-check-shown': !!shown }],
  empty: 'ox-justified-grid-empty',
};

@Injectable()
export class JustifiedGridStyle extends OxStyle {
  override name = 'oxjustifiedgrid';
  override tokens = justifiedGridTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum JustifiedGridClasses {
  root = 'ox-justified-grid',
  content = 'ox-justified-grid-content',
  header = 'ox-justified-grid-header',
  headerLabel = 'ox-justified-grid-header-label',
  headerCheck = 'ox-justified-grid-check-group',
  tile = 'ox-justified-grid-tile',
  picture = 'ox-justified-grid-picture',
  check = 'ox-justified-grid-check',
  empty = 'ox-justified-grid-empty',
}
