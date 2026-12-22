import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { forceGraphTokens } from './force-graph-tokens';

/** The CSS of `ox-force-graph`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-force-graph { display: flex; flex-direction: column; min-width: 0; min-height: dt('oxforcegraph.root.minHeight'); height: 100%; }
  .ox-force-graph-state { display: block; padding: dt('oxforcegraph.state.padding'); color: dt('oxforcegraph.state.color'); }
  .ox-force-graph-legend {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: dt('oxforcegraph.legend.gap');
    padding: dt('oxforcegraph.legend.paddingY') dt('oxforcegraph.legend.paddingX');
    border-bottom: 1px solid dt('oxforcegraph.legend.borderColor');
    color: dt('oxforcegraph.legend.color');
    font-size: dt('oxforcegraph.legend.fontSize');
    font-variant-numeric: tabular-nums;
  }
  .ox-force-graph-summary { margin-right: 0.375rem; color: dt('oxforcegraph.summary.color'); font-weight: 600; }
  .ox-force-graph-group {
    display: inline-flex;
    align-items: center;
    gap: 0.3125rem;
    padding: dt('oxforcegraph.group.paddingY') dt('oxforcegraph.group.paddingX');
    border: 1px solid dt('oxforcegraph.group.borderColor');
    border-radius: dt('oxforcegraph.group.borderRadius');
    background: dt('oxforcegraph.group.background');
    color: dt('oxforcegraph.group.color');
    font: inherit;
    cursor: pointer;
  }
  .ox-force-graph-group:hover { background: dt('oxforcegraph.group.hoverBackground'); }
  .ox-force-graph-group:focus-visible { outline: 2px solid dt('oxforcegraph.group.focusRingColor'); outline-offset: 1px; }
  .ox-force-graph-group-off { color: dt('oxforcegraph.legend.color'); text-decoration: line-through; }
  .ox-force-graph-group-off .ox-force-graph-swatch { background: transparent; }
  .ox-force-graph-swatch { width: 0.625rem; height: 0.625rem; border: 2px solid var(--ox-force-graph-tone); border-radius: 50%; background: var(--ox-force-graph-tone); }
  .ox-force-graph-count { color: dt('oxforcegraph.legend.color'); }
  .ox-force-graph-hidden { margin-left: auto; }
  .ox-force-graph-canvas.ox-pan-zoom {
    flex: 1 1 auto;
    min-height: dt('oxforcegraph.canvas.minHeight');
    background: dt('oxforcegraph.canvas.background');
  }
  .ox-force-graph-svg { position: absolute; top: 0; left: 0; width: 1px; height: 1px; overflow: visible; }
  .ox-force-graph-link { cursor: pointer; }
  .ox-force-graph-link-hit { fill: none; stroke: transparent; stroke-width: 10; }
  .ox-force-graph-link-line { fill: none; stroke: dt('oxforcegraph.link.color'); stroke-width: dt('oxforcegraph.link.width'); }
  .ox-force-graph-arrow { fill: dt('oxforcegraph.link.color'); }
  .ox-force-graph-arrow-active { fill: dt('oxforcegraph.link.activeColor'); }
  .ox-force-graph-link-label {
    fill: dt('oxforcegraph.link.labelColor');
    font-size: dt('oxforcegraph.link.labelFontSize');
    text-anchor: middle;
    dominant-baseline: central;
    paint-order: stroke;
    stroke: dt('oxforcegraph.canvas.background');
    stroke-width: 3px;
    pointer-events: none;
  }
  .ox-force-graph-link-active .ox-force-graph-link-line { stroke: dt('oxforcegraph.link.activeColor'); stroke-width: dt('oxforcegraph.link.activeWidth'); }
  .ox-force-graph-link-active .ox-force-graph-link-label { fill: dt('oxforcegraph.link.activeColor'); font-weight: 600; }
  .ox-force-graph-node { cursor: pointer; outline: none; }
  .ox-force-graph-node:focus-visible .ox-force-graph-dot { stroke: dt('oxforcegraph.node.activeColor'); stroke-width: 3; }
  .ox-force-graph-dot {
    fill: color-mix(in srgb, var(--ox-force-graph-tone) 78%, dt('oxforcegraph.group.background'));
    stroke: var(--ox-force-graph-tone);
    stroke-width: 1.5;
  }
  .ox-force-graph-icon { fill: dt('oxforcegraph.node.iconColor'); pointer-events: none; }
  .ox-force-graph-node:hover .ox-force-graph-dot { fill: var(--ox-force-graph-tone); }
  .ox-force-graph-node-selected .ox-force-graph-dot,
  .ox-force-graph-node-active .ox-force-graph-dot { stroke: dt('oxforcegraph.node.activeColor'); stroke-width: 3.5; }
  .ox-force-graph-pin { fill: dt('oxforcegraph.node.pinColor'); stroke: dt('oxforcegraph.canvas.background'); stroke-width: 1.5; }
  .ox-force-graph-caption {
    fill: dt('oxforcegraph.node.captionColor');
    font-size: dt('oxforcegraph.node.captionFontSize');
    text-anchor: middle;
    paint-order: stroke;
    stroke: dt('oxforcegraph.canvas.background');
    stroke-width: 3px;
    pointer-events: none;
  }
  .ox-force-graph-node-selected .ox-force-graph-caption { font-weight: 600; }
  .ox-force-graph-dim { opacity: dt('oxforcegraph.dim.opacity'); }
`;

const classes = {
  root: 'ox-force-graph p-component',
  state: 'ox-force-graph-state',
  legend: 'ox-force-graph-legend',
  summary: 'ox-force-graph-summary',
  group: ({ off }: { off?: boolean }) => ['ox-force-graph-group', { 'ox-force-graph-group-off': off }],
  swatch: 'ox-force-graph-swatch',
  count: 'ox-force-graph-count',
  hidden: 'ox-force-graph-hidden',
  canvas: 'ox-force-graph-canvas',
  svg: 'ox-force-graph-svg',
  link: ({ active, dim }: { active?: boolean; dim?: boolean }) => ['ox-force-graph-link', { 'ox-force-graph-link-active': active, 'ox-force-graph-dim': dim }],
  linkHit: 'ox-force-graph-link-hit',
  linkLine: 'ox-force-graph-link-line',
  linkLabel: 'ox-force-graph-link-label',
  node: ({ selected, active, dim }: { selected?: boolean; active?: boolean; dim?: boolean }) => [
    'ox-force-graph-node',
    { 'ox-force-graph-node-selected': selected, 'ox-force-graph-node-active': active, 'ox-force-graph-dim': dim },
  ],
  dot: 'ox-force-graph-dot',
  icon: 'ox-force-graph-icon',
  pin: 'ox-force-graph-pin',
  caption: 'ox-force-graph-caption',
  arrow: ({ active }: { active?: boolean }) => ['ox-force-graph-arrow', { 'ox-force-graph-arrow-active': active }],
};

@Injectable()
export class ForceGraphStyle extends OxStyle {
  override name = 'oxforcegraph';
  override tokens = forceGraphTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum ForceGraphClasses {
  root = 'ox-force-graph',
  state = 'ox-force-graph-state',
  legend = 'ox-force-graph-legend',
  summary = 'ox-force-graph-summary',
  group = 'ox-force-graph-group',
  swatch = 'ox-force-graph-swatch',
  count = 'ox-force-graph-count',
  hidden = 'ox-force-graph-hidden',
  canvas = 'ox-force-graph-canvas',
  svg = 'ox-force-graph-svg',
  link = 'ox-force-graph-link',
  linkHit = 'ox-force-graph-link-hit',
  linkLine = 'ox-force-graph-link-line',
  linkLabel = 'ox-force-graph-link-label',
  node = 'ox-force-graph-node',
  dot = 'ox-force-graph-dot',
  icon = 'ox-force-graph-icon',
  pin = 'ox-force-graph-pin',
  caption = 'ox-force-graph-caption',
  arrow = 'ox-force-graph-arrow',
}
