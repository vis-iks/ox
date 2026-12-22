import { Component, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import {
  type ForceGraphLink,
  type ForceGraphNode,
  OxForceGraph,
  OxForceGraphGroup,
  OxForceGraphNode,
  OxForceGraphOverview,
} from 'optimus-ext/force-graph';
import { OxPanZoomMinimap } from 'optimus-ext/pan-zoom-minimap';

const NODES: readonly ForceGraphNode[] = [
  { id: 'platform', caption: 'Platform', group: 'Team' },
  { id: 'payments', caption: 'Payments', group: 'Team' },
  { id: 'robin', caption: 'Robin Vermeulen', group: 'Person', detail: 'Engineer' },
  { id: 'sam', caption: 'Sam de Wit', group: 'Person', detail: 'Engineer' },
  { id: 'noor', caption: 'Noor Bakker', group: 'Person', detail: 'Manager' },
  { id: 'checkout', caption: 'checkout-api', group: 'Service' },
  { id: 'psp', caption: 'payments-api', group: 'Service' },
];

const LINKS: readonly ForceGraphLink[] = [
  { id: 'l1', source: 'robin', target: 'platform', label: 'MEMBER_OF' },
  { id: 'l2', source: 'sam', target: 'payments', label: 'MEMBER_OF' },
  { id: 'l3', source: 'noor', target: 'payments', label: 'MEMBER_OF' },
  { id: 'l4', source: 'platform', target: 'checkout', label: 'OWNS' },
  { id: 'l5', source: 'payments', target: 'psp', label: 'OWNS' },
  { id: 'l6', source: 'checkout', target: 'psp', label: 'DEPENDS_ON' },
];

/**
 * Basic
 * Nodes laid out by forces and coloured by group; the legend shows or hides a group, a drag moves and pins a node, double-click or `E` asks to expand it. The host keeps the selection, the pins and the hidden groups: set them from the outputs.
 */
@Component({
  selector: 'ox-demo-force-graph-basic',
  imports: [OxForceGraph],
  template: `
    <ox-force-graph
      style="height: 24rem"
      [nodes]="nodes"
      [links]="links"
      [selectedId]="selected()"
      [pinned]="pinned()"
      [hiddenGroups]="hidden()"
      ariaLabel="People, teams and services"
      (onSelect)="selected.set($event)"
      (onPinChange)="pinned.set($event)"
      (onHiddenGroupsChange)="hidden.set($event)"
    />
  `,
})
export class ForceGraphBasicDemo {
  readonly nodes = NODES;
  readonly links = LINKS;
  readonly selected = signal<string | null>(null);
  readonly pinned = signal<readonly string[]>([]);
  readonly hidden = signal<readonly string[]>([]);
}

/**
 * Layers and a path
 * `layout="hierarchical"` puts the nodes in rows from `rootNode`; a `highlight` dims everything off a path.
 */
@Component({
  selector: 'ox-demo-force-graph-layers',
  imports: [OxForceGraph],
  template: `<ox-force-graph style="height: 24rem" layout="hierarchical" rootNode="platform" [nodes]="nodes" [links]="links" [highlight]="path" ariaLabel="Teams and services" />`,
})
export class ForceGraphLayersDemo {
  readonly nodes = NODES;
  readonly links = LINKS;
  readonly path = { nodes: ['robin', 'platform', 'checkout', 'psp'], links: ['l1', 'l4', 'l6'] };
}

/**
 * Overview
 * The overview is a part of its own: `ox-pan-zoom-minimap` in the `oxForceGraphOverview` slot, given the state and one rectangle per node.
 */
@Component({
  selector: 'ox-demo-force-graph-overview',
  imports: [OxForceGraph, OxForceGraphOverview, OxPanZoomMinimap],
  template: `
    <ox-force-graph style="height: 24rem" [nodes]="nodes" [links]="links" ariaLabel="People, teams and services">
      <ng-template oxForceGraphOverview let-pz let-items="items"><ox-pan-zoom-minimap [panZoom]="pz" [items]="items" /></ng-template>
    </ox-force-graph>
  `,
})
export class ForceGraphOverviewDemo {
  readonly nodes = NODES;
  readonly links = LINKS;
}

/**
 * Template
 * `oxForceGraphNode` draws a node (SVG around its centre, written with the `svg:` prefix) and `oxForceGraphGroup` a legend entry. The node keeps its role, focus, keys and drag.
 */
@Component({
  selector: 'ox-demo-force-graph-template',
  imports: [OxForceGraph, OxForceGraphNode, OxForceGraphGroup],
  template: `
    <ox-force-graph style="height: 24rem" [nodes]="nodes" [links]="links" [selectedId]="selected()" ariaLabel="People, teams and services" (onSelect)="selected.set($event)">
      <ng-template oxForceGraphNode let-node>
        <svg:rect
          x="-44"
          y="-13"
          width="88"
          height="26"
          rx="13"
          [attr.fill]="node.tone"
          [attr.fill-opacity]="node.selected ? 1 : 0.2"
          [attr.stroke]="node.tone"
          stroke-width="2"
        />
        <svg:text y="4" text-anchor="middle" font-size="11" fill="var(--p-text-color)">{{ node.caption }}</svg:text>
      </ng-template>
      <ng-template oxForceGraphGroup let-group><strong>{{ group.group }}</strong>&nbsp;({{ group.count }})</ng-template>
    </ox-force-graph>
  `,
})
export class ForceGraphTemplateDemo {
  readonly nodes = NODES;
  readonly links = LINKS;
  readonly selected = signal<string | null>(null);
}

/**
 * State
 * `oxForceGraphState` (or `stateTemplate`) replaces the legend and the drawing: a loading line, an error, a hint. Without it an empty graph says so in a line of text.
 */
@Component({
  selector: 'ox-demo-force-graph-state',
  imports: [OxForceGraph, Button],
  template: `
    <p-button [label]="loading() ? 'Finish loading' : 'Load again'" size="small" severity="secondary" (onClick)="loading.set(!loading())" />
    <ox-force-graph style="height: 20rem" [nodes]="nodes" [links]="links" [stateTemplate]="loading() ? loadingState : null" ariaLabel="People, teams and services" />
    <ng-template #loadingState><p style="margin: 0; padding: 0.75rem; color: var(--p-text-muted-color)">Loading the graph…</p></ng-template>
  `,
})
export class ForceGraphStateDemo {
  readonly nodes = NODES;
  readonly links = LINKS;
  readonly loading = signal(true);
}
