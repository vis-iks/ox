import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { mapPlaceListTokens } from './map-place-list-tokens';

/** The CSS of `ox-map-place-list`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-map-place-list { display: flex; flex-direction: column; box-sizing: border-box; min-width: 0; min-height: 0; color: dt('oxmapplacelist.root.color'); }
  /* A side sheet has a margin of its own: only the rows' highlight reaches into it, the words line up with its title. */
  .ox-side-sheet-body .ox-map-place-list { margin-inline: -0.75rem; }
  .ox-map-place-list-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem 0.75rem; padding: dt('oxmapplacelist.head.padding'); }
  .ox-map-place-list-count { flex: 1 1 100%; margin: 0; color: dt('oxmapplacelist.meta.color'); font-size: dt('oxmapplacelist.meta.fontSize'); font-variant-numeric: tabular-nums; }
  .ox-map-place-list-view { display: inline-flex; align-items: center; gap: 0.5rem; font-size: dt('oxmapplacelist.meta.fontSize'); }
  .ox-map-place-list-body { min-height: 0; overflow-y: auto; }
  .ox-map-place-list-list { margin: 0; padding: 0; list-style: none; }
  .ox-map-place-list-item {
    position: relative;
    display: flex;
    align-items: center;
    border-radius: dt('oxmapplacelist.row.borderRadius');
  }
  /* A line of its own, not a border: that would curl up with the row's round corners. It starts where the words do. */
  .ox-map-place-list-item + .ox-map-place-list-item::before { content: ''; position: absolute; top: 0; inset-inline: calc(0.75rem + dt('oxmapplacelist.icon.size') + dt('oxmapplacelist.row.gap')) 0.75rem; height: 1px; background: dt('oxmapplacelist.row.borderColor'); }
  .ox-map-place-list-item-hovered::before, .ox-map-place-list-item-hovered + .ox-map-place-list-item::before, .ox-map-place-list-item-selected::before, .ox-map-place-list-item-selected + .ox-map-place-list-item::before { opacity: 0; }
  .ox-map-place-list-item-hovered { background: dt('oxmapplacelist.row.hoverBackground'); }
  .ox-map-place-list-item-selected { background: dt('oxmapplacelist.row.selectedBackground'); color: dt('oxmapplacelist.row.selectedColor'); }
  .ox-map-place-list-row {
    display: flex;
    flex: 1 1 auto;
    align-items: center;
    gap: dt('oxmapplacelist.row.gap');
    min-width: 0;
    padding: dt('oxmapplacelist.row.padding');
    border: 0;
    border-radius: inherit;
    background: none;
    color: inherit;
    font: inherit;
    text-align: start;
    text-decoration: none;
    cursor: pointer;
  }
  .ox-map-place-list-row:focus-visible { outline: 2px solid dt('oxmapplacelist.row.focusRingColor'); outline-offset: -2px; }
  .ox-map-place-list-icon {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: dt('oxmapplacelist.icon.size');
    height: dt('oxmapplacelist.icon.size');
    border-radius: 50%;
    background: var(--ox-place-color, dt('oxmapplacelist.icon.background'));
    color: dt('oxmapplacelist.icon.color');
  }
  .ox-map-place-list-text { display: flex; flex: 1 1 auto; flex-direction: column; min-width: 0; line-height: 1.3; }
  .ox-map-place-list-title,
  .ox-map-place-list-subtitle { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ox-map-place-list-title { font-size: dt('oxmapplacelist.title.fontSize'); font-weight: 500; }
  .ox-map-place-list-subtitle,
  .ox-map-place-list-distance { color: dt('oxmapplacelist.meta.color'); font-size: dt('oxmapplacelist.meta.fontSize'); }
  .ox-map-place-list-item-selected .ox-map-place-list-subtitle,
  .ox-map-place-list-item-selected .ox-map-place-list-distance { color: inherit; }
  .ox-map-place-list-distance { flex: none; font-variant-numeric: tabular-nums; }
  .ox-map-place-list-actions { display: flex; flex: none; align-items: center; gap: 0.125rem; padding-inline-end: 0.5rem; }
  .ox-map-place-list-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
`;

const classes = {
  root: 'ox-map-place-list p-component',
  head: 'ox-map-place-list-head',
  count: 'ox-map-place-list-count',
  view: 'ox-map-place-list-view',
  sort: 'ox-map-place-list-sort',
  body: 'ox-map-place-list-body',
  list: 'ox-map-place-list-list',
  item: ({ hovered, selected }: { hovered?: boolean; selected?: boolean }) => [
    'ox-map-place-list-item',
    { 'ox-map-place-list-item-hovered': hovered, 'ox-map-place-list-item-selected': selected },
  ],
  row: 'ox-map-place-list-row',
  icon: 'ox-map-place-list-icon',
  text: 'ox-map-place-list-text',
  title: 'ox-map-place-list-title',
  subtitle: 'ox-map-place-list-subtitle',
  distance: 'ox-map-place-list-distance',
  actions: 'ox-map-place-list-actions',
  hidden: 'ox-map-place-list-hidden',
};

@Injectable()
export class MapPlaceListStyle extends OxStyle {
  override name = 'oxmapplacelist';
  override tokens = mapPlaceListTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum MapPlaceListClasses {
  root = 'ox-map-place-list',
  head = 'ox-map-place-list-head',
  count = 'ox-map-place-list-count',
  view = 'ox-map-place-list-view',
  sort = 'ox-map-place-list-sort',
  body = 'ox-map-place-list-body',
  list = 'ox-map-place-list-list',
  item = 'ox-map-place-list-item',
  row = 'ox-map-place-list-row',
  icon = 'ox-map-place-list-icon',
  text = 'ox-map-place-list-text',
  title = 'ox-map-place-list-title',
  subtitle = 'ox-map-place-list-subtitle',
  distance = 'ox-map-place-list-distance',
  actions = 'ox-map-place-list-actions',
  hidden = 'ox-map-place-list-hidden',
}
