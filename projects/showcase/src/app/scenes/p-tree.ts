import { Component, signal } from '@angular/core';
import type { TreeNode } from '@openng/optimus-ui/api';
import { Tree } from '@openng/optimus-ui/tree';

@Component({
  selector: 'sc-scene-p-tree',
  imports: [Tree],
  template: `
    <p-tree [value]="folders" selectionMode="checkbox" [(selection)]="selected" />
  `,
})
export class TreeScene {
  readonly folders: TreeNode[] = [
    { key: 'e', label: 'Eider', icon: 'pi pi-folder', expanded: true, children: [{ key: 'e1', label: 'Safety plan', icon: 'pi pi-file' }, { key: 'e2', label: 'Fuel log', icon: 'pi pi-file' }] },
    { key: 'g', label: 'Grutto', icon: 'pi pi-folder', children: [{ key: 'g1', label: 'Refit', icon: 'pi pi-file' }] },
  ];
  readonly selected = signal<TreeNode[]>([this.folders[1]]);
}
