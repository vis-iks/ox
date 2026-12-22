import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { mapLayerListTokens } from './map-layer-list-tokens';

/** The CSS of `ox-map-layer-list`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-map-layer-list { display: flex; flex-direction: column; gap: 0.5rem; min-width: 0; color: dt('oxmaplayerlist.root.color'); }
  /* A side sheet has a margin of its own: only the rows' highlight reaches into it, the words line up with its title. */
  .ox-side-sheet-body .ox-map-layer-list { margin-inline: -0.5rem; }
  /* In a corner of the map it is a panel. */
  .ox-map-corner > .ox-map-layer-list { box-sizing: border-box; width: 18rem; overflow: auto; padding: 0.25rem; border: 1px solid dt('oxmaplayerlist.root.borderColor'); border-radius: dt('oxmaplayerlist.row.borderRadius'); background: dt('oxmaplayerlist.row.background'); box-shadow: dt('oxmaplayerlist.row.dragShadow'); }
  .ox-map-layer-list-section { display: flex; flex-direction: column; gap: 0.125rem; min-width: 0; }
  .ox-map-layer-list-group {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    margin: 0;
    padding: 0.25rem 0.5rem;
    border: 0;
    background: none;
    color: dt('oxmaplayerlist.group.color');
    font: inherit;
    font-size: dt('oxmaplayerlist.group.fontSize');
    font-weight: 600;
    text-align: start;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }
  button.ox-map-layer-list-group { cursor: pointer; }
  button.ox-map-layer-list-group:focus-visible,
  .ox-map-layer-list-handle:focus-visible { outline: 2px solid dt('oxmaplayerlist.root.focusRingColor'); outline-offset: -2px; }
  .ox-map-layer-list-chevron { font-size: 0.75rem; transition: transform 120ms ease; }
  [aria-expanded='false'] > .ox-map-layer-list-chevron { transform: rotate(-90deg); }
  .ox-map-layer-list-rows { display: flex; flex-direction: column; gap: 1px; margin: 0; padding: 0; list-style: none; }
  .ox-map-layer-list-row {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto auto auto;
    align-items: center;
    gap: 0.25rem 0.5rem;
    min-height: dt('oxmaplayerlist.row.minHeight');
    padding: 0 0.125rem 0 0.5rem;
    border-radius: dt('oxmaplayerlist.row.borderRadius');
    background: dt('oxmaplayerlist.row.background');
  }
  .ox-map-layer-list-row:hover { background: dt('oxmaplayerlist.row.hoverBackground'); }
  /* Without a handle the grid ends at the eye. */
  .ox-map-layer-list-row:not(:has(.ox-map-layer-list-handle)) { grid-template-columns: auto minmax(0, 1fr) auto auto; }
  .ox-map-layer-list-row-off .ox-map-layer-list-label,
  .ox-map-layer-list-row-off .ox-map-layer-list-count,
  .ox-map-layer-list-row-off .ox-map-layer-list-symbol { opacity: dt('oxmaplayerlist.off.opacity'); }
  .ox-map-layer-list-row.cdk-drag-preview { border: 1px solid dt('oxmaplayerlist.root.borderColor'); box-shadow: dt('oxmaplayerlist.row.dragShadow'); }
  .ox-map-layer-list-row.cdk-drag-placeholder { opacity: 0.35; }
  .cdk-drop-list-dragging .ox-map-layer-list-row:not(.cdk-drag-placeholder) { transition: transform 150ms ease; }
  .ox-map-layer-list-symbol { display: inline-flex; }
  .ox-map-layer-list-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ox-map-layer-list-count { color: dt('oxmaplayerlist.count.color'); font-size: 0.75rem; font-variant-numeric: tabular-nums; }
  .ox-map-layer-list-handle {
    display: grid;
    place-items: center;
    width: 1.25rem;
    height: 1.75rem;
    padding: 0;
    border: 0;
    border-radius: dt('oxmaplayerlist.row.borderRadius');
    background: transparent;
    color: dt('oxmaplayerlist.count.color');
    font-size: 0.75rem;
    opacity: 0;
    cursor: grab;
  }
  .ox-map-layer-list-row:hover .ox-map-layer-list-handle,
  .ox-map-layer-list-handle:focus-visible { opacity: 1; }
  @media (hover: none) { .ox-map-layer-list-handle { opacity: 1; } }
  .ox-map-layer-list-opacity { display: grid; grid-column: 2 / -1; grid-template-columns: minmax(0, 1fr) 2.75rem; align-items: center; gap: 0.25rem; margin: -0.25rem 0 0.25rem -0.4375rem; }
  .ox-map-layer-list-slider {
    --p-slider-handle-width: dt('oxmaplayerlist.slider.handleSize');
    --p-slider-handle-height: dt('oxmaplayerlist.slider.handleSize');
    --p-slider-handle-content-width: dt('oxmaplayerlist.slider.contentSize');
    --p-slider-handle-content-height: dt('oxmaplayerlist.slider.contentSize');
    --p-slider-track-size: dt('oxmaplayerlist.slider.trackSize');
    /* Margin: the slider's own box is its track. */
    margin: 0.5rem calc(dt('oxmaplayerlist.slider.handleSize') / 2 + 2px);
  }
  .ox-map-layer-list-opacity-value { padding-inline-end: 0.5rem; color: dt('oxmaplayerlist.count.color'); font-size: 0.75rem; font-variant-numeric: tabular-nums; text-align: end; }
  .ox-map-layer-list-extra { grid-column: 2 / -1; min-width: 0; padding-bottom: 0.25rem; }
  .ox-map-layer-list-error { grid-column: 2 / -1; margin: 0; padding-bottom: 0.25rem; color: dt('oxmaplayerlist.error.color'); font-size: 0.75rem; }
  .ox-map-layer-list-busy { color: dt('oxmaplayerlist.count.color'); font-size: 0.75rem; }
  .ox-map-layer-list-empty { margin: 0; color: dt('oxmaplayerlist.count.color'); }
  @media (prefers-reduced-motion: reduce) {
    .ox-map-layer-list-busy.pi-spin { animation: none; }
    .ox-map-layer-list-chevron, .cdk-drop-list-dragging .ox-map-layer-list-row { transition: none; }
  }
`;

const classes = {
  root: 'ox-map-layer-list p-component',
  section: 'ox-map-layer-list-section',
  group: 'ox-map-layer-list-group',
  chevron: 'ox-map-layer-list-chevron',
  rows: 'ox-map-layer-list-rows',
  row: ({ off }: { off?: boolean }) => ['ox-map-layer-list-row', { 'ox-map-layer-list-row-off': off }],
  symbol: 'ox-map-layer-list-symbol',
  label: 'ox-map-layer-list-label',
  count: 'ox-map-layer-list-count',
  busy: 'ox-map-layer-list-busy',
  toggle: 'ox-map-layer-list-toggle',
  handle: 'ox-map-layer-list-handle',
  opacity: 'ox-map-layer-list-opacity',
  slider: 'ox-map-layer-list-slider',
  opacityValue: 'ox-map-layer-list-opacity-value',
  extra: 'ox-map-layer-list-extra',
  error: 'ox-map-layer-list-error',
  empty: 'ox-map-layer-list-empty',
};

@Injectable()
export class MapLayerListStyle extends OxStyle {
  override name = 'oxmaplayerlist';
  override tokens = mapLayerListTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum MapLayerListClasses {
  root = 'ox-map-layer-list',
  section = 'ox-map-layer-list-section',
  group = 'ox-map-layer-list-group',
  chevron = 'ox-map-layer-list-chevron',
  rows = 'ox-map-layer-list-rows',
  row = 'ox-map-layer-list-row',
  symbol = 'ox-map-layer-list-symbol',
  label = 'ox-map-layer-list-label',
  count = 'ox-map-layer-list-count',
  busy = 'ox-map-layer-list-busy',
  toggle = 'ox-map-layer-list-toggle',
  handle = 'ox-map-layer-list-handle',
  opacity = 'ox-map-layer-list-opacity',
  slider = 'ox-map-layer-list-slider',
  opacityValue = 'ox-map-layer-list-opacity-value',
  extra = 'ox-map-layer-list-extra',
  error = 'ox-map-layer-list-error',
  empty = 'ox-map-layer-list-empty',
}
