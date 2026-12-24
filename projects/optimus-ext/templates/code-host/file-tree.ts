import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { OxTree, type OxTreeNode } from 'optimus-ext/tree';

export interface TreeFile {
  readonly path: string;
  readonly count?: number;
  readonly icon?: string;
}
/** The folders above a path: `src`, `src/search`. */
export const foldersOf = (path: string): readonly string[] => path.split('/').slice(0, -1).map((_, i, all) => all.slice(0, i + 1).join('/'));

/** Paths as a tree, folders first. */
export function treeOf(files: readonly TreeFile[]): readonly OxTreeNode[] {
  const level = (inside: string): readonly OxTreeNode[] => {
    const own = files.filter(({ path }) => path.startsWith(inside)).map((file) => ({ ...file, rest: file.path.slice(inside.length) }));
    const folders = [...new Set(own.filter(({ rest }) => rest.includes('/')).map(({ rest }) => rest.split('/')[0]))].sort();
    return [
      ...folders.map((name) => ({ id: inside + name, label: name, icon: 'pi pi-folder', children: level(`${inside}${name}/`) })),
      ...own.filter(({ rest }) => !rest.includes('/')).sort((a, b) => a.rest.localeCompare(b.rest)).map(({ path, rest, icon, count }) => ({ id: path, label: rest, icon: icon ?? 'pi pi-file', count })),
    ] as readonly OxTreeNode[];
  };
  return level('');
}

/** The files at the side, with the folders of the open one unfolded. */
@Component({
  selector: 'ox-code-host-tree',
  imports: [OxTree],
  template: `<ox-tree [ariaLabel]="label()" [nodes]="nodes()" [selected]="picked()" [(expanded)]="open" (onActivate)="activated.emit($event.node.id)" />`,
  styles: `:host { display: block; min-width: 0; }`,
})
export class FileTree {
  readonly label = input('Files');
  readonly files = input.required<readonly TreeFile[]>();
  readonly path = input<string | undefined>();
  /** Starts with every folder unfolded. */
  readonly all = input(false);
  readonly activated = output<string>();
  protected readonly nodes = computed(() => treeOf(this.files()));
  protected readonly picked = computed(() => (this.path() ? [this.path()!] : []));
  protected readonly open = linkedSignal<readonly string[], readonly string[]>({
    source: computed(() => (this.all() ? this.files().flatMap(({ path }) => foldersOf(path)) : [...foldersOf(this.path() ?? ''), this.path() ?? ''])),
    computation: (needed, before) => [...new Set([...(before?.value ?? []), ...needed])].filter(Boolean),
  });
}
