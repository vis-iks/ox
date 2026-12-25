import { Component, ElementRef, inject, linkedSignal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { DIALOG } from './dialog';
import { Frame } from './frame';
import { LOOK } from './look';
import { Safe } from './safe';

/** The name of a folder: a new one without an `id`, or another name for one that is there. */
@Component({
  selector: 'ox-passwords-folder',
  imports: [Button, DIALOG, FormsModule, InputText],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="frame.naming()?.id ? 'Rename the folder' : 'New folder'" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(24rem, calc(100vw - 2rem))' }" [focusOnShow]="false" [visible]="!!frame.naming()" (onShow)="field()?.nativeElement?.focus()" (visibleChange)="frame.naming.set(null)">
      @if (frame.naming()) {
        <form id="passwords-folder" class="field" (ngSubmit)="save()">
          <label for="passwords-folder-name">Name</label>
          <input #field pInputText id="passwords-folder-name" name="name" autocomplete="off" [ngModel]="name()" (ngModelChange)="name.set($event)" />
          <span class="muted small">Your folders are yours alone. Others who can open the same things do not see them.</span>
        </form>
      }
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="frame.naming.set(null)" /><p-button label="Save" [disabled]="!name().trim()" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: LOOK,
})
export class FolderDialog {
  protected readonly frame = inject(Frame);
  private readonly safe = inject(Safe);
  protected readonly field = viewChild<ElementRef<HTMLInputElement>>('field');
  protected readonly name = linkedSignal(() => this.frame.naming()?.name ?? '');

  protected save(): void {
    const name = this.name().trim();
    if (!name) return;
    const { id } = this.frame.naming()!;
    if (id) this.safe.renameFolder(id, name);
    else this.frame.see(`folder:${this.safe.addFolder(name)}`);
    this.frame.naming.set(null);
  }
}
