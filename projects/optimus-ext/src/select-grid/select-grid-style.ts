import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { selectGridTokens } from './select-grid-tokens';

/** The CSS of `ox-select-grid`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-select-grid { display: grid; min-width: 0; font-size: dt('oxselectgrid.root.fontSize'); }
  .ox-select-grid-tile {
    min-width: 0;
    padding: dt('oxselectgrid.tile.padding');
    border: 1px solid transparent;
    border-radius: dt('oxselectgrid.tile.borderRadius');
    cursor: pointer;
    user-select: none;
  }
  .ox-select-grid-tile:hover { background: dt('oxselectgrid.tile.hoverBackground'); }
  .ox-select-grid-tile:focus-visible { outline: 2px solid dt('oxselectgrid.tile.focusRingColor'); outline-offset: 1px; }
  .ox-select-grid-selected { border-color: dt('oxselectgrid.tile.selectedBorderColor'); background: dt('oxselectgrid.tile.selectedBackground'); }
  .ox-select-grid-current .ox-select-grid-thumb { outline: 2px solid dt('oxselectgrid.tile.focusRingColor'); outline-offset: -1px; }
  .ox-select-grid-thumb {
    position: relative;
    aspect-ratio: dt('oxselectgrid.thumb.aspectRatio');
    overflow: hidden;
    border-radius: dt('oxselectgrid.thumb.borderRadius');
    background: dt('oxselectgrid.thumb.background');
  }
  .ox-select-grid-image { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .ox-select-grid-check {
    position: absolute;
    top: 0.25rem;
    left: 0.25rem;
    display: inline-flex;
    padding: 0.125rem;
    border-radius: 50%;
    background: dt('oxselectgrid.check.background');
    color: dt('oxselectgrid.check.color');
    opacity: 0;
  }
  .ox-select-grid-tile:hover .ox-select-grid-check,
  .ox-select-grid-tile:focus-visible .ox-select-grid-check,
  .ox-select-grid-selected .ox-select-grid-check { opacity: 1; }
  .ox-select-grid-selected .ox-select-grid-check { color: dt('oxselectgrid.check.selectedColor'); }
  .ox-select-grid-meta { display: flex; flex-direction: column; min-width: 0; padding: 0.25rem 0.125rem 0; }
  .ox-select-grid-title,
  .ox-select-grid-caption { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ox-select-grid-title { font-weight: dt('oxselectgrid.title.fontWeight'); }
  .ox-select-grid-caption { color: dt('oxselectgrid.caption.color'); font-variant-numeric: tabular-nums; }
`;

const classes = {
  root: 'ox-select-grid p-component',
  tile: ({ selected, current }: { selected: boolean; current: boolean }) => ['ox-select-grid-tile', { 'ox-select-grid-selected': selected, 'ox-select-grid-current': current }],
  thumb: 'ox-select-grid-thumb',
  image: 'ox-select-grid-image',
  check: 'ox-select-grid-check',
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
  check = 'ox-select-grid-check',
  meta = 'ox-select-grid-meta',
  title = 'ox-select-grid-title',
  caption = 'ox-select-grid-caption',
}
