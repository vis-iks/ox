import { Component, computed, inject, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { DIALOG } from './dialog';
import { Filters } from './filters';
import { Frame } from './frame';
import { LOOK } from './look';
import { ME, OWN } from './model';
import { Safe } from './safe';
import { Sharing } from './sharing';
import { count, firstName, listed } from './words';

/** To another folder, which is only yours, or to another vault, where others can open it. It says who. */
@Component({
  selector: 'ox-passwords-move',
  imports: [Button, DIALOG, FormsModule, InputText, Select, SelectButton],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="'Move ' + called()" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(28rem, calc(100vw - 2rem))' }" [visible]="!!frame.moving()" (visibleChange)="frame.moving.set(null)">
      @if (frame.moving()) {
        <form class="stack" (ngSubmit)="save()">
          <p-selectbutton optionLabel="name" optionValue="id" aria-label="Where to" [allowEmpty]="false" [options]="ways" [ngModel]="way()" [ngModelOptions]="{ standalone: true }" (ngModelChange)="way.set($event)" />
          @if (way() === 'folder') {
            <div class="field"><label for="passwords-to-folder">Folder</label><p-select fluid appendTo="body" inputId="passwords-to-folder" name="folder" optionLabel="name" optionValue="id" [options]="$any(folders())" [ngModel]="folder()" (ngModelChange)="folder.set($event)" /></div>
            @if (folder() === fresh) { <div class="field"><label for="passwords-new-folder">Name of the new folder</label><input pInputText fluid id="passwords-new-folder" name="name" autocomplete="off" [ngModel]="name()" (ngModelChange)="name.set($event)" /></div> }
            <p class="muted small">A folder is for you alone. Who can open it does not change.</p>
          } @else {
            <div class="field"><label for="passwords-to-vault">Vault</label><p-select fluid appendTo="body" inputId="passwords-to-vault" name="vault" optionLabel="name" optionValue="id" [options]="$any(sharing.open())" [ngModel]="vault()" (ngModelChange)="vault.set($event)" /></div>
            <p class="small">{{ who() }}</p>
          }
        </form>
      }
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="frame.moving.set(null)" /><p-button label="Move" [disabled]="way() === 'folder' && folder() === fresh && !name().trim()" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: LOOK,
})
export class MoveDialog {
  private readonly filters = inject(Filters);
  protected readonly frame = inject(Frame);
  private readonly safe = inject(Safe);
  protected readonly sharing = inject(Sharing);
  protected readonly fresh = 'new';
  protected readonly ways = [{ id: 'folder', name: 'To a folder' }, { id: 'vault', name: 'To a vault' }];
  protected readonly way = linkedSignal<unknown, string>({ source: this.frame.moving, computation: () => 'folder' });
  private readonly first = computed(() => this.safe.item(this.frame.moving()?.[0]));
  protected readonly called = computed(() => ((this.frame.moving()?.length ?? 0) > 1 ? count(this.frame.moving()!.length, 'item') : (this.first()?.name ?? '')));
  protected readonly folders = computed(() => [{ id: '', name: 'No folder' }, ...this.safe.folders(), { id: this.fresh, name: 'A new folder' }]);
  protected readonly folder = linkedSignal(() => this.first()?.folder ?? '');
  protected readonly vault = linkedSignal(() => this.first()?.vault ?? OWN);
  protected readonly name = linkedSignal<unknown, string>({ source: this.frame.moving, computation: () => '' });
  protected readonly who = computed(() => {
    const names = this.sharing.openers(this.sharing.vault(this.vault())).filter(({ member }) => member.id !== ME).map(({ member }) => firstName(member.name));
    return names.length ? `From then on ${listed(names)} can open it too.` : 'Nobody but you can open it there.';
  });

  protected save(): void {
    const ids = this.frame.moving()!;
    if (this.way() === 'vault') this.safe.move(ids, { vault: this.vault() });
    else if (this.folder() !== this.fresh) this.safe.move(ids, { folder: this.folder() || null });
    else if (this.name().trim()) this.safe.move(ids, { folder: this.safe.addFolder(this.name()) });
    else return;
    this.frame.moving.set(null);
    this.filters.picked.set([]);
  }
}
