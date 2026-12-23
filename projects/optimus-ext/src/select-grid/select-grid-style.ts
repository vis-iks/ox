import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { selectGridTokens } from './select-grid-tokens';

/** The CSS of `ox-select-grid`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-select-grid { display: grid; min-width: 0; font-size: dt('oxselectgrid.font.size'); }
  .ox-select-grid-tile {
    min-width: 0;
    padding: dt('oxselectgrid.tile.padding');
    border-radius: dt('oxselectgrid.tile.border.radius');
    outline-color: transparent;
    cursor: pointer;
    user-select: none;
    transition:
      background dt('oxselectgrid.transition.duration'),
      color dt('oxselectgrid.transition.duration'),
      outline-color dt('oxselectgrid.transition.duration'),
      box-shadow dt('oxselectgrid.transition.duration');
  }
  .ox-select-grid-tile:hover { background: dt('oxselectgrid.tile.hover.background'); color: dt('oxselectgrid.tile.hover.color'); }
  .ox-select-grid-tile:focus-visible {
    box-shadow: dt('oxselectgrid.tile.focus.ring.shadow');
    outline: dt('oxselectgrid.tile.focus.ring.width') dt('oxselectgrid.tile.focus.ring.style') dt('oxselectgrid.tile.focus.ring.color');
    outline-offset: dt('oxselectgrid.tile.focus.ring.offset');
  }
  .ox-select-grid-selected { background: dt('oxselectgrid.tile.selected.background'); color: dt('oxselectgrid.tile.selected.color'); }
  .ox-select-grid-selected:hover { background: dt('oxselectgrid.tile.selected.hover.background'); color: dt('oxselectgrid.tile.selected.hover.color'); }
  .ox-select-grid-thumb {
    position: relative;
    aspect-ratio: dt('oxselectgrid.thumb.aspect.ratio');
    overflow: hidden;
    border-radius: dt('oxselectgrid.thumb.border.radius');
    background: dt('oxselectgrid.thumb.background');
    transition: transform dt('oxselectgrid.transition.duration');
  }
  /* Selected: the picture draws in from the edges on the highlight, so the state shows in shape as well as colour. */
  .ox-select-grid-selected .ox-select-grid-thumb { transform: scale(dt('oxselectgrid.thumb.selected.scale')); }
  .ox-select-grid-current .ox-select-grid-thumb { outline: dt('oxselectgrid.thumb.current.ring.width') solid dt('oxselectgrid.thumb.current.ring.color'); outline-offset: 1px; }
  .ox-select-grid-image { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .ox-select-grid-meta { display: flex; flex-direction: column; min-width: 0; padding: dt('oxselectgrid.meta.padding'); }
  .ox-select-grid-title,
  .ox-select-grid-caption { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ox-select-grid-title { font-weight: dt('oxselectgrid.title.font.weight'); }
  .ox-select-grid-caption { color: dt('oxselectgrid.caption.color'); font-variant-numeric: tabular-nums; }
  .ox-select-grid-selected .ox-select-grid-caption { color: inherit; }
  @media (prefers-reduced-motion: reduce) {
    .ox-select-grid-tile,
    .ox-select-grid-thumb { transition: none; }
  }
`;

const classes = {
  root: 'ox-select-grid p-component',
  tile: ({ selected, current }: { selected: boolean; current: boolean }) => ['ox-select-grid-tile', { 'ox-select-grid-selected': selected, 'ox-select-grid-current': current }],
  thumb: 'ox-select-grid-thumb',
  image: 'ox-select-grid-image',
  meta: 'ox-select-grid-meta',
  title: 'ox-select-grid-title',
  caption: 'ox-select-grid-caption',
};

@Injectable()
export class SelectGridStyle extends OxStyle {
  override name = 'oxselectgrid';
  override tokens = selectGridTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum SelectGridClasses {
  root = 'ox-select-grid',
  tile = 'ox-select-grid-tile',
  thumb = 'ox-select-grid-thumb',
  image = 'ox-select-grid-image',
  meta = 'ox-select-grid-meta',
  title = 'ox-select-grid-title',
  caption = 'ox-select-grid-caption',
}
