import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { mapControlsTokens } from './map-controls-tokens';

/** The CSS of `ox-map-controls`, `ox-map-scale` and `ox-map-coordinates`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-map-controls { display: flex; flex-direction: column; gap: dt('oxmapcontrols.root.gap'); pointer-events: none; }
  .ox-map-controls-horizontal { flex-direction: row; align-items: flex-start; }
  .ox-map-controls-group,
  .ox-map-scale,
  .ox-map-coordinates {
    display: flex;
    box-sizing: border-box;
    align-items: center;
    gap: dt('oxmapcontrols.card.gap');
    padding: dt('oxmapcontrols.card.padding');
    border: 1px solid dt('oxmapcontrols.card.borderColor');
    border-radius: dt('oxmapcontrols.card.borderRadius');
    background: dt('oxmapcontrols.card.background');
    color: dt('oxmapcontrols.card.color');
    box-shadow: dt('oxmapcontrols.card.shadow');
    pointer-events: auto;
  }
  .ox-map-controls-group { flex-direction: column; }
  .ox-map-controls-horizontal .ox-map-controls-group { flex-direction: row; }
  .ox-map-controls .ox-map-controls-button.p-button {
    width: dt('oxmapcontrols.button.size');
    height: dt('oxmapcontrols.button.size');
    padding: 0;
    border-radius: dt('oxmapcontrols.button.borderRadius');
    color: dt('oxmapcontrols.button.color');
  }
  .ox-map-controls .ox-map-controls-button.p-button:not(:disabled):hover { background: dt('oxmapcontrols.button.hoverBackground'); color: dt('oxmapcontrols.button.color'); }
  .ox-map-controls .ox-map-controls-button.p-button:focus-visible { outline: 2px solid dt('oxmapcontrols.button.focusRingColor'); outline-offset: 1px; }
  .ox-map-controls-button-failed.p-button { color: dt('oxmapcontrols.failed.color'); }
  .ox-map-controls-icon { display: inline-flex; align-items: center; justify-content: center; }
  .ox-map-controls-compass .ox-map-controls-icon { transform: rotate(var(--ox-map-bearing, 0deg)); transition: transform 120ms linear; }
  .ox-map-controls-group + .ox-map-controls-group { margin: 0; }

  .ox-map-scale { flex-direction: column; align-items: flex-start; gap: 0.125rem; padding: 0.25rem 0.5rem; pointer-events: none; }
  .ox-map-scale-bar { display: flex; align-items: center; gap: 0.5rem; }
  .ox-map-scale-rule {
    box-sizing: border-box;
    height: 0.375rem;
    border: 1.5px solid dt('oxmapcontrols.scale.ruleColor');
    border-top: 0;
    transition: width 120ms linear;
  }
  .ox-map-scale[hidden],
  .ox-map-coordinates[hidden] { display: none; }
  .ox-map-scale-label,
  .ox-map-coordinates-text {
    color: dt('oxmapcontrols.scale.color');
    font-size: dt('oxmapcontrols.scale.fontSize');
    font-variant-numeric: tabular-nums;
    line-height: 1.5;
    white-space: nowrap;
  }
  .ox-map-coordinates { display: inline-flex; min-width: 0; padding: 0.125rem 0.625rem; pointer-events: none; }
  .ox-map-coordinates-text { overflow: hidden; text-overflow: ellipsis; }

  @media (prefers-reduced-motion: reduce) {
    .ox-map-controls-compass .ox-map-controls-icon,
    .ox-map-scale-rule { transition: none; }
  }
`;

const classes = {
  root: ({ instance }: { instance: { orientation(): string } }) => ['ox-map-controls', `ox-map-controls-${instance.orientation()}`],
  group: 'ox-map-controls-group',
  button: ({ key, failed }: { key?: string; failed?: boolean }) => ['ox-map-controls-button', `ox-map-controls-${key}`, { 'ox-map-controls-button-failed': !!failed }],
  icon: 'ox-map-controls-icon',
  extra: 'ox-map-controls-extra',
  scaleRoot: 'ox-map-scale',
  scaleBar: 'ox-map-scale-bar',
  scaleRule: 'ox-map-scale-rule',
  scaleLabel: 'ox-map-scale-label',
  coordinatesRoot: 'ox-map-coordinates',
  coordinatesText: 'ox-map-coordinates-text',
};

@Injectable()
export class MapControlsStyle extends OxStyle {
  override name = 'oxmapcontrols';
  override tokens = mapControlsTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum MapControlsClasses {
  root = 'ox-map-controls',
  group = 'ox-map-controls-group',
  button = 'ox-map-controls-button',
  icon = 'ox-map-controls-icon',
  extra = 'ox-map-controls-extra',
  scaleRoot = 'ox-map-scale',
  scaleBar = 'ox-map-scale-bar',
  scaleRule = 'ox-map-scale-rule',
  scaleLabel = 'ox-map-scale-label',
  coordinatesRoot = 'ox-map-coordinates',
  coordinatesText = 'ox-map-coordinates-text',
}
