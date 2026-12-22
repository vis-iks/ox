import { Component, signal } from '@angular/core';
import { type ForceGraphLink, type ForceGraphNode, OxForceGraph } from 'optimus-ext/force-graph';

@Component({
  selector: 'sc-scene-force-graph',
  imports: [OxForceGraph],
  template: `
    <ox-force-graph
      style="height: 25rem"
      [nodes]="nodes"
      [links]="links"
      [selectedId]="selected()"
      [pinned]="pinned()"
      [hiddenGroups]="hidden()"
      ariaLabel="Ports, ships and crew"
      (onSelect)="selected.set($event)"
      (onPinChange)="pinned.set($event)"
      (onHiddenGroupsChange)="hidden.set($event)"
    />
  `,
})
export class ForceGraphScene {
  readonly selected = signal<string | null>('eider');
  readonly pinned = signal<readonly string[]>([]);
  readonly hidden = signal<readonly string[]>([]);
  readonly nodes: readonly ForceGraphNode[] = [
    { id: 'harlingen', caption: 'Harlingen', group: 'Port' },
    { id: 'vlieland', caption: 'Vlieland', group: 'Port' },
    { id: 'terschelling', caption: 'Terschelling', group: 'Port' },
    { id: 'ameland', caption: 'Ameland', group: 'Port' },
    { id: 'eider', caption: 'Eider', group: 'Ship' },
    { id: 'scholekster', caption: 'Scholekster', group: 'Ship' },
    { id: 'grutto', caption: 'Grutto', group: 'Ship' },
    { id: 'ines', caption: 'Ines Carvalho', group: 'Crew', detail: 'Captain' },
    { id: 'noor', caption: 'Noor Bakker', group: 'Crew', detail: 'Deck' },
  ];
  readonly links: readonly ForceGraphLink[] = [
    { id: '1', source: 'eider', target: 'harlingen', label: 'LEAVES' },
    { id: '2', source: 'eider', target: 'vlieland', label: 'CALLS_AT' },
    { id: '3', source: 'eider', target: 'terschelling', label: 'CALLS_AT' },
    { id: '4', source: 'scholekster', target: 'harlingen', label: 'LEAVES' },
    { id: '5', source: 'scholekster', target: 'terschelling', label: 'CALLS_AT' },
    { id: '7', source: 'grutto', target: 'ameland', label: 'CALLS_AT' },
    { id: '8', source: 'ines', target: 'eider', label: 'SAILS_ON' },
    { id: '10', source: 'noor', target: 'scholekster', label: 'SAILS_ON' },
  ];
}
