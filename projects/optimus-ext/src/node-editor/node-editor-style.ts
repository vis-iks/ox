import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { nodeEditorTokens } from './node-editor-tokens';

/** The CSS of `ox-node-editor`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-node-editor { display: flex; flex-direction: column; min-width: 0; min-height: dt('oxnodeeditor.root.minHeight'); height: 100%; }
  .ox-node-editor-state { display: block; padding: dt('oxnodeeditor.state.padding'); color: dt('oxnodeeditor.state.color'); }
  .ox-node-editor-toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: dt('oxnodeeditor.toolbar.gap');
    padding: dt('oxnodeeditor.toolbar.paddingY') dt('oxnodeeditor.toolbar.paddingX');
    border-bottom: 1px solid dt('oxnodeeditor.toolbar.borderColor');
  }
  .ox-node-editor-title { color: dt('oxnodeeditor.title.color'); font-size: dt('oxnodeeditor.title.fontSize'); }
  .ox-node-editor-separator { align-self: stretch; width: 1px; margin: 0 0.125rem; background: dt('oxnodeeditor.toolbar.borderColor'); }
  .ox-node-editor-palette-item {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    cursor: pointer;
  }
  .ox-node-editor-palette-item:focus-visible { outline: 2px solid dt('oxnodeeditor.node.focusRingColor'); outline-offset: 2px; }
  .ox-node-editor-canvas.ox-pan-zoom {
    flex: 1 1 auto;
    min-height: dt('oxnodeeditor.canvas.minHeight');
    background: dt('oxnodeeditor.canvas.background');
  }
  .ox-node-editor-connecting { cursor: crosshair; }
  .ox-node-editor-edges { position: absolute; top: 0; left: 0; overflow: visible; pointer-events: none; }
  .ox-node-editor-edge { fill: none; stroke: dt('oxnodeeditor.edge.color'); stroke-width: dt('oxnodeeditor.edge.width'); }
  .ox-node-editor-edge-flagged { stroke: dt('oxnodeeditor.edge.flaggedColor'); stroke-dasharray: 6 4; }
  .ox-node-editor-edge-pending { stroke: dt('oxnodeeditor.edge.pendingColor'); stroke-dasharray: 4 4; }
  .ox-node-editor-node {
    position: absolute;
    display: flex;
    align-items: center;
    gap: dt('oxnodeeditor.node.gap');
    box-sizing: border-box;
    padding: dt('oxnodeeditor.node.padding');
    border: 1px solid dt('oxnodeeditor.node.borderColor');
    border-radius: dt('oxnodeeditor.node.borderRadius');
    background: dt('oxnodeeditor.node.background');
    color: dt('oxnodeeditor.node.color');
    cursor: move;
  }
  .ox-node-editor-node:focus-visible { outline: 2px solid dt('oxnodeeditor.node.selectedBorderColor'); outline-offset: 2px; }
  .ox-node-editor-node-flagged { border-color: dt('oxnodeeditor.node.flaggedColor'); }
  .ox-node-editor-node-selected {
    border-color: dt('oxnodeeditor.node.selectedBorderColor');
    background: dt('oxnodeeditor.node.selectedBackground');
    outline: 2px solid dt('oxnodeeditor.node.focusRingColor');
    outline-offset: -1px;
  }
  .ox-node-editor-icon { flex: none; color: dt('oxnodeeditor.icon.color'); }
  .ox-node-editor-text { display: flex; flex: 1; flex-direction: column; min-width: 0; line-height: 1.25; }
  .ox-node-editor-label { overflow: hidden; font-size: dt('oxnodeeditor.label.fontSize'); font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
  .ox-node-editor-kind { color: dt('oxnodeeditor.kind.color'); font-size: dt('oxnodeeditor.kind.fontSize'); }
  .ox-node-editor-warn { color: dt('oxnodeeditor.node.flaggedColor'); font-size: 0.75rem; }
  .ox-node-editor-port {
    position: absolute;
    top: 50%;
    box-sizing: border-box;
    width: dt('oxnodeeditor.port.size');
    height: dt('oxnodeeditor.port.size');
    border: 2px solid dt('oxnodeeditor.port.borderColor');
    border-radius: 50%;
    background: dt('oxnodeeditor.port.background');
    transform: translateY(-50%);
  }
  /* A larger target than the dot, for a pointer or a finger. */
  .ox-node-editor-port::after { position: absolute; inset: -8px; content: ''; }
  .ox-node-editor-port-in { left: -7px; }
  .ox-node-editor-port-out { right: -7px; border-color: dt('oxnodeeditor.port.outColor'); cursor: crosshair; }
  .ox-node-editor-port-out:hover { background: dt('oxnodeeditor.port.outColor'); }
  .ox-node-editor-empty { position: absolute; inset: 40% 1rem auto; margin: 0; color: dt('oxnodeeditor.empty.color'); text-align: center; pointer-events: none; }
  .ox-node-editor-issues {
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
    margin: 0;
    padding: dt('oxnodeeditor.issues.paddingY') dt('oxnodeeditor.issues.paddingX');
    border-top: 1px solid dt('oxnodeeditor.issues.borderColor');
    font-size: dt('oxnodeeditor.issues.fontSize');
    list-style: none;
  }
  .ox-node-editor-issues:empty { display: none; }
  .ox-node-editor-issue { display: flex; align-items: center; gap: 0.375rem; }
  .ox-node-editor-issue-warn .pi { color: dt('oxnodeeditor.issues.warnColor'); }
  .ox-node-editor-issue-ok .pi { color: dt('oxnodeeditor.issues.okColor'); }
  .ox-node-editor-live { min-height: 1rem; margin: 0; padding: 0 0.5rem 0.25rem; color: dt('oxnodeeditor.live.color'); font-size: dt('oxnodeeditor.live.fontSize'); }
`;

const classes = {
  root: 'ox-node-editor p-component',
  state: 'ox-node-editor-state',
  toolbar: 'ox-node-editor-toolbar',
  title: 'ox-node-editor-title',
  separator: 'ox-node-editor-separator',
  paletteItem: 'ox-node-editor-palette-item',
  canvas: ({ connecting }: { connecting?: boolean }) => ['ox-node-editor-canvas', { 'ox-node-editor-connecting': connecting }],
  edges: 'ox-node-editor-edges',
  edge: ({ flagged, pending }: { flagged?: boolean; pending?: boolean }) => ['ox-node-editor-edge', { 'ox-node-editor-edge-flagged': flagged, 'ox-node-editor-edge-pending': pending }],
  nodes: 'ox-node-editor-nodes',
  node: ({ selected, flagged }: { selected?: boolean; flagged?: boolean }) => ['ox-node-editor-node', { 'ox-node-editor-node-selected': selected, 'ox-node-editor-node-flagged': flagged }],
  icon: 'ox-node-editor-icon',
  text: 'ox-node-editor-text',
  label: 'ox-node-editor-label',
  kind: 'ox-node-editor-kind',
  warn: 'ox-node-editor-warn',
  port: ({ side }: { side: 'in' | 'out' }) => ['ox-node-editor-port', `ox-node-editor-port-${side}`],
  empty: 'ox-node-editor-empty',
  issues: 'ox-node-editor-issues',
  issue: ({ ok }: { ok?: boolean }) => ['ox-node-editor-issue', ok ? 'ox-node-editor-issue-ok' : 'ox-node-editor-issue-warn'],
  live: 'ox-node-editor-live',
};

@Injectable()
export class NodeEditorStyle extends OxStyle {
  override name = 'oxnodeeditor';
  override tokens = nodeEditorTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum NodeEditorClasses {
  root = 'ox-node-editor',
  state = 'ox-node-editor-state',
  toolbar = 'ox-node-editor-toolbar',
  title = 'ox-node-editor-title',
  separator = 'ox-node-editor-separator',
  paletteItem = 'ox-node-editor-palette-item',
  canvas = 'ox-node-editor-canvas',
  edges = 'ox-node-editor-edges',
  edge = 'ox-node-editor-edge',
  nodes = 'ox-node-editor-nodes',
  node = 'ox-node-editor-node',
  icon = 'ox-node-editor-icon',
  text = 'ox-node-editor-text',
  label = 'ox-node-editor-label',
  kind = 'ox-node-editor-kind',
  warn = 'ox-node-editor-warn',
  port = 'ox-node-editor-port',
  empty = 'ox-node-editor-empty',
  issues = 'ox-node-editor-issues',
  issue = 'ox-node-editor-issue',
  live = 'ox-node-editor-live',
}
