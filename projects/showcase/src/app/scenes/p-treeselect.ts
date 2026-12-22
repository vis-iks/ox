import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { TreeNode } from '@openng/optimus-ui/api';
import { TreeSelect } from '@openng/optimus-ui/treeselect';

@Component({
  selector: 'sc-scene-p-treeselect',
  imports: [FormsModule, TreeSelect],
  template: `
    <p-treeselect [options]="decks" [(ngModel)]="deck" placeholder="Deck" ariaLabel="Deck" fluid />
  `,
})
export class TreeselectScene {
  readonly decks: TreeNode[] = [
    { key: 'e', label: 'Eider', expanded: true, children: [{ key: 'e1', label: 'Car deck' }, { key: 'e2', label: 'Sun deck' }] },
    { key: 'g', label: 'Grutto', children: [{ key: 'g1', label: 'Car deck' }] },
  ];
  readonly deck = signal<TreeNode | null>(this.decks[0].children?.[1] ?? null);
}
