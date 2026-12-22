import { Component, signal } from '@angular/core';
import { OX_TREE_IMPORTS, type OxTreeNode } from 'optimus-ext/tree';

@Component({
  selector: 'sc-scene-tree',
  imports: [OX_TREE_IMPORTS],
  template: `<ox-tree [nodes]="nodes" ariaLabel="Fleet documents" [(selected)]="selected" [(expanded)]="expanded" />`,
})
export class TreeScene {
  readonly selected = signal<readonly string[]>(['rafts']);
  readonly expanded = signal<readonly string[]>(['eider', 'safety']);
  readonly nodes: readonly OxTreeNode[] = [
    {
      id: 'eider',
      label: 'Eider',
      icon: 'pi pi-folder',
      children: [
        {
          id: 'safety',
          label: 'Safety',
          icon: 'pi pi-folder',
          children: [
            { id: 'rafts', label: 'Life rafts', icon: 'pi pi-file', badge: 'due' },
            { id: 'drills', label: 'Fire drills', icon: 'pi pi-file' },
          ],
        },
        { id: 'refit', label: 'Winter refit', icon: 'pi pi-folder', count: 14, children: [{ id: 'battery', label: 'Battery', icon: 'pi pi-file' }] },
      ],
    },
    { id: 'grutto', label: 'Grutto', icon: 'pi pi-folder', children: [{ id: 'survey', label: 'Survey', icon: 'pi pi-file' }] },
    { id: 'sold', label: 'Sold ships', icon: 'pi pi-box', disabled: true },
  ];
}
