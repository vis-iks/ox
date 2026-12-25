import { Injectable, inject } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Bookmarks } from './bookmarks';
import { Desk } from './desk';
import { FOLDER, Filing, folderIn, isFolder } from './filing';
import type { Tab, VaultFile } from './model';
import { Vault } from './vault';

/** What you can do with a file, a folder or a tab; the same in every menu. */
@Injectable()
export class Menus {
  private readonly desk = inject(Desk);
  private readonly filing = inject(Filing);
  private readonly bookmarks = inject(Bookmarks);
  private readonly vault = inject(Vault);

  file(file: VaultFile, at: 'tree' | 'note' = 'tree'): MenuItem[] {
    const { id } = file;
    const marked = this.bookmarks.of(id);
    return [
      { label: 'Open in a new tab', icon: 'pi pi-plus', command: () => this.desk.openFile(id, 'tab') },
      { label: 'Open beside', icon: 'pi pi-window-maximize', command: () => this.desk.openFile(id, 'beside') },
      { separator: true },
      { label: 'Rename', icon: 'pi pi-pencil', command: () => this.desk.naming.set({ id, at }) },
      { label: 'Move to…', icon: 'pi pi-folder', command: () => this.desk.moving.set([id]) },
      { label: 'Make a copy', icon: 'pi pi-copy', command: () => this.filing.copy(id) },
      { label: marked ? 'Remove the bookmark' : 'Bookmark', icon: marked ? 'pi pi-bookmark-fill' : 'pi pi-bookmark', command: () => this.bookmarks.toggle({ kind: 'file', file: id }) },
      { separator: true },
      { label: 'Copy the link', icon: 'pi pi-link', command: () => this.filing.copyLink(id) },
      { label: 'Download', icon: 'pi pi-download', command: () => this.filing.download(id) },
      { separator: true },
      { label: 'Delete', icon: 'pi pi-trash', command: () => this.filing.askRemove([id]) },
    ];
  }
  folder(path: string): MenuItem[] {
    const id = FOLDER + path;
    return [
      { label: 'New note', icon: 'pi pi-file-plus', command: () => this.filing.add('note', path) },
      { label: 'New canvas', icon: 'pi pi-objects-column', command: () => this.filing.add('canvas', path) },
      { label: 'New folder', icon: 'pi pi-folder-plus', command: () => this.desk.naming.set({ id: FOLDER + this.filing.addFolder(path), at: 'tree' }) },
      ...(path
        ? [
            { separator: true },
            { label: 'Rename', icon: 'pi pi-pencil', command: () => this.desk.naming.set({ id, at: 'tree' }) },
            { label: 'Move to…', icon: 'pi pi-folder', command: () => this.desk.moving.set([id]) },
            { separator: true },
            { label: 'Delete', icon: 'pi pi-trash', command: () => this.filing.askRemove([id]) },
          ]
        : []),
    ];
  }
  /** For one row of the tree, or for all that are selected. */
  rows(ids: readonly string[]): MenuItem[] {
    if (ids.length > 1) {
      return [
        { label: `Move ${ids.length} to…`, icon: 'pi pi-folder', command: () => this.desk.moving.set(ids) },
        { label: `Delete ${ids.length}`, icon: 'pi pi-trash', command: () => this.filing.askRemove(ids) },
      ];
    }
    if (isFolder(ids[0])) return this.folder(folderIn(ids[0]));
    const file = this.vault.file(ids[0]);
    return file ? this.file(file) : [];
  }
  tab(tab: Tab, many: number): MenuItem[] {
    return [
      { label: 'Close', icon: 'pi pi-times', disabled: tab.pinned, command: () => this.desk.close(tab.id) },
      { label: 'Close the others', icon: 'pi pi-times-circle', disabled: many < 2, command: () => this.desk.closeOthers(tab.id) },
      { separator: true },
      { label: tab.pinned ? 'Let go' : 'Pin', icon: 'pi pi-thumbtack', command: () => this.desk.pin(tab.id, !tab.pinned) },
      { label: 'Split to the right', icon: 'pi pi-arrow-right', command: () => this.desk.split('right', tab) },
      { label: 'Split down', icon: 'pi pi-arrow-down', command: () => this.desk.split('bottom', tab) },
    ];
  }
}
