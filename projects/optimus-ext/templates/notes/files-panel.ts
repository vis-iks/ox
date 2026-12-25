import { Component, ElementRef, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Button } from '@openng/optimus-ui/button';
import { ContextMenu } from '@openng/optimus-ui/contextmenu';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Menu } from '@openng/optimus-ui/menu';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OX_TREE_IMPORTS, type OxTreeNode, type TreeActivateEvent, type TreeMove, type TreeMoveCheck } from 'optimus-ext/tree';
import { Desk } from './desk';
import { FOLDER, Filing, folderIn, isFolder } from './filing';
import { LOOK } from './look';
import { Menus } from './menus';
import type { VaultFile } from './model';
import { endingOf, folderOf, foldersTo, iconOf, nameOf, titleOf } from './paths';
import { Vault } from './vault';
import { byText } from './words';
import { whereOf } from './walk';

type Order = 'name' | 'name-down' | 'new' | 'old';
const ORDERS: readonly { readonly id: Order; readonly label: string }[] = [
  { id: 'name', label: 'Name, A to Z' },
  { id: 'name-down', label: 'Name, Z to A' },
  { id: 'new', label: 'Last changed first' },
  { id: 'old', label: 'Longest unchanged first' },
];

/** All folders and files. Drag them to another folder, or change a name in its row. */
@Component({
  selector: 'ox-notes-files',
  imports: [Button, ContextMenu, InputText, Menu, OX_TREE_IMPORTS, OxEmptyState, Tooltip],
  template: `
    <div class="panel-head">
      <h2 class="cut">Files</h2>
      <p-button size="small" severity="secondary" [text]="true" icon="pi pi-file-plus" ariaLabel="New note" pTooltip="New note" tooltipPosition="bottom" (onClick)="filing.add('note', place())" />
      <p-button size="small" severity="secondary" [text]="true" icon="pi pi-folder-plus" ariaLabel="New folder" pTooltip="New folder" tooltipPosition="bottom" (onClick)="addFolder()" />
      <p-button size="small" severity="secondary" [text]="true" icon="pi pi-ellipsis-v" ariaLabel="More for the files" (onClick)="more.toggle($event)" />
      <p-menu #more [model]="orders()" [popup]="true" appendTo="body" />
    </div>
    <div class="scroll" (keydown)="keys($event)">
      @if (nodes().length) {
        <ox-tree ariaLabel="Files" [nodes]="nodes()" selectionMode="extended" [selected]="selected()" (selectedChange)="selected.set($event)" [expanded]="expanded()" (expandedChange)="expanded.set($event)" [reorderable]="!desk.phone()" [canDrag]="canDrag" [canDrop]="canDrop" (onMove)="move($event)" (onActivate)="open($event)" [contextMenu]="menu" (onNodeContextMenu)="items.set(menus.rows(picked($event.node.id)))">
          <ng-template oxTreeNode let-node>
            @if (naming() === node.id) {
              <input pInputText pSize="small" class="naming" [value]="node.label" [attr.aria-label]="'New name of ' + node.label" [attr.aria-invalid]="!!wrong()" (input)="wrong.set('')" (click)="$event.stopPropagation()" (keydown)="named($event, node)" (blur)="save($event, node)" />
              @if (wrong()) { <span class="wrong" role="alert">{{ wrong() }}</span> }
            } @else { <span class="cut">{{ node.label }}</span>@if (ending(node.id); as ending) { <span class="ending">{{ ending }}</span> } }
          </ng-template>
        </ox-tree>
      } @else { <ox-empty-state title="No notes yet" actionLabel="New note" actionIcon="pi pi-file-plus" (onAction)="filing.add()" /> }
    </div>
    <p-contextmenu #menu [model]="items()" appendTo="body" />
  `,
  styles: [LOOK, `
    :host { display: flex; flex-direction: column; min-height: 0; height: 100%; }
    .scroll { flex: 1; min-height: 0; padding: 0 0.5rem 2rem; overflow: auto; }
    .naming { box-sizing: border-box; width: 100%; padding-block: 0.125rem; }
    .wrong { color: var(--p-red-500); font-size: 0.8125rem; white-space: normal; }
    .ending { flex: none; margin-inline-start: 0.5rem; opacity: 0.65; font-size: 0.75rem; text-transform: uppercase; }
  `],
})
export class FilesPanel {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly vault = inject(Vault);
  protected readonly desk = inject(Desk);
  protected readonly filing = inject(Filing);
  protected readonly menus = inject(Menus);
  protected readonly items = signal<MenuItem[]>([]);
  protected readonly wrong = signal('');
  private readonly order = signal<Order>('name');
  protected readonly selected = signal<readonly string[]>([]);
  protected readonly expanded = signal<readonly string[]>([FOLDER + 'Boats']);
  protected readonly naming = computed(() => (this.desk.naming()?.at === 'tree' ? this.desk.naming()!.id : null));
  protected readonly menu = viewChild.required<ContextMenu>('menu');

  /** Folders first, each with what is in it. */
  protected readonly nodes = computed<readonly OxTreeNode<void>[]>(() => {
    const [files, folders, order] = [this.vault.files(), this.vault.folders(), this.order()];
    const sorted = [...files].sort((a, b) => (order === 'name' || order === 'name-down' ? byText(titleOf(a), titleOf(b)) * (order === 'name' ? 1 : -1) : a.changed.localeCompare(b.changed) * (order === 'old' ? 1 : -1)));
    const inFolder = (parent: string): readonly OxTreeNode<void>[] => [
      ...folders.filter((folder) => folder !== parent && folderOf(folder) === parent).sort((a, b) => byText(a, b) * (order === 'name-down' ? -1 : 1)).map((folder) => ({ id: FOLDER + folder, label: nameOf(folder), icon: 'pi pi-folder', selectable: true, children: inFolder(folder), hasChildren: false })),
      ...sorted.filter((file) => file.folder === parent).map((file: VaultFile) => ({ id: file.id, label: titleOf(file), icon: iconOf(file) })),
    ];
    return inFolder('');
  });
  protected readonly orders = computed<MenuItem[]>(() => [
    { label: 'Order', items: ORDERS.map(({ id, label }) => ({ label, icon: this.order() === id ? 'pi pi-check' : 'pi', command: () => this.order.set(id) })) },
    { label: 'Files', items: [
      { label: 'New canvas', icon: 'pi pi-objects-column', command: () => this.filing.add('canvas', this.place()) },
      { label: 'Close all folders', icon: 'pi pi-angle-double-up', command: () => this.expanded.set([]) },
    ] },
  ]);
  protected readonly canDrag = (node: OxTreeNode<unknown>): boolean => this.naming() !== node.id;
  /** Only into a folder or to the top: the order is that of the name or the date. */
  protected readonly canDrop = ({ node, parent }: TreeMoveCheck<unknown>): boolean => {
    if (parent && !isFolder(parent.id)) return false;
    const now = isFolder(node.id) ? folderOf(folderIn(node.id)) : this.vault.file(node.id)?.folder;
    return now !== (parent ? folderIn(parent.id) : '');
  };

  constructor() {
    // The file that shows is selected, and its folders open.
    effect(() => {
      const id = this.desk.shown()?.id;
      const folder = this.desk.shown()?.folder;
      if (!id) return;
      untracked(() => {
        this.selected.set([id]);
        this.unfold(folder ?? '');
      });
      setTimeout(() => document.querySelector('ox-notes-files [role=treeitem][aria-selected=true]')?.scrollIntoView?.({ block: 'nearest' }));
    });
    effect(() => {
      const id = this.naming();
      if (!id) return;
      untracked(() => {
        this.wrong.set('');
        this.unfold(isFolder(id) ? folderOf(folderIn(id)) : (this.vault.file(id)?.folder ?? ''));
      });
      setTimeout(() => document.querySelector<HTMLInputElement>('ox-notes-files .naming')?.select(), 30);
    });
  }

  protected ending(id: string): string {
    const file = this.vault.file(id);
    return file ? endingOf(file) : '';
  }
  /** The folder in which new things go: the selected one, or that of the open file. */
  protected readonly place = computed<string>(() => {
    const [id] = this.selected();
    return id && isFolder(id) ? folderIn(id) : (this.vault.file(id)?.folder ?? this.filing.home());
  });
  private unfold(folder: string): void {
    const open = foldersTo(folder).map((own) => FOLDER + own);
    if (open.some((id) => !this.expanded().includes(id))) this.expanded.update((all) => [...new Set([...all, ...open])]);
  }
  protected addFolder(): void {
    this.desk.naming.set({ id: FOLDER + this.filing.addFolder(this.place()), at: 'tree' });
  }
  /** A click on a folder opens or closes it, and on a file shows it. With Shift or Ctrl it only selects. */
  protected open({ node, originalEvent }: TreeActivateEvent<unknown>): void {
    const event = originalEvent as MouseEvent;
    if (isFolder(node.id)) return;
    if (event.shiftKey || (event.ctrlKey || event.metaKey) && this.selected().length > 1) return;
    this.desk.openFile(node.id, whereOf(event));
  }
  protected picked(id: string): readonly string[] {
    return this.selected().includes(id) ? this.selected() : [id];
  }
  protected move({ id, parentId }: TreeMove): void {
    this.filing.move(this.picked(id), parentId ? folderIn(parentId) : '');
    if (parentId) this.unfold(folderIn(parentId));
  }

  /** Delete and F2 are about the rows that are selected here, not about the note that shows. */
  protected keys(event: KeyboardEvent): void {
    const row = (event.target as Element).closest<HTMLElement>('[role=treeitem]')?.dataset['treeId'];
    if (!row || this.naming()) return;
    // The keys are for the row they are pressed on, and for the others when that is one of the chosen rows.
    const ids = this.selected().includes(row) ? this.selected() : [row];
    if (event.key === 'Delete' || (event.key === 'Backspace' && event.metaKey)) {
      const next = this.after(row, ids);
      this.filing.askRemove(ids);
      // The row that had the focus is gone; the one after it takes over.
      setTimeout(() => this.desk.deleting() || this.rows().find((own) => own.dataset['treeId'] === next)?.focus());
    }
    else if (event.key === 'F2') this.desk.naming.set({ id: ids[0], at: 'tree' });
    else return;
    event.preventDefault();
    event.stopPropagation();
  }
  private rows(): readonly HTMLElement[] {
    return [...this.element.querySelectorAll<HTMLElement>('[role=treeitem]')];
  }
  /** The first row under this one that stays when these go, or else the last one above it. */
  private after(row: string, ids: readonly string[]): string | undefined {
    const gone = new Set(ids.flatMap((id) => (isFolder(id) ? [id, ...this.vault.within(folderIn(id)).map((file) => file.id), ...this.vault.folders().filter((own) => own.startsWith(`${folderIn(id)}/`)).map((own) => FOLDER + own)] : [id])));
    const rows = this.rows().map((own) => own.dataset['treeId']!);
    const at = rows.indexOf(row);
    return rows.slice(at).find((id) => !gone.has(id)) ?? rows.slice(0, at).filter((id) => !gone.has(id)).at(-1);
  }
  protected named(event: Event, node: OxTreeNode<unknown>): void {
    const { key } = event as KeyboardEvent;
    event.stopPropagation();
    if (key === 'Enter') this.save(event, node, true);
    else if (key === 'Escape') this.desk.naming.set(null);
  }
  /** Leaving the field keeps a good name, and lets go of a bad one; Enter says what is wrong with it. */
  protected save(event: Event, node: OxTreeNode<unknown>, stay = false): void {
    if (this.naming() !== node.id) return;
    const { value } = event.target as HTMLInputElement;
    const wrong = isFolder(node.id) ? this.filing.renameFolder(folderIn(node.id), value) : this.filing.rename(node.id, value);
    if (wrong && stay) return this.wrong.set(wrong);
    this.desk.naming.set(null);
  }
}
