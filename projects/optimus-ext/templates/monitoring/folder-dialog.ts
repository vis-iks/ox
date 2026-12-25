import { Component, computed, inject, linkedSignal, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Boards } from './boards';
import { DIALOG } from './dialog';
import { LOOK } from './look';
import type { Folder } from './model';

/** Names a folder, a new one or one that exists. */
@Component({
  selector: 'ox-monitoring-folder',
  imports: [Button, DIALOG, FormsModule, InputText],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="folder()?.id ? 'Rename the folder' : 'New folder'" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(24rem, calc(100vw - 2rem))' }" [visible]="!!folder()" (visibleChange)="$event || folder.set(null)">
      @if (folder()) {
        <form class="field" (ngSubmit)="save()">
          <label for="monitoring-folder-name">Name</label>
          <input pInputText id="monitoring-folder-name" name="name" autocomplete="off" [ngModel]="name()" (ngModelChange)="name.set($event)" />
          @if (taken()) { <p class="small bad" role="status">There is a folder with this name already</p> }
          <button type="submit" hidden></button>
        </form>
      }
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="folder.set(null)" /><p-button [label]="folder()?.id ? 'Rename' : 'Make it'" [disabled]="!name().trim() || taken()" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK],
})
export class FolderDialog {
  private readonly boards = inject(Boards);
  /** The folder to rename; one without an id is new. */
  readonly folder = model<Folder | null>(null);
  protected readonly name = linkedSignal(() => this.folder()?.name ?? '');
  protected readonly taken = computed(() => this.boards.folders().some(({ id, name }) => id !== this.folder()?.id && name.toLowerCase() === this.name().trim().toLowerCase()));

  protected save(): void {
    const name = this.name().trim();
    if (!name || this.taken()) return;
    if (this.folder()?.id) this.boards.rename(this.folder()!.id, name);
    else this.boards.addFolder(name);
    this.folder.set(null);
  }
}
