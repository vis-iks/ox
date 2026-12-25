import { Component, ElementRef, computed, inject, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { Dialog } from '@openng/optimus-ui/dialog';
import { OxCommandPalette, type PaletteGroup } from 'optimus-ext/command-palette';
import { OxLightbox, type LightboxItem } from 'optimus-ext/lightbox';
import { Desk } from './desk';
import { Filing, folderIn, isFolder } from './filing';
import { FocusBack } from './focus-back';
import { Options } from './options';
import { folderOf, isWithin, nameOf, titleOf } from './paths';
import { Vault } from './vault';
import { byText, count } from './words';

/** To which folder something goes, whether it may be deleted, and a picture as large as the window. */
@Component({
  selector: 'ox-notes-dialogs',
  imports: [Button, Checkbox, Dialog, FocusBack, FormsModule, OxCommandPalette, OxLightbox],
  template: `
    <ox-command-palette [placeholder]="'Where does ' + moved() + ' go'" [visible]="!!desk.moving()" (visibleChange)="$event || desk.moving.set(null)" [groups]="folders()" (onPick)="move($event.item.id)" />
    <p-dialog [oxNotesFocusBack]="!!desk.deleting()" [visible]="!!desk.deleting()" (visibleChange)="desk.deleting.set(null)" [header]="'Delete ' + what() + '?'" [modal]="true" [draggable]="false" [dismissableMask]="true" [focusOnShow]="false" (onShow)="toYes()" closeAriaLabel="Close" [style]="{ width: '26rem', maxWidth: 'calc(100vw - 2rem)' }">
      @if (desk.deleting()) {
        <p>{{ links() }} You can still undo it right after.</p>
        <label class="again"><p-checkbox [binary]="true" [ngModel]="!options.askDelete()" (ngModelChange)="options.askDelete.set(!$event)" inputId="ox-notes-ask" />Do not ask again</label>
      }
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="desk.deleting.set(null)" /><span #yes><p-button severity="danger" label="Delete" (onClick)="remove()" /></span></ng-template>
    </p-dialog>
    <ox-lightbox [items]="pictures()" [index]="at()" (indexChange)="desk.picture.set(pictures()[$event].id)" [open]="!!desk.picture()" (openChange)="$event || desk.picture.set(null)" [infoOpen]="false" />
  `,
  styles: `
    p-dialog { display: contents; }
    p { margin: 0 0 1rem; }
    .again { display: flex; align-items: center; gap: 0.5rem; }
  `,
})
export class Dialogs {
  protected readonly desk = inject(Desk);
  protected readonly options = inject(Options);
  private readonly vault = inject(Vault);
  private readonly filing = inject(Filing);
  private readonly yes = viewChild<ElementRef<HTMLElement>>('yes');

  private named(ids: readonly string[] | null): string {
    if (!ids?.length) return '';
    if (ids.length > 1) return count(ids.length, 'thing');
    const file = this.vault.file(ids[0]);
    return `“${file ? titleOf(file) : nameOf(folderIn(ids[0]))}”`;
  }
  protected readonly moved = computed(() => this.named(this.desk.moving()));
  protected readonly what = computed(() => this.named(this.desk.deleting()));
  protected readonly links = computed(() => {
    const files = (this.desk.deleting() ?? []).flatMap((id) => (isFolder(id) ? this.vault.within(folderIn(id)) : (this.vault.file(id) ?? [])));
    return files.length > 1 ? `${count(files.length, 'file')} will be gone.` : 'Links to it stay, and lead to nothing.';
  });
  protected readonly folders = computed<readonly PaletteGroup[]>(() => {
    const ids = this.desk.moving();
    if (!ids) return [];
    const own = ids.filter(isFolder).map(folderIn);
    const from = ids.length === 1 ? (own[0] !== undefined ? folderOf(own[0]) : this.vault.file(ids[0])?.folder) : undefined;
    const all = ['', ...this.vault.folders()].filter((folder) => folder !== from && !own.some((moved) => isWithin(folder, moved))).sort(byText);
    return [{ id: 'folders', label: 'Folders', items: all.map((folder) => ({ id: `to:${folder}`, label: folder ? nameOf(folder) : 'The top', detail: folderOf(folder), icon: folder ? 'pi pi-folder' : 'pi pi-home' })) }];
  });
  protected readonly pictures = computed<(LightboxItem & { readonly id: string })[]>(() =>
    this.vault.files().filter(({ kind }) => kind === 'picture').map((file) => {
      const [, width, height] = /width%3D%22(\d+)%22%20height%3D%22(\d+)/.exec(file.text) ?? [];
      return { id: file.id, src: file.text, thumb: file.text, alt: file.name, title: titleOf(file), width: Number(width) || 1200, height: Number(height) || 800 } as LightboxItem & { id: string };
    }),
  );
  protected readonly at = computed(() => Math.max(0, this.pictures().findIndex(({ id }) => id === this.desk.picture())));

  /** Enter says yes: the focus begins on that button and not on the box above it. */
  protected toYes(): void {
    this.yes()?.nativeElement.querySelector('button')?.focus();
  }
  protected move(id: string): void {
    const ids = this.desk.moving() ?? [];
    this.desk.moving.set(null);
    this.filing.move(ids, id.slice(3));
  }
  protected remove(): void {
    const ids = this.desk.deleting() ?? [];
    this.desk.deleting.set(null);
    this.filing.remove(ids);
  }
}
