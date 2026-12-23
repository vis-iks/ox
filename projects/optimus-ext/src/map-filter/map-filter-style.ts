import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { mapFilterTokens } from './map-filter-tokens';

/** The CSS of `ox-map-filter`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-map-filter { display: flex; flex-direction: column; gap: dt('oxmapfilter.root.gap'); box-sizing: border-box; min-width: 0; max-width: 100%; }
  /* A width of its own: a pick makes the texts longer, and the box must not jump with them. */
  .ox-map-corner > .ox-map-filter { width: dt('oxmapfilter.root.cornerWidth'); }
  .ox-map-filter-chips { display: flex; flex-wrap: wrap; gap: dt('oxmapfilter.chips.gap'); }
  /* Over the map or above a list a second row takes the place of what it filters: there the chips are one row that scrolls sideways. */
  :is(.ox-map-corner, .ox-side-sheet-body) .ox-map-filter-chips {
    flex-wrap: nowrap;
    padding: 2px 1.5rem 2px 0.5rem;
    margin: -2px -0.5rem;
    overflow-x: auto;
    overscroll-behavior-x: contain;
    scroll-snap-type: x proximity;
    scroll-padding-inline: 0.5rem 1.5rem;
    scrollbar-width: none;
    /* The edges fade where more chips wait. */
    mask-image: linear-gradient(to right, transparent, #000 0.5rem, #000 calc(100% - 1.5rem), transparent);
  }
  :is(.ox-map-corner, .ox-side-sheet-body) .ox-map-filter-chips::-webkit-scrollbar { display: none; }
  .ox-map-filter-chip {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: dt('oxmapfilter.chip.gap');
    height: dt('oxmapfilter.chip.height');
    padding: 0 dt('oxmapfilter.chip.paddingX');
    border: 1px solid dt('oxmapfilter.chip.borderColor');
    border-radius: dt('oxmapfilter.chip.borderRadius');
    background: dt('oxmapfilter.chip.background');
    color: dt('oxmapfilter.chip.color');
    font: inherit;
    font-size: dt('oxmapfilter.chip.fontSize');
    white-space: nowrap;
    cursor: pointer;
    scroll-snap-align: start;
  }
  .ox-map-filter-chip:hover:not(.ox-map-filter-chip-on) { background: dt('oxmapfilter.chip.hoverBackground'); }
  .ox-map-filter-chip:focus-visible { outline: 2px solid dt('oxmapfilter.chip.focusRingColor'); outline-offset: 1px; }
  /* The highlight of a dark theme is see-through: it lies on the chip's own ground, or the map would show in the words. */
  .ox-map-filter-chip-on {
    border-color: dt('oxmapfilter.chip.selectedBorderColor');
    background: linear-gradient(dt('oxmapfilter.chip.selectedBackground'), dt('oxmapfilter.chip.selectedBackground')) border-box, dt('oxmapfilter.chip.background');
    color: dt('oxmapfilter.chip.selectedColor');
  }
  /* Nothing of it in view: dashed and quiet, still a toggle (a pick to keep while panning on). */
  .ox-map-filter-chip-empty:not(.ox-map-filter-chip-on) { border-style: dashed; color: dt('oxmapfilter.count.color'); }
  .ox-map-filter-chip-empty:not(.ox-map-filter-chip-on) .ox-map-filter-icon { opacity: 0.45; }
  .ox-map-filter-icon { color: var(--ox-category-color, inherit); }
  .ox-map-filter-chip-on .ox-map-filter-icon { color: inherit; }
  .ox-map-filter-count { color: dt('oxmapfilter.count.color'); font-size: dt('oxmapfilter.count.fontSize'); font-variant-numeric: tabular-nums; }
  .ox-map-filter-chip-on .ox-map-filter-count { color: inherit; }
  .ox-map-filter-bar { display: flex; align-items: stretch; gap: 0.25rem; }
  .ox-map-corner .ox-map-filter-bar { justify-content: space-between; }
  .ox-map-filter-bar > p-button { display: flex; flex: none; }
  .ox-map-filter-pill {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    min-width: 0;
    max-width: 100%;
    padding: dt('oxmapfilter.pill.padding');
    border: 1px solid dt('oxmapfilter.pill.borderColor');
    border-radius: dt('oxmapfilter.pill.borderRadius');
    background: dt('oxmapfilter.pill.background');
    color: dt('oxmapfilter.pill.color');
    box-shadow: dt('oxmapfilter.pill.shadow');
    font-size: dt('oxmapfilter.pill.fontSize');
  }
  /* Taller than the line of text it joins: the margins keep the pill as high as it is without it. */
  .ox-map-filter-pill .ox-map-filter-clear { flex: none; margin-block: -0.5rem; }
  /* Over a map an outlined button needs a ground of its own. */
  .ox-map-filter-toggle.ox-map-filter-toggle { background: dt('oxmapfilter.pill.background'); }
  .ox-map-filter-summary { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .ox-map-filter-panel {
    box-sizing: border-box;
    max-height: dt('oxmapfilter.panel.maxHeight');
    overflow-y: auto;
    padding: dt('oxmapfilter.panel.padding');
    border: 1px solid dt('oxmapfilter.pill.borderColor');
    border-radius: dt('oxmapfilter.panel.borderRadius');
    background: dt('oxmapfilter.pill.background');
    color: dt('oxmapfilter.pill.color');
    box-shadow: dt('oxmapfilter.pill.shadow');
  }
  .ox-map-filter-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
`;

const classes = {
  root: 'ox-map-filter p-component',
  chips: 'ox-map-filter-chips',
  chip: ({ on, empty }: { on?: boolean; empty?: boolean }) => ['ox-map-filter-chip', { 'ox-map-filter-chip-on': on, 'ox-map-filter-chip-empty': empty }],
  icon: 'ox-map-filter-icon',
  label: 'ox-map-filter-label',
  count: 'ox-map-filter-count',
  bar: 'ox-map-filter-bar',
  pill: 'ox-map-filter-pill',
  summary: 'ox-map-filter-summary',
  toggle: 'ox-map-filter-toggle',
  clear: 'ox-map-filter-clear',
  panel: 'ox-map-filter-panel',
  hidden: 'ox-map-filter-hidden',
};

@Injectable()
export class MapFilterStyle extends OxStyle {
  override name = 'oxmapfilter';
  override tokens = mapFilterTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum MapFilterClasses {
  root = 'ox-map-filter',
  chips = 'ox-map-filter-chips',
  chip = 'ox-map-filter-chip',
  icon = 'ox-map-filter-icon',
  label = 'ox-map-filter-label',
  count = 'ox-map-filter-count',
  bar = 'ox-map-filter-bar',
  pill = 'ox-map-filter-pill',
  summary = 'ox-map-filter-summary',
  toggle = 'ox-map-filter-toggle',
  clear = 'ox-map-filter-clear',
  panel = 'ox-map-filter-panel',
  hidden = 'ox-map-filter-hidden',
}
