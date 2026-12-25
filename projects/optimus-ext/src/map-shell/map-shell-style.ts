import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { mapShellTokens } from './map-shell-tokens';

/** The CSS of `ox-map-shell`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-map-shell {
    position: relative;
    display: flex;
    flex-direction: column;
    box-sizing: border-box;
    width: 100%;
    height: dt('oxmapshell.root.height');
    min-height: 0;
    overflow: hidden;
    background: dt('oxmapshell.root.background');
    color: dt('oxmapshell.root.color');
    isolation: isolate;
  }
  .ox-map-shell-body { --ox-side-sheet-width: dt('oxmapshell.sidebar.width'); position: relative; display: flex; flex: 1 1 auto; min-height: 0; }
  .ox-map-shell-rail {
    display: flex;
    flex: none;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    gap: 0.25rem;
    box-sizing: border-box;
    width: dt('oxmapshell.rail.width');
    padding: dt('oxmapshell.rail.padding');
    border-right: 1px solid dt('oxmapshell.root.borderColor');
    background: dt('oxmapshell.rail.background');
    overflow-y: auto;
  }
  .ox-map-shell-rail-group { display: flex; flex-direction: column; gap: 0.25rem; }
  .ox-map-shell-rail-item { position: relative; display: block; }
  /* With labels every item is a tile: icon over name. */
  .ox-map-shell-rail-labels .ox-map-shell-rail { width: dt('oxmapshell.rail.labelWidth'); }
  .ox-map-shell-rail-labels .ox-map-shell-rail-item .p-button {
    gap: 0.25rem;
    width: calc(dt('oxmapshell.rail.labelWidth') - 0.75rem);
    padding: 0.5rem 0.125rem;
    font-size: dt('oxmapshell.rail.labelFontSize');
  }
  .ox-map-shell-rail-labels .ox-map-shell-rail-item .p-button-icon { font-size: 1.25rem; }
  .ox-map-shell-rail-labels .ox-map-shell-rail-item .p-button[aria-pressed='true'],
  .ox-map-shell-rail-labels .ox-map-shell-rail-item .p-button[aria-pressed='true']:hover { border-color: transparent; background: dt('oxmapshell.rail.activeBackground'); color: dt('oxmapshell.rail.activeColor'); }
  .ox-map-shell-badge {
    position: absolute;
    top: -0.125rem;
    right: -0.125rem;
    display: grid;
    place-items: center;
    min-width: 1rem;
    height: 1rem;
    padding: 0 0.25rem;
    border-radius: 0.5rem;
    background: dt('oxmapshell.badge.background');
    color: dt('oxmapshell.badge.color');
    font-size: dt('oxmapshell.badge.fontSize');
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    pointer-events: none;
  }
  .ox-map-shell-map { position: relative; flex: 1 1 auto; min-width: 0; }
  .ox-map-shell-map > ox-map { position: absolute; inset: 0; height: auto; }
  .ox-map-shell-top {
    position: absolute;
    top: dt('oxmapshell.top.inset');
    left: dt('oxmapshell.top.inset');
    right: dt('oxmapshell.top.inset');
    z-index: 3;
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    justify-content: space-between;
    gap: dt('oxmapshell.top.gap');
    pointer-events: none;
  }
  :where(.ox-map-shell-top > *) { pointer-events: auto; }
  .ox-map-shell-top:empty, .ox-map-shell-status:empty { display: none; }
  .ox-map-shell-edge {
    position: absolute;
    top: 50%;
    left: 0;
    z-index: 4;
    display: grid;
    place-items: center;
    width: dt('oxmapshell.edge.width');
    height: dt('oxmapshell.edge.height');
    padding: 0;
    border: 1px solid dt('oxmapshell.root.borderColor');
    border-left: 0;
    border-radius: 0 dt('oxmapshell.edge.borderRadius') dt('oxmapshell.edge.borderRadius') 0;
    background: dt('oxmapshell.edge.background');
    color: dt('oxmapshell.edge.color');
    cursor: pointer;
    transform: translateY(-50%);
  }
  .ox-map-shell-edge:hover { color: dt('oxmapshell.edge.hoverColor'); }
  .ox-map-shell-edge:focus-visible { outline: 2px solid dt('oxmapshell.root.focusRingColor'); outline-offset: 1px; }
  .ox-map-shell-edge .pi { font-size: 0.75rem; transition: rotate dt('oxmapshell.edge.duration'); }
  .ox-map-shell-edge[aria-expanded='false'] .pi { rotate: 180deg; }
  @media (prefers-reduced-motion: reduce) { .ox-map-shell-edge .pi { transition: none; } }
  .ox-map-shell-status {
    display: flex;
    flex: none;
    align-items: center;
    gap: dt('oxmapshell.status.gap');
    min-width: 0;
    padding: dt('oxmapshell.status.padding');
    overflow: hidden;
    border-top: 1px solid dt('oxmapshell.root.borderColor');
    background: dt('oxmapshell.status.background');
    font-size: dt('oxmapshell.status.fontSize');
    white-space: nowrap;
  }
  .ox-map-shell-phone .ox-map-shell-body:has(> .ox-map-shell-rail) > ox-side-sheet { left: dt('oxmapshell.rail.width'); }
`;

const classes = {
  root: ({ instance }: { instance: { isPhone(): boolean; labelled(): boolean } }) => ['ox-map-shell p-component', { 'ox-map-shell-phone': instance.isPhone(), 'ox-map-shell-rail-labels': instance.labelled() }],
  body: 'ox-map-shell-body',
  rail: 'ox-map-shell-rail',
  railGroup: 'ox-map-shell-rail-group',
  railItem: 'ox-map-shell-rail-item',
  badge: 'ox-map-shell-badge',
  map: 'ox-map-shell-map',
  top: 'ox-map-shell-top',
  edge: 'ox-map-shell-edge',
  status: 'ox-map-shell-status',
};

@Injectable()
export class MapShellStyle extends OxStyle {
  override name = 'oxmapshell';
  override tokens = mapShellTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum MapShellClasses {
  root = 'ox-map-shell',
  body = 'ox-map-shell-body',
  rail = 'ox-map-shell-rail',
  railGroup = 'ox-map-shell-rail-group',
  railItem = 'ox-map-shell-rail-item',
  badge = 'ox-map-shell-badge',
  map = 'ox-map-shell-map',
  top = 'ox-map-shell-top',
  edge = 'ox-map-shell-edge',
  status = 'ox-map-shell-status',
}
