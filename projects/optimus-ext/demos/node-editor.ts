import { Component, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { type NodeGraphModel, type NodeKind, OxNodeEditor, OxNodeEditorNode, OxNodeEditorOverview, OxNodeEditorPaletteItem } from 'optimus-ext/node-editor';
import { OxPanZoomMinimap } from 'optimus-ext/pan-zoom-minimap';

const KINDS: readonly NodeKind[] = [
  { kind: 'trigger', label: 'Trigger', icon: 'pi-bolt', input: false, output: true },
  { kind: 'condition', label: 'Condition', icon: 'pi-filter', input: true, output: true },
  { kind: 'action', label: 'Action', icon: 'pi-send', input: true, output: true },
];

const WORKFLOW: NodeGraphModel = {
  nodes: [
    { id: 'node-1', kind: 'trigger', label: 'Stock below reorder point', x: 0, y: 60 },
    { id: 'node-2', kind: 'condition', label: 'Supplier has capacity', x: 260, y: 60 },
    { id: 'node-3', kind: 'action', label: 'Email the supplier', x: 520, y: 20 },
    { id: 'node-4', kind: 'action', label: 'Tell the planner', x: 520, y: 120 },
  ],
  edges: [
    { id: 'e1', from: 'node-1', to: 'node-2' },
    { id: 'e2', from: 'node-2', to: 'node-3' },
  ],
};

/**
 * Basic
 * Controlled: it shows `model` and reports every edit as a new model through `onModelChange`. Drag from an output port onto a node to connect; every drag has a key (arrows move, `C` connects, Delete removes). The graph is checked as you go.
 */
@Component({
  selector: 'ox-demo-node-editor-basic',
  imports: [OxNodeEditor],
  template: `
    <ox-node-editor
      style="height: 24rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius)"
      [model]="model()"
      [kinds]="kinds"
      [selectedId]="selected()"
      ariaLabel="Workflow"
      (onModelChange)="model.set($event)"
      (onSelect)="selected.set($event)"
    />
  `,
})
export class NodeEditorBasicDemo {
  readonly kinds = KINDS;
  readonly model = signal(WORKFLOW);
  readonly selected = signal<string | null>(null);
}

/**
 * Start from the palette
 * An empty model shows a hint (`emptyMessage` sets your own); a new node lands in the middle of the view.
 */
@Component({
  selector: 'ox-demo-node-editor-empty',
  imports: [OxNodeEditor],
  template: `
    <ox-node-editor
      style="height: 18rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius)"
      [model]="model()"
      [kinds]="kinds"
      [selectedId]="selected()"
      emptyMessage="Nothing here yet. Press Trigger to start."
      (onModelChange)="model.set($event)"
      (onSelect)="selected.set($event)"
    />
  `,
})
export class NodeEditorEmptyDemo {
  readonly kinds = KINDS;
  readonly model = signal<NodeGraphModel>({ nodes: [], edges: [] });
  readonly selected = signal<string | null>(null);
}

/**
 * Overview
 * The overview is a part of its own: `ox-pan-zoom-minimap` in the `oxNodeEditorOverview` slot, given the state and one rectangle per node.
 */
@Component({
  selector: 'ox-demo-node-editor-overview',
  imports: [OxNodeEditor, OxNodeEditorOverview, OxPanZoomMinimap],
  template: `
    <ox-node-editor style="height: 24rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius)" [model]="model()" [kinds]="kinds" [selectedId]="selected()" (onModelChange)="model.set($event)" (onSelect)="selected.set($event)">
      <ng-template oxNodeEditorOverview let-pz let-items="items"><ox-pan-zoom-minimap [panZoom]="pz" [items]="items" /></ng-template>
    </ox-node-editor>
  `,
})
export class NodeEditorOverviewDemo {
  readonly kinds = KINDS;
  readonly model = signal(WORKFLOW);
  readonly selected = signal<string | null>(null);
}

/**
 * Template
 * `oxNodeEditorNode` draws what is inside a node, `oxNodeEditorPaletteItem` what is inside a palette button. The node keeps its box, ports, role and keys; its size is `nodeSize`.
 */
@Component({
  selector: 'ox-demo-node-editor-template',
  imports: [OxNodeEditor, OxNodeEditorNode, OxNodeEditorPaletteItem],
  template: `
    <ox-node-editor
      style="height: 24rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius)"
      [model]="model()"
      [kinds]="kinds"
      [selectedId]="selected()"
      [nodeSize]="{ width: 200, height: 56 }"
      (onModelChange)="model.set($event)"
      (onSelect)="selected.set($event)"
    >
      <ng-template oxNodeEditorNode let-view>
        <span style="display: grid; gap: 0.125rem; min-width: 0; flex: 1">
          <strong style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap">{{ view.node.label }}</strong>
          <small style="color: var(--p-text-muted-color)">{{ view.kindLabel }}{{ view.flagged ? ' · needs a link' : '' }}</small>
        </span>
      </ng-template>
      <ng-template oxNodeEditorPaletteItem let-item>
        <i [class]="item.icon" aria-hidden="true"></i>
        <span>+ {{ item.kind.label }}</span>
      </ng-template>
    </ox-node-editor>
  `,
})
export class NodeEditorTemplateDemo {
  readonly kinds = KINDS;
  readonly model = signal(WORKFLOW);
  readonly selected = signal<string | null>(null);
}

/**
 * State
 * `oxNodeEditorState` (or `stateTemplate`) replaces the canvas and the problems list while the palette stays: a loading line, an error.
 */
@Component({
  selector: 'ox-demo-node-editor-state',
  imports: [OxNodeEditor, Button],
  template: `
    <p-button [label]="loading() ? 'Finish loading' : 'Load again'" size="small" severity="secondary" (onClick)="loading.set(!loading())" />
    <ox-node-editor style="height: 18rem" [model]="model" [kinds]="kinds" [stateTemplate]="loading() ? loadingState : null" />
    <ng-template #loadingState><p style="margin: 0; padding: 0.75rem; color: var(--p-text-muted-color)">Loading the workflow…</p></ng-template>
  `,
})
export class NodeEditorStateDemo {
  readonly kinds = KINDS;
  readonly model = WORKFLOW;
  readonly loading = signal(true);
}
