import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { mapMeasurePanelTokens } from './map-measure-panel-tokens';

/** The CSS of `ox-map-measure-panel`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-map-measure-panel { display: flex; flex-direction: column; gap: dt('oxmapmeasurepanel.root.gap'); min-width: 0; color: dt('oxmapmeasurepanel.root.color'); }
  .ox-map-measure-panel-points { display: flex; flex-direction: column; margin: 0; padding: 0; list-style: none; }
  .ox-map-measure-panel-row {
    display: flex;
    align-items: center;
    gap: dt('oxmapmeasurepanel.row.gap');
    padding: dt('oxmapmeasurepanel.row.padding');
    border-radius: dt('oxmapmeasurepanel.row.borderRadius');
  }
  .ox-map-measure-panel-row-hot { background: dt('oxmapmeasurepanel.row.hoverBackground'); }
  .ox-map-measure-panel-number {
    display: grid;
    flex: none;
    place-items: center;
    width: dt('oxmapmeasurepanel.number.size');
    height: dt('oxmapmeasurepanel.number.size');
    border-radius: 50%;
    background: dt('oxmapmeasurepanel.number.background');
    color: dt('oxmapmeasurepanel.number.color');
    font-size: dt('oxmapmeasurepanel.number.fontSize');
    font-weight: 600;
  }
  .ox-map-measure-panel-text { display: flex; flex: 1 1 auto; justify-content: space-between; gap: 0.5rem; min-width: 0; }
  .ox-map-measure-panel-length { font-variant-numeric: tabular-nums; font-weight: 600; }
  .ox-map-measure-panel-hint { margin: 0; color: dt('oxmapmeasurepanel.hint.color'); font-size: dt('oxmapmeasurepanel.hint.fontSize'); }
  .ox-map-measure-panel-totals {
    display: flex;
    flex-wrap: wrap;
    gap: dt('oxmapmeasurepanel.totals.gap');
    margin: 0;
    padding: dt('oxmapmeasurepanel.totals.padding');
    border-top: 1px solid dt('oxmapmeasurepanel.totals.borderColor');
  }
  .ox-map-measure-panel-total { display: flex; flex-direction: column; }
  .ox-map-measure-panel-total dt { color: dt('oxmapmeasurepanel.hint.color'); font-size: dt('oxmapmeasurepanel.hint.fontSize'); }
  .ox-map-measure-panel-total dd { margin: 0; font-size: dt('oxmapmeasurepanel.totals.fontSize'); font-weight: 600; font-variant-numeric: tabular-nums; }
  .ox-map-measure-panel-actions { display: flex; align-items: center; gap: 0.25rem; }
`;

const classes = {
  root: 'ox-map-measure-panel p-component',
  kind: 'ox-map-measure-panel-kind',
  points: 'ox-map-measure-panel-points',
  row: ({ hot }: { hot?: boolean }) => ['ox-map-measure-panel-row', { 'ox-map-measure-panel-row-hot': hot }],
  number: 'ox-map-measure-panel-number',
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
  kind = 'ox-map-measure-panel-kind',
  points = 'ox-map-measure-panel-points',
  row = 'ox-map-measure-panel-row',
  number = 'ox-map-measure-panel-number',
  text = 'ox-map-measure-panel-text',
  length = 'ox-map-measure-panel-length',
  remove = 'ox-map-measure-panel-remove',
  hint = 'ox-map-measure-panel-hint',
  totals = 'ox-map-measure-panel-totals',
  total = 'ox-map-measure-panel-total',
  actions = 'ox-map-measure-panel-actions',
  button = 'ox-map-measure-panel-button',
}
