import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { mapLegendTokens } from './map-legend-tokens';

/** The CSS of `ox-map-legend` and `ox-map-legend-swatch`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-map-legend {
    display: flex;
    flex-direction: column;
    gap: dt('oxmaplegend.root.gap');
    box-sizing: border-box;
    max-width: min(100%, dt('oxmaplegend.root.maxWidth'));
    padding: dt('oxmaplegend.root.padding');
    border: 1px solid dt('oxmaplegend.root.borderColor');
    border-radius: dt('oxmaplegend.root.borderRadius');
    background: dt('oxmaplegend.root.background');
    color: dt('oxmaplegend.root.color');
    box-shadow: dt('oxmaplegend.root.shadow');
    font-size: dt('oxmaplegend.root.fontSize');
    line-height: 1.35;
  }
  .ox-map-legend-bare { padding: 0; border: 0; border-radius: 0; background: none; box-shadow: none; }
  .ox-map-legend-title,
  .ox-map-legend-group-title {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    width: 100%;
    margin: 0;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    font-weight: dt('oxmaplegend.title.fontWeight');
    text-align: start;
  }
  .ox-map-legend-group-title { color: dt('oxmaplegend.groupTitle.color'); font-size: dt('oxmaplegend.groupTitle.fontSize'); text-transform: uppercase; letter-spacing: 0.04em; }
  button.ox-map-legend-title,
  button.ox-map-legend-group-title,
  button.ox-map-legend-entry { cursor: pointer; }
  button.ox-map-legend-title:focus-visible,
  button.ox-map-legend-group-title:focus-visible,
  button.ox-map-legend-entry:focus-visible { outline: 2px solid dt('oxmaplegend.root.focusRingColor'); outline-offset: 2px; border-radius: 0.25rem; }
  .ox-map-legend-chevron { font-size: 0.75rem; transition: transform 120ms ease; }
  [aria-expanded='false'] > .ox-map-legend-chevron { transform: rotate(-90deg); }
  @media (prefers-reduced-motion: reduce) {
    .ox-map-legend-chevron { transition: none; }
  }
  .ox-map-legend-group { display: flex; flex-direction: column; gap: 0.25rem; min-width: 0; }
  .ox-map-legend-entries { display: flex; flex-direction: column; gap: dt('oxmaplegend.entry.gap'); margin: 0; padding: 0; list-style: none; }
  .ox-map-legend-entry {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
    margin: 0;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    text-align: start;
  }
  .ox-map-legend-entry-hidden { opacity: dt('oxmaplegend.hidden.opacity'); }
  .ox-map-legend-entry-hidden .ox-map-legend-label { text-decoration: line-through; }
  .ox-map-legend-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ox-map-legend-scale, .ox-map-legend-sizes { display: flex; flex-direction: column; gap: 0.25rem; min-width: 7rem; }
  .ox-map-legend-bar { display: flex; height: dt('oxmaplegend.scale.height'); overflow: hidden; border-radius: dt('oxmaplegend.scale.borderRadius'); }
  .ox-map-legend-step { flex: 1 1 0; }
  .ox-map-legend-ticks { position: relative; height: 1.1em; color: dt('oxmaplegend.tick.color'); font-size: dt('oxmaplegend.tick.fontSize'); font-variant-numeric: tabular-nums; }
  .ox-map-legend-tick { position: absolute; transform: translateX(-50%); white-space: nowrap; }
  .ox-map-legend-tick:first-child { transform: none; }
  .ox-map-legend-tick:last-child { transform: translateX(-100%); }
  .ox-map-legend-tick:only-child { transform: translateX(-50%); }
  .ox-map-legend-circles { display: flex; align-items: flex-end; gap: 0.75rem; }
  .ox-map-legend-size { display: flex; flex-direction: column; align-items: center; gap: 0.125rem; color: dt('oxmaplegend.tick.color'); font-size: dt('oxmaplegend.tick.fontSize'); }
  .ox-map-legend-circle { display: block; box-sizing: border-box; border: 2px solid currentColor; border-radius: 50%; background: color-mix(in srgb, currentColor 25%, transparent); }

  .ox-map-legend-swatch { display: inline-flex; flex: none; align-items: center; gap: 0.5rem; min-width: 0; }
  .ox-map-legend-swatch-symbol { display: inline-grid; place-items: center; width: dt('oxmaplegend.swatch.width'); height: dt('oxmaplegend.swatch.height'); }
  .ox-map-legend-swatch-disc {
    display: inline-grid;
    place-items: center;
    width: dt('oxmaplegend.swatch.discSize');
    height: dt('oxmaplegend.swatch.discSize');
    border-radius: 50%;
    background: currentColor;
  }
  .ox-map-legend-swatch-disc > svg, .ox-map-legend-swatch-disc > * { color: dt('oxmaplegend.swatch.iconColor'); }
  .ox-map-legend-swatch-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ox-map-legend-swatch-label:empty { display: none; }
`;

const classes = {
  root: ({ instance }: { instance: { bare(): boolean } }) => ['ox-map-legend p-component', { 'ox-map-legend-bare': instance.bare() }],
  title: 'ox-map-legend-title',
  chevron: 'ox-map-legend-chevron',
  group: 'ox-map-legend-group',
  groupTitle: 'ox-map-legend-group-title',
  entries: 'ox-map-legend-entries',
  entry: ({ hidden }: { hidden?: boolean }) => ['ox-map-legend-entry', { 'ox-map-legend-entry-hidden': hidden }],
  label: 'ox-map-legend-label',
  scale: 'ox-map-legend-scale',
  bar: 'ox-map-legend-bar',
  step: 'ox-map-legend-step',
  ticks: 'ox-map-legend-ticks',
  tick: 'ox-map-legend-tick',
  sizes: 'ox-map-legend-sizes',
  circles: 'ox-map-legend-circles',
  size: 'ox-map-legend-size',
  circle: 'ox-map-legend-circle',
  swatch: 'ox-map-legend-swatch p-component',
  swatchSymbol: 'ox-map-legend-swatch-symbol',
  swatchLabel: 'ox-map-legend-swatch-label',
};

@Injectable()
export class MapLegendStyle extends OxStyle {
  override name = 'oxmaplegend';
  override tokens = mapLegendTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum MapLegendClasses {
  root = 'ox-map-legend',
  title = 'ox-map-legend-title',
  chevron = 'ox-map-legend-chevron',
  group = 'ox-map-legend-group',
  groupTitle = 'ox-map-legend-group-title',
  entries = 'ox-map-legend-entries',
  entry = 'ox-map-legend-entry',
  label = 'ox-map-legend-label',
  scale = 'ox-map-legend-scale',
  bar = 'ox-map-legend-bar',
  step = 'ox-map-legend-step',
  ticks = 'ox-map-legend-ticks',
  tick = 'ox-map-legend-tick',
  sizes = 'ox-map-legend-sizes',
  circles = 'ox-map-legend-circles',
  size = 'ox-map-legend-size',
  circle = 'ox-map-legend-circle',
  swatch = 'ox-map-legend-swatch',
  swatchSymbol = 'ox-map-legend-swatch-symbol',
  swatchLabel = 'ox-map-legend-swatch-label',
}
