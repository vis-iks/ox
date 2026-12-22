import { Component } from '@angular/core';
import type { TreeNode } from '@openng/optimus-ui/api';
import { TreeTableModule } from '@openng/optimus-ui/treetable';

@Component({
  selector: 'sc-scene-p-treetable',
  imports: [TreeTableModule],
  template: `
    <p-treetable [value]="files">
      <ng-template #header><tr><th>Name</th><th>Size</th></tr></ng-template>
      <ng-template #body let-node let-file="rowData">
        <tr [ttRow]="node">
          <td><div class="name"><p-treetable-toggler [rowNode]="node" />{{ file.name }}</div></td>
          <td>{{ file.size }}</td>
        </tr>
      </ng-template>
    </p-treetable>
  `,
  styles: `
    .name { display: flex; align-items: center; gap: 0.5rem; }
  `,
})
export class TreetableScene {
  readonly files: TreeNode[] = [
    { data: { name: 'Eider', size: '48 MB' }, expanded: true, children: [{ data: { name: 'Safety plan.pdf', size: '3 MB' } }, { data: { name: 'Refit.zip', size: '45 MB' } }] },
    { data: { name: 'Grutto', size: '12 MB' }, children: [{ data: { name: 'Fuel log.csv', size: '12 MB' } }] },
  ];
}
