import { Component, computed, inject, output, signal, viewChild } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Menu } from '@openng/optimus-ui/menu';
import { Filters } from './filters';
import { Frame } from './frame';
import { LOOK } from './look';
import type { Folder, View } from './model';
import { KINDS, KIND_IDS } from './names';
import { Act, PlaceLink } from './parts';
import { Safe } from './safe';
import { Sharing } from './sharing';

interface Row {
  readonly view: View;
  readonly name: string;
  readonly icon: string;
  readonly folder?: Folder;
}

/** The parts of the vault: kinds, vaults and folders. Drop something on a vault or folder to move it there. */
@Component({
  selector: 'ox-passwords-side',
  imports: [Act, Menu, PlaceLink],
  template: `
    <nav aria-label="Parts of the vault">
      @for (group of groups(); track group.id) {
        <section [attr.aria-label]="group.name || null">
          @if (group.name) { <header><h3>{{ group.name }}</h3>@if (group.id === 'folders') { <ox-passwords-act icon="pi pi-plus" label="New folder" (press)="frame.naming.set({ id: '', name: '' })" /> }</header> }
          <ul>
            @for (row of group.rows; track row.view) {
              <li [class.on]="row.view === filters.view()" [class.over]="over() === row.view" (dragover)="drag($event, row.view)" (dragleave)="over.set(null)" (drop)="drop($event, row.view)">
                <a [oxPlace]="{ page: 'vault', view: row.view }" [attr.aria-current]="row.view === filters.view() ? 'page' : null" (click)="chosen.emit()"><i [class]="row.icon" aria-hidden="true"></i><span class="cut grow">{{ row.name }}</span></a>
                @if (row.folder; as folder) { <ox-passwords-act class="more" icon="pi pi-ellipsis-h" [label]="'More for ' + folder.name" (press)="about.set(folder); more.toggle($event)" /> }
                <span class="number count" aria-hidden="true">{{ filters.of(row.view).length }}</span>
              </li>
            }
          </ul>
        </section>
      }
    </nav>
    <p-menu #more appendTo="body" [popup]="true" [model]="items()" />
  `,
  styles: [LOOK, `
    nav { display: grid; gap: 1rem; padding: 0.75rem; }
    header { display: flex; align-items: center; justify-content: space-between; min-height: 2rem; padding-inline-start: 0.625rem; }
    h3 { color: var(--p-text-muted-color); font-size: 0.875rem; }
    li { display: flex; align-items: center; min-height: 2.125rem; border-radius: var(--p-content-border-radius); }
    li:hover { background: var(--p-content-hover-background); }
    li.on { background: var(--p-highlight-background); color: var(--p-highlight-color); }
    li.over { outline: 2px dashed var(--p-primary-color); outline-offset: -2px; }
    a { display: flex; flex: 1; align-items: center; gap: 0.625rem; min-width: 0; padding: 0.375rem 0.625rem; border-radius: inherit; color: inherit; font-size: 0.9375rem; text-decoration: none; }
    a:focus-visible { outline: var(--p-focus-ring-width) var(--p-focus-ring-style) var(--p-focus-ring-color); outline-offset: -1px; box-shadow: var(--p-focus-ring-shadow); }
    i { width: 1rem; color: var(--p-text-muted-color); text-align: center; }
    .on i, .on .count { color: inherit; }
    .count { min-width: 2rem; padding-inline-end: 0.625rem; color: var(--p-text-muted-color); font-size: 0.875rem; text-align: end; }
    .more { position: absolute; opacity: 0; }
    li:is(:hover, :focus-within) .more { position: static; opacity: 1; }
    li:is(:hover, :focus-within) .more + .count { display: none; }
    @media (hover: none) { .more { position: static; opacity: 1; } .more + .count { display: none; } }
  `],
})
export class VaultSide {
  protected readonly filters = inject(Filters);
  protected readonly frame = inject(Frame);
  private readonly safe = inject(Safe);
  private readonly sharing = inject(Sharing);
  /** Something was chosen: whoever holds this in a pop-up can close it. */
  readonly chosen = output<void>();
  protected readonly over = signal<View | null>(null);
  protected readonly about = signal<Folder | null>(null);
  protected readonly more = viewChild.required(Menu);

  protected readonly groups = computed<readonly { readonly id: string; readonly name: string; readonly rows: readonly Row[] }[]>(() => [
    { id: 'all', name: '', rows: [{ view: 'all', name: 'Everything', icon: 'pi pi-list' }, { view: 'favourites', name: 'Favourites', icon: 'pi pi-star' }] },
    { id: 'kinds', name: 'Kinds', rows: KIND_IDS.map((kind) => ({ view: kind, name: KINDS[kind].more, icon: KINDS[kind].icon })) },
    { id: 'vaults', name: 'Vaults', rows: this.sharing.vaults().filter(({ id }) => this.sharing.myRight(id)).map(({ id, name, icon }) => ({ view: `vault:${id}` as const, name, icon })) },
    { id: 'folders', name: 'Folders', rows: this.safe.folders().map((folder) => ({ view: `folder:${folder.id}` as const, name: folder.name, icon: 'pi pi-folder', folder })) },
    { id: 'bin', name: '', rows: [{ view: 'bin', name: 'Bin', icon: 'pi pi-trash' }] },
  ]);
  protected readonly items = computed<MenuItem[]>(() => [
    { label: 'Rename', icon: 'pi pi-pencil', command: () => this.frame.naming.set(this.about()) },
    { label: 'Delete the folder', icon: 'pi pi-trash', command: () => this.removeFolder() },
  ]);

  private removeFolder(): void {
    const { id } = this.about()!;
    if (this.filters.view() === `folder:${id}`) this.frame.see('all');
    this.safe.removeFolder(id);
  }
  /** Kinds and the favourites are no place to put something, the bin is. */
  private readonly takes = (view: View): boolean => /^(vault|folder):|^bin$/.test(view);
  protected drag(event: DragEvent, view: View): void {
    if (!this.filters.dragging().length || !this.takes(view)) return;
    event.preventDefault();
    this.over.set(view);
  }
  protected drop(event: DragEvent, view: View): void {
    event.preventDefault();
    const [way, id] = view.split(':');
    const ids = this.filters.dragging();
    this.over.set(null);
    if (!ids.length || !this.takes(view)) return;
    if (view === 'bin') this.safe.remove(ids);
    else this.safe.move(ids, way === 'vault' ? { vault: id } : { folder: id });
    this.filters.picked.set([]);
  }
}
