import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { mapMeasurePanelTokens } from './map-measure-panel-tokens';

/** The CSS of `ox-map-measure-panel`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-map-measure-panel { display: flex; flex-direction: column; gap: dt('oxmapmeasurepanel.gap'); min-width: 0; color: dt('oxmapmeasurepanel.color'); }
  /* In a corner of the map it is a card. */
  .ox-map-corner > .ox-map-measure-panel { box-sizing: border-box; width: dt('oxmapmeasurepanel.card.width'); overflow: auto; padding: dt('oxmapmeasurepanel.card.padding'); border: 1px solid dt('oxmapmeasurepanel.card.border.color'); border-radius: dt('oxmapmeasurepanel.card.border.radius'); background: dt('oxmapmeasurepanel.card.background'); box-shadow: dt('oxmapmeasurepanel.card.shadow'); }
  .ox-map-measure-panel-header { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; }
  .ox-map-measure-panel-actions { display: flex; flex: none; align-items: center; margin-inline-end: -0.375rem; }
  .ox-map-measure-panel-button.p-button.p-button-icon-only { width: dt('oxmapmeasurepanel.button.size'); height: dt('oxmapmeasurepanel.button.size'); }
  .ox-map-measure-panel-totals { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.25rem 1.5rem; margin: 0; }
  .ox-map-measure-panel-total { display: flex; flex-direction: column; }
  .ox-map-measure-panel-total dt { color: dt('oxmapmeasurepanel.hint.color'); font-size: dt('oxmapmeasurepanel.hint.font.size'); }
  .ox-map-measure-panel-total dd { margin: 0; font-size: dt('oxmapmeasurepanel.totals.font.size'); font-weight: dt('oxmapmeasurepanel.totals.font.weight'); font-variant-numeric: tabular-nums; line-height: 1.25; }
  /* The rows' own padding hangs outside, so the points line up with the total. */
  .ox-map-measure-panel-points { display: flex; flex-direction: column; margin: 0 -0.5rem; padding: 0; list-style: none; }
  .ox-map-measure-panel-row {
    position: relative;
    display: flex;
    align-items: center;
    gap: dt('oxmapmeasurepanel.row.gap');
    min-height: dt('oxmapmeasurepanel.row.min.height');
    padding: dt('oxmapmeasurepanel.row.padding');
    border-radius: dt('oxmapmeasurepanel.row.border.radius');
    transition: background dt('oxmapmeasurepanel.transition.duration');
  }
  .ox-map-measure-panel-row:hover, .ox-map-measure-panel-row-hot { background: dt('oxmapmeasurepanel.row.hover.background'); }
  /* The points and the line between them, as on the map. */
  .ox-map-measure-panel-marker { position: relative; z-index: 1; box-sizing: border-box; flex: none; width: dt('oxmapmeasurepanel.marker.size'); height: dt('oxmapmeasurepanel.marker.size'); border: 2px solid dt('oxmapmeasurepanel.marker.color'); border-radius: 50%; background: dt('oxmapmeasurepanel.marker.background'); }
  .ox-map-measure-panel-row + .ox-map-measure-panel-row::before { content: ''; position: absolute; bottom: 50%; inset-inline-start: calc(0.5rem + dt('oxmapmeasurepanel.marker.size') / 2 - 1px); width: 2px; height: 100%; background: dt('oxmapmeasurepanel.marker.color'); }
  .ox-map-measure-panel-text { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ox-map-measure-panel-length { color: dt('oxmapmeasurepanel.hint.color'); font-variant-numeric: tabular-nums; }
  .ox-map-measure-panel-remove.p-button.p-button-icon-only { width: 1.75rem; height: 1.75rem; margin-inline-end: -0.25rem; }
  /* Only on the row in use, where there is a pointer to point with. */
  @media (hover: hover) {
    .ox-map-measure-panel-row:not(:hover, :focus-within) .ox-map-measure-panel-remove { opacity: 0; }
  }
  .ox-map-measure-panel-hint { margin: 0; color: dt('oxmapmeasurepanel.hint.color'); font-size: dt('oxmapmeasurepanel.hint.font.size'); }
  @media (prefers-reduced-motion: reduce) { .ox-map-measure-panel-row { transition: none; } }
`;

const classes = {
  root: 'ox-map-measure-panel p-component',
  header: 'ox-map-measure-panel-header',
  kind: 'ox-map-measure-panel-kind',
  points: 'ox-map-measure-panel-points',
  row: ({ hot }: { hot?: boolean }) => ['ox-map-measure-panel-row', { 'ox-map-measure-panel-row-hot': hot }],
  marker: 'ox-map-measure-panel-marker',
  text: 'ox-map-measure-panel-text',
  length: 'ox-map-measure-panel-length',
  remove: 'ox-map-measure-panel-remove',
  hint: 'ox-map-measure-panel-hint',
  totals: 'ox-map-measure-panel-totals',
  total: 'ox-map-measure-panel-total',
  actions: 'ox-map-measure-panel-actions',
  button: 'ox-map-measure-panel-button',
};

@Injectable()
export class MapMeasurePanelStyle extends OxStyle {
  override name = 'oxmapmeasurepanel';
  override tokens = mapMeasurePanelTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum MapMeasurePanelClasses {
  root = 'ox-map-measure-panel',
  header = 'ox-map-measure-panel-header',
  kind = 'ox-map-measure-panel-kind',
  points = 'ox-map-measure-panel-points',
  row = 'ox-map-measure-panel-row',
  marker = 'ox-map-measure-panel-marker',
  text = 'ox-map-measure-panel-text',
  length = 'ox-map-measure-panel-length',
  remove = 'ox-map-measure-panel-remove',
  hint = 'ox-map-measure-panel-hint',
  totals = 'ox-map-measure-panel-totals',
  total = 'ox-map-measure-panel-total',
  actions = 'ox-map-measure-panel-actions',
  button = 'ox-map-measure-panel-button',
}
