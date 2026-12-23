import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { mapFavouritesTokens } from './map-favourites-tokens';

/** The CSS of `ox-map-favourites`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-map-favourites { display: flex; flex-direction: column; gap: 0.5rem; box-sizing: border-box; min-width: 0; min-height: 0; color: dt('oxmapfavourites.root.color'); }
  /* In a corner of the map it is a panel of its own; in a side panel it lies on that one. */
  .ox-map-corner > .ox-map-favourites {
    width: dt('oxmapfavourites.panel.width');
    max-width: 100%;
    max-height: 100%;
    overflow: hidden;
    border: 1px solid dt('oxmapfavourites.panel.borderColor');
    border-radius: dt('oxmapfavourites.panel.borderRadius');
    background: dt('oxmapfavourites.panel.background');
    box-shadow: dt('oxmapfavourites.root.shadow');
  }
  .ox-map-favourites-tabs { padding: 0.5rem 0.75rem 0; }
  .ox-map-favourites-filters { display: flex; gap: 0.25rem; padding: 0 0.75rem; overflow-x: auto; scrollbar-width: none; }
  .ox-map-favourites-filter {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 0.375rem;
    height: 1.75rem;
    padding: 0 0.625rem;
    border: 1px solid dt('oxmapfavourites.chip.borderColor');
    border-radius: 1rem;
    background: transparent;
    color: inherit;
    font: inherit;
    font-size: 0.8125rem;
    white-space: nowrap;
    cursor: pointer;
  }
  .ox-map-favourites-filter[aria-pressed='true'] { border-color: dt('oxmapfavourites.row.selectedBackground'); background: dt('oxmapfavourites.row.selectedBackground'); color: dt('oxmapfavourites.row.selectedColor'); }
  .ox-map-favourites-filter:focus-visible { outline: 2px solid dt('oxmapfavourites.row.focusRingColor'); outline-offset: 1px; }
  .ox-map-favourites-body { min-height: 0; overflow-y: auto; }
  .ox-map-favourites-list { margin: 0; padding: 0; list-style: none; }
  .ox-map-favourites-item { display: flex; align-items: center; gap: 0.125rem; padding-inline-end: 0.5rem; border-radius: dt('oxmapfavourites.row.borderRadius'); }
  .ox-map-favourites-item + .ox-map-favourites-item { border-top: 1px solid dt('oxmapfavourites.row.borderColor'); }
  .ox-map-favourites-item:hover { background: dt('oxmapfavourites.row.hoverBackground'); }
  .ox-map-favourites-item.cdk-drag-preview { background: dt('oxmapfavourites.row.hoverBackground'); box-shadow: dt('oxmapfavourites.root.shadow'); }
  .ox-map-favourites-row {
    display: flex;
    flex: 1 1 auto;
    align-items: center;
    gap: 0.75rem;
    min-width: 0;
    padding: dt('oxmapfavourites.row.padding');
    border: 0;
    border-radius: inherit;
    background: none;
    color: inherit;
    font: inherit;
    text-align: start;
    text-decoration: none;
    cursor: pointer;
  }
  .ox-map-favourites-row:focus-visible { outline: 2px solid dt('oxmapfavourites.row.focusRingColor'); outline-offset: -2px; }
  .ox-map-favourites-icon {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: dt('oxmapfavourites.icon.size');
    height: dt('oxmapfavourites.icon.size');
    border-radius: 50%;
    background: color-mix(in srgb, var(--ox-fav-color, dt('oxmapfavourites.icon.color')) 16%, transparent);
    color: var(--ox-fav-color, dt('oxmapfavourites.icon.color'));
  }
  .ox-map-favourites-text { display: flex; flex: 1 1 auto; flex-direction: column; min-width: 0; line-height: 1.3; }
  .ox-map-favourites-title,
  .ox-map-favourites-meta { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ox-map-favourites-title { font-size: 0.8125rem; font-weight: 500; }
  .ox-map-favourites-meta { color: dt('oxmapfavourites.meta.color'); font-size: 0.75rem; }
  .ox-map-favourites-tools { display: flex; flex: none; align-items: center; }
  .ox-map-favourites-handle { flex: none; cursor: grab; }
  .ox-map-favourites-edit { display: flex; flex-direction: column; gap: 0.5rem; padding: 0.5rem 0.75rem; }
  .ox-map-favourites-looks { display: flex; flex-wrap: wrap; gap: 0.25rem; }
  .ox-map-favourites-swatch {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1.75rem;
    height: 1.75rem;
    padding: 0;
    border: 2px solid transparent;
    border-radius: 50%;
    background: transparent;
    color: var(--ox-fav-color, inherit);
    cursor: pointer;
  }
  .ox-map-favourites-swatch[aria-pressed='true'] { border-color: dt('oxmapfavourites.row.focusRingColor'); }
  .ox-map-favourites-swatch:focus-visible { outline: 2px solid dt('oxmapfavourites.row.focusRingColor'); outline-offset: 1px; }
  .ox-map-favourites-dot { width: 1rem; height: 1rem; border-radius: 50%; background: var(--ox-fav-color); }
  .ox-map-favourites-buttons { display: flex; gap: 0.25rem; }
  .ox-map-favourites-add { display: flex; gap: 0.5rem; padding: 0.5rem 0.75rem; }
  .ox-map-favourites-add input { flex: 1 1 auto; min-width: 0; }
  .ox-map-favourites-undo {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin: 0 0.75rem 0.5rem;
    padding: 0.25rem 0.25rem 0.25rem 0.75rem;
    border-radius: dt('oxmapfavourites.undo.borderRadius');
    background: dt('oxmapfavourites.undo.background');
    color: dt('oxmapfavourites.undo.color');
    font-size: 0.8125rem;
  }
  .ox-map-favourites-undo span { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ox-map-favourites-empty { margin: 0; padding: 1rem 0.75rem; color: dt('oxmapfavourites.meta.color'); font-size: 0.8125rem; }
  .ox-map-favourites-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

  .ox-map-favourite-button { position: relative; display: inline-flex; }
  .ox-map-favourite-button-saved .pi { color: dt('oxmapfavourites.star.color'); }
  .ox-map-favourite-menu { display: flex; flex-direction: column; min-width: 12rem; padding: 0.25rem; }
  .ox-map-favourite-choice {
    display: flex;
    align-items: center;
    gap: 0.625rem;
    padding: 0.375rem 0.5rem;
    border: 0;
    border-radius: dt('oxmapfavourites.row.borderRadius');
    background: none;
    color: inherit;
    font: inherit;
    font-size: 0.8125rem;
    text-align: start;
    cursor: pointer;
  }
  .ox-map-favourite-choice:hover { background: dt('oxmapfavourites.row.hoverBackground'); }
  .ox-map-favourite-choice:focus-visible { outline: 2px solid dt('oxmapfavourites.row.focusRingColor'); outline-offset: -2px; }
  .ox-map-favourite-choice .ox-map-favourites-icon { width: 1.5rem; height: 1.5rem; }
  .ox-map-favourite-choice .pi-check { margin-inline-start: auto; }
`;

const classes = {
  root: 'ox-map-favourites p-component',
  tabs: 'ox-map-favourites-tabs',
  filters: 'ox-map-favourites-filters',
  filter: 'ox-map-favourites-filter',
  body: 'ox-map-favourites-body',
  list: 'ox-map-favourites-list',
  item: 'ox-map-favourites-item',
  row: 'ox-map-favourites-row',
  icon: 'ox-map-favourites-icon',
  text: 'ox-map-favourites-text',
  title: 'ox-map-favourites-title',
  meta: 'ox-map-favourites-meta',
  tools: 'ox-map-favourites-tools',
  handle: 'ox-map-favourites-handle',
  edit: 'ox-map-favourites-edit',
  looks: 'ox-map-favourites-looks',
  swatch: 'ox-map-favourites-swatch',
  dot: 'ox-map-favourites-dot',
  buttons: 'ox-map-favourites-buttons',
  add: 'ox-map-favourites-add',
  undo: 'ox-map-favourites-undo',
  empty: 'ox-map-favourites-empty',
  hidden: 'ox-map-favourites-hidden',
};

@Injectable()
export class MapFavouritesStyle extends OxStyle {
  override name = 'oxmapfavourites';
  override tokens = mapFavouritesTokens;
  override style = style;
  override classes = classes;
}

/** The star button's own classes (its style is shipped with the panel's). */
const buttonClasses = {
  root: ({ saved }: { saved?: boolean }) => ['ox-map-favourite-button p-component', { 'ox-map-favourite-button-saved': saved }],
  menu: 'ox-map-favourite-menu',
  choice: 'ox-map-favourite-choice',
  icon: 'ox-map-favourites-icon',
};

@Injectable()
export class MapFavouriteButtonStyle extends OxStyle {
  override name = 'oxmapfavouritebutton';
  override tokens = mapFavouritesTokens;
  // The same rules under its own name, so the button has its variables without the list on the page.
  override style = style.replaceAll("'oxmapfavourites.", "'oxmapfavouritebutton.");
  override classes = buttonClasses;
}

/** The class of each element of `ox-map-favourites`, for `pt` and for styling unstyled mode. */
export enum MapFavouritesClasses {
  root = 'ox-map-favourites',
  tabs = 'ox-map-favourites-tabs',
  filters = 'ox-map-favourites-filters',
  filter = 'ox-map-favourites-filter',
  body = 'ox-map-favourites-body',
  list = 'ox-map-favourites-list',
  item = 'ox-map-favourites-item',
  row = 'ox-map-favourites-row',
  icon = 'ox-map-favourites-icon',
  text = 'ox-map-favourites-text',
  title = 'ox-map-favourites-title',
  meta = 'ox-map-favourites-meta',
  tools = 'ox-map-favourites-tools',
  handle = 'ox-map-favourites-handle',
  edit = 'ox-map-favourites-edit',
  looks = 'ox-map-favourites-looks',
  swatch = 'ox-map-favourites-swatch',
  dot = 'ox-map-favourites-dot',
  buttons = 'ox-map-favourites-buttons',
  add = 'ox-map-favourites-add',
  undo = 'ox-map-favourites-undo',
  empty = 'ox-map-favourites-empty',
  hidden = 'ox-map-favourites-hidden',
}

/** The class of each element of `ox-map-favourite-button`. */
export enum MapFavouriteButtonClasses {
  root = 'ox-map-favourite-button',
  menu = 'ox-map-favourite-menu',
  choice = 'ox-map-favourite-choice',
}
