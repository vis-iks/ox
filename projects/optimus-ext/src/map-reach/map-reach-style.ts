import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { mapReachTokens } from './map-reach-tokens';

/** The CSS of `ox-map-reach`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-map-reach {
    display: flex;
    flex-direction: column;
    gap: dt('oxmapreach.root.gap');
    box-sizing: border-box;
    min-width: 0;
    max-width: 100%;
    padding: dt('oxmapreach.root.padding');
    border: 1px solid dt('oxmapreach.root.borderColor');
    border-radius: dt('oxmapreach.root.borderRadius');
    background: dt('oxmapreach.root.background');
    color: dt('oxmapreach.root.color');
    box-shadow: dt('oxmapreach.root.shadow');
  }
  /* "5 min" stays on one line; the row scrolls when it is too narrow. */
  .ox-map-reach-modes, .ox-map-reach-steps { max-width: 100%; overflow-x: auto; white-space: nowrap; scrollbar-width: none; }
  .ox-map-reach-hidden { display: none; }
  .ox-map-reach-legend { display: flex; flex-wrap: wrap; gap: 0.25rem dt('oxmapreach.legend.gap'); margin: 0; padding: 0; list-style: none; }
  .ox-map-reach-legend-item { display: inline-flex; align-items: center; gap: 0.375rem; font-size: dt('oxmapreach.legend.fontSize'); }
  .ox-map-reach-swatch {
    flex: none;
    width: dt('oxmapreach.swatch.size');
    height: dt('oxmapreach.swatch.size');
    border-radius: dt('oxmapreach.swatch.borderRadius');
    background: var(--ox-reach-color);
    opacity: dt('oxmapreach.swatch.opacity');
  }
  .ox-map-reach-status { margin: 0; color: dt('oxmapreach.status.color'); font-size: dt('oxmapreach.status.fontSize'); }
  .ox-map-reach-status-error { color: dt('oxmapreach.status.errorColor'); }
  .ox-map-reach-status .pi-spin { margin-inline-end: 0.375rem; }
  @media (prefers-reduced-motion: reduce) {
    .ox-map-reach .pi-spin { animation: none; }
  }
`;

const classes = {
  root: ({ instance }: { instance: { controls(): boolean } }) => ['ox-map-reach p-component', { 'ox-map-reach-hidden': !instance.controls() }],
  modes: 'ox-map-reach-modes',
  steps: 'ox-map-reach-steps',
  legend: 'ox-map-reach-legend',
  legendItem: 'ox-map-reach-legend-item',
  swatch: 'ox-map-reach-swatch',
  status: ({ error }: { error?: boolean }) => ['ox-map-reach-status', { 'ox-map-reach-status-error': error }],
};

@Injectable()
export class MapReachStyle extends OxStyle {
  override name = 'oxmapreach';
  override tokens = mapReachTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum MapReachClasses {
  root = 'ox-map-reach',
  modes = 'ox-map-reach-modes',
  steps = 'ox-map-reach-steps',
  legend = 'ox-map-reach-legend',
  legendItem = 'ox-map-reach-legend-item',
  swatch = 'ox-map-reach-swatch',
  status = 'ox-map-reach-status',
}
