import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { ContextMenu } from '@openng/optimus-ui/contextmenu';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { OX_TREE_IMPORTS, type OxTreeNode, type TreeMoveCheck, applyMove } from 'optimus-ext/tree';

const FOLDERS: readonly OxTreeNode[] = [
  {
    id: 'work',
    label: 'Work',
    icon: 'pi pi-folder',
    children: [
      { id: 'plans', label: 'Plans', icon: 'pi pi-folder', children: [{ id: 'budget', label: 'Budget', icon: 'pi pi-file', count: 4 }] },
      { id: 'letters', label: 'Letters', icon: 'pi pi-file', badge: 'new' },
    ],
  },
  { id: 'home', label: 'Home', icon: 'pi pi-folder', children: [{ id: 'recipes', label: 'Recipes', icon: 'pi pi-file' }] },
  { id: 'archive', label: 'Archive', icon: 'pi pi-box', disabled: true },
];

/**
 * Basic
 * Walk with the arrow keys, Home and End, open all siblings with `*`, or type a name.
 */
@Component({
  selector: 'ox-demo-tree-basic',
  imports: [OX_TREE_IMPORTS],
  template: `
    <ox-tree [nodes]="nodes" ariaLabel="Folders" [(selected)]="selected" [(expanded)]="expanded" />
    <p>Selected: {{ selected().join(', ') }}</p>
  `,
})
export class TreeBasicDemo {
  readonly nodes = FOLDERS;
  readonly selected = signal<readonly string[]>(['letters']);
  readonly expanded = signal<readonly string[]>(['work']);
}

/**
 * Filter
 * `filter` takes the text of a field of your own. The parents of what it finds stay, and open.
 */
@Component({
  selector: 'ox-demo-tree-filter',
  imports: [FormsModule, IconField, InputIcon, InputText, OX_TREE_IMPORTS],
  template: `
    <p-iconfield style="display: block; margin-bottom: 0.5rem">
      <p-inputicon class="pi pi-search" />
      <input pInputText type="search" placeholder="Filter" aria-label="Filter the folders" style="width: 100%" [ngModel]="filter()" (ngModelChange)="filter.set($event)" />
    </p-iconfield>
    <ox-tree [nodes]="nodes" ariaLabel="Folders to filter" [filter]="filter()" />
  `,
})
export class TreeFilterDemo {
  readonly nodes = FOLDERS;
  readonly filter = signal('bud');
}

/**
 * Arranging
 * Drag a row before, into or after another, or move it with Alt and the arrow keys. The tree proposes the move; the page applies it (`applyMove`) and can refuse places (`canDrop`: here nothing goes into Recipes).
 */
@Component({
  selector: 'ox-demo-tree-arrange',
  imports: [OX_TREE_IMPORTS],
  template: `<ox-tree [nodes]="nodes()" ariaLabel="Folders to arrange" [reorderable]="true" [canDrop]="canDrop" [(expanded)]="expanded" (onMove)="nodes.set(applyMove(nodes(), $event))" />`,
})
export class TreeArrangeDemo {
  readonly nodes = signal(FOLDERS);
  readonly expanded = signal<readonly string[]>(['work', 'home']);
  readonly applyMove = applyMove;
  readonly canDrop = (check: TreeMoveCheck) => check.parent?.id !== 'recipes';
}

/**
 * Pick a few
 * With `selectionMode="multi"` a click adds or removes; `maxSelection` sets how many. A node with `selectable: false` is a heading: it opens, and is never selected.
 */
@Component({
  selector: 'ox-demo-tree-limit',
  imports: [OX_TREE_IMPORTS],
  template: `
    <ox-tree [nodes]="nodes" ariaLabel="Cameras" selectionMode="multi" [maxSelection]="2" [(selected)]="selected" [(expanded)]="expanded" />
    <p>{{ selected().length }} of 2 selected</p>
  `,
})
export class TreeLimitDemo {
  readonly nodes: readonly OxTreeNode[] = [
    {
      id: 'dock',
      label: 'Dock',
      selectable: false,
      children: [
        { id: 'd1', label: 'Dock 1' },
        { id: 'd2', label: 'Dock 2' },
        { id: 'd3', label: 'Dock 3' },
      ],
    },
  ];
  readonly selected = signal<readonly string[]>(['d1']);
  readonly expanded = signal<readonly string[]>(['dock']);
}

/**
 * Loading, a menu and your own rows
 * A node with `hasChildren` asks for its children when it first opens (`onLoadChildren`). Right-click a row, or press Shift+F10, for its menu. `oxTreeNode` draws the label, `oxTreeActions` adds buttons at the end.
 */
@Component({
  selector: 'ox-demo-tree-slots',
  imports: [Button, ContextMenu, OX_TREE_IMPORTS],
  template: `
    <ox-tree [nodes]="nodes()" ariaLabel="Database" [loadingIds]="loading()" [(expanded)]="expanded" [contextMenu]="menu" (onNodeContextMenu)="pointed.set($event.node.label)" (onLoadChildren)="load($event)">
      <ng-template oxTreeNode let-node let-level="level"><span [style.font-weight]="level === 1 ? 600 : 400">{{ node.label }}</span></ng-template>
      <ng-template oxTreeActions let-node><p-button icon="pi pi-copy" size="small" [text]="true" [ariaLabel]="'Copy ' + node.label" (onClick)="last.set('Copied ' + node.label)" /></ng-template>
    </ox-tree>
    <p-contextmenu #menu [model]="items()" appendTo="body" />
    <p>{{ last() }}</p>
  `,
})
export class TreeSlotsDemo {
  readonly nodes = signal<readonly OxTreeNode[]>([{ id: 'orders', label: 'orders', icon: 'pi pi-table', hasChildren: true }]);
  readonly expanded = signal<readonly string[]>([]);
  readonly loading = signal<readonly string[]>([]);
  readonly pointed = signal('');
  readonly last = signal('');
  readonly items = computed(() => [{ label: 'Open ' + this.pointed(), icon: 'pi pi-external-link', command: () => this.last.set('Opened ' + this.pointed()) }]);

  load(node: OxTreeNode): void {
    this.loading.set([node.id]);
    setTimeout(() => {
      const columns = ['id', 'customer', 'total'].map((name) => ({ id: node.id + '.' + name, label: name }));
      this.nodes.update((nodes) => nodes.map((each) => (each.id === node.id ? { ...each, children: columns } : each)));
      this.loading.set([]);
    }, 800);
  }
}
