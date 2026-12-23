import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { mapLayerListTokens } from './map-layer-list-tokens';

/** The CSS of `ox-map-layer-list`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-map-layer-list { display: flex; flex-direction: column; gap: 0.5rem; min-width: 0; color: dt('oxmaplayerlist.color'); }
  /* A side sheet has a margin of its own: only the rows' highlight reaches into it, the words line up with its title. */
  .ox-side-sheet-body .ox-map-layer-list { margin-inline: -0.5rem; }
  /* In a corner of the map it is a panel. */
  .ox-map-corner > .ox-map-layer-list { box-sizing: border-box; width: 20rem; overflow: auto; padding: 0.25rem; border: 1px solid dt('oxmaplayerlist.border.color'); border-radius: dt('oxmaplayerlist.border.radius'); background: dt('oxmaplayerlist.row.background'); box-shadow: dt('oxmaplayerlist.row.drag.shadow'); }
  .ox-map-layer-list-section { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .ox-map-layer-list-group {
    display: flex;
    align-items: center;
    gap: dt('oxmaplayerlist.row.gap');
    margin: 0;
    padding: 0.5rem;
    border: 0;
    border-radius: dt('oxmaplayerlist.row.border.radius');
    background: none;
    color: dt('oxmaplayerlist.group.color');
    font: inherit;
    font-size: dt('oxmaplayerlist.group.font.size');
    font-weight: dt('oxmaplayerlist.group.font.weight');
    text-align: start;
    outline-color: transparent;
    cursor: pointer;
    transition: background dt('oxmaplayerlist.transition.duration'), outline-color dt('oxmaplayerlist.transition.duration');
  }
  .ox-map-layer-list-group:hover { background: dt('oxmaplayerlist.group.hover.background'); }
  .ox-map-layer-list-group:focus-visible {
    box-shadow: dt('oxmaplayerlist.group.focus.ring.shadow');
    outline: dt('oxmaplayerlist.group.focus.ring.width') dt('oxmaplayerlist.group.focus.ring.style') dt('oxmaplayerlist.group.focus.ring.color');
    outline-offset: dt('oxmaplayerlist.group.focus.ring.offset');
  }
  /* As wide as the handles below it, so the title starts where the symbols do. */
  .ox-map-layer-list-chevron { flex: none; box-sizing: border-box; width: dt('oxmaplayerlist.handle.size'); height: dt('oxmaplayerlist.handle.icon.size'); transition: transform dt('oxmaplayerlist.transition.duration'); }
  [aria-expanded='false'] > .ox-map-layer-list-chevron { transform: rotate(-90deg); }
  [aria-expanded='false'] > .ox-map-layer-list-chevron:dir(rtl) { transform: rotate(90deg); }
  .ox-map-layer-list-rows { display: flex; flex-direction: column; gap: 2px; margin: 0; padding: 0; list-style: none; }
  /* Handle, symbol, name, count, eye. What stands under the name starts where the name does. */
  .ox-map-layer-list-row {
    display: grid;
    grid-template-columns: [symbol] auto [name] minmax(0, 1fr) [count] auto [eye] dt('oxmaplayerlist.toggle.size') [end];
    align-items: center;
    column-gap: dt('oxmaplayerlist.row.gap');
    padding: dt('oxmaplayerlist.row.padding');
    border-radius: dt('oxmaplayerlist.row.border.radius');
    background: dt('oxmaplayerlist.row.background');
    transition: background dt('oxmaplayerlist.transition.duration');
  }
  .ox-map-layer-list-row-movable { grid-template-columns: [handle] dt('oxmaplayerlist.handle.size') [symbol] auto [name] minmax(0, 1fr) [count] auto [eye] dt('oxmaplayerlist.toggle.size') [end]; }
  .ox-map-layer-list-row:hover { background: dt('oxmaplayerlist.row.hover.background'); }
  .ox-map-layer-list-row-off .ox-map-layer-list-label,
  .ox-map-layer-list-row-off .ox-map-layer-list-count,
  .ox-map-layer-list-row-off .ox-map-layer-list-symbol { opacity: dt('oxmaplayerlist.off.opacity'); }
  .ox-map-layer-list-row.cdk-drag-preview { border: 1px solid dt('oxmaplayerlist.border.color'); box-shadow: dt('oxmaplayerlist.row.drag.shadow'); }
  .ox-map-layer-list-row.cdk-drag-placeholder { opacity: 0.35; }
  .cdk-drop-list-dragging .ox-map-layer-list-row:not(.cdk-drag-placeholder) { transition: transform dt('oxmaplayerlist.transition.duration'); }
  .ox-map-layer-list-symbol { display: inline-flex; grid-column: symbol; }
  .ox-map-layer-list-label { grid-column: name; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ox-map-layer-list-count { grid-column: count; color: dt('oxmaplayerlist.count.color'); font-size: dt('oxmaplayerlist.count.font.size'); font-variant-numeric: tabular-nums; }
  .ox-map-layer-list-busy { display: inline-flex; grid-column: count; }
  .ox-map-layer-list-busy .p-progressspinner { width: dt('oxmaplayerlist.busy.size'); height: dt('oxmaplayerlist.busy.size'); }
  .ox-map-layer-list-busy .p-progressspinner-spin { animation-duration: 1s; }
  /* So small, an arc that shrinks looks broken and four colours look like four states: it keeps its length and its colour. */
  .ox-map-layer-list-busy .p-progressspinner-circle { animation: none; stroke: dt('oxmaplayerlist.busy.color'); }
  .ox-map-layer-list-toggle { display: inline-flex; grid-column: eye; }
  .ox-map-layer-list-toggle .p-button.p-button-icon-only { width: dt('oxmaplayerlist.toggle.size'); height: dt('oxmaplayerlist.toggle.size'); padding: 0; }
  .ox-map-layer-list-handle {
    display: grid;
    grid-column: handle;
    place-items: center;
    width: dt('oxmaplayerlist.handle.size');
    height: 1.75rem;
    padding: 0;
    border: 0;
    border-radius: dt('oxmaplayerlist.handle.border.radius');
    background: transparent;
    color: dt('oxmaplayerlist.handle.color');
    opacity: 0.6;
    outline-color: transparent;
    cursor: grab;
    transition: color dt('oxmaplayerlist.transition.duration'), opacity dt('oxmaplayerlist.transition.duration');
  }
  .ox-map-layer-list-handle svg { width: dt('oxmaplayerlist.handle.icon.size'); height: dt('oxmaplayerlist.handle.icon.size'); }
  .ox-map-layer-list-row:hover .ox-map-layer-list-handle,
  .ox-map-layer-list-handle:focus-visible { color: dt('oxmaplayerlist.handle.hover.color'); opacity: 1; }
  .ox-map-layer-list-handle:focus-visible {
    box-shadow: dt('oxmaplayerlist.handle.focus.ring.shadow');
    outline: dt('oxmaplayerlist.handle.focus.ring.width') dt('oxmaplayerlist.handle.focus.ring.style') dt('oxmaplayerlist.handle.focus.ring.color');
    outline-offset: dt('oxmaplayerlist.handle.focus.ring.offset');
  }
  .ox-map-layer-list-opacity { display: grid; grid-column: name / end; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: dt('oxmaplayerlist.row.gap'); padding-block: 0.125rem 0.375rem; }
  .ox-map-layer-list-slider {
    --p-slider-handle-width: dt('oxmaplayerlist.slider.handle.size');
    --p-slider-handle-height: dt('oxmaplayerlist.slider.handle.size');
    --p-slider-handle-content-width: dt('oxmaplayerlist.slider.content.size');
    --p-slider-handle-content-height: dt('oxmaplayerlist.slider.content.size');
    /* The slider's own box is its track; half the handle hangs over the end. */
    margin: 0.375rem calc(dt('oxmaplayerlist.slider.handle.size') / 2) 0.375rem 0;
  }
  .ox-map-layer-list-slider:dir(rtl) { margin: 0.375rem 0 0.375rem calc(dt('oxmaplayerlist.slider.handle.size') / 2); }
  .ox-map-layer-list-opacity-value { min-width: 3rem; padding-inline-end: 0.5rem; color: dt('oxmaplayerlist.count.color'); font-size: dt('oxmaplayerlist.count.font.size'); font-variant-numeric: tabular-nums; text-align: end; }
  .ox-map-layer-list-extra { grid-column: name / end; min-width: 0; padding-bottom: 0.25rem; }
  .ox-map-layer-list-error { display: flex; grid-column: name / end; align-items: baseline; gap: 0.375rem; margin: 0; padding-block: 0 0.375rem; color: dt('oxmaplayerlist.error.color'); font-size: dt('oxmaplayerlist.count.font.size'); }
  .ox-map-layer-list-error svg { flex: none; width: 0.875rem; height: 0.875rem; transform: translateY(0.125rem); }
  .ox-map-layer-list-empty { margin: 0; color: dt('oxmaplayerlist.count.color'); }
  @media (prefers-reduced-motion: reduce) {
    .ox-map-layer-list-busy .p-progressspinner-spin { animation: none; }
    .ox-map-layer-list-chevron, .ox-map-layer-list-group, .ox-map-layer-list-row, .ox-map-layer-list-handle, .cdk-drop-list-dragging .ox-map-layer-list-row:not(.cdk-drag-placeholder) { transition: none; }
  }
`;

const classes = {
  root: 'ox-map-layer-list p-component',
  section: 'ox-map-layer-list-section',
  group: 'ox-map-layer-list-group',
  chevron: 'ox-map-layer-list-chevron',
  rows: 'ox-map-layer-list-rows',
  row: ({ off, movable }: { off?: boolean; movable?: boolean }) => ['ox-map-layer-list-row', { 'ox-map-layer-list-row-off': off, 'ox-map-layer-list-row-movable': movable }],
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
