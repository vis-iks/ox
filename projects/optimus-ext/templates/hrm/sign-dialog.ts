import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { Dialog } from '@openng/optimus-ui/dialog';
import { OxSignaturePad } from 'optimus-ext/signature-pad';
import { Files } from './files';
import { LOOK } from './look';
import { Office } from './office';
import { Staff } from './staff';

/** A paper to read and to sign with a finger or the mouse. */
@Component({
  selector: 'ox-hrm-sign',
  imports: [Button, Checkbox, Dialog, FormsModule, OxSignaturePad],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="paper()?.name ?? ''" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(40rem, calc(100vw - 2rem))' }" [visible]="!!paper()" (visibleChange)="office.signing.set(null)" (onShow)="read.set(false); picture.set(null)">
      <div class="stack">
        <article tabindex="0" [attr.aria-label]="paper()?.name"><h3>{{ paper()?.name }}</h3><p>Zonnekade and {{ staff.person(paper()?.person).name }} agree on what is written in this paper. Here a real app shows the file itself, page by page.</p><p>Nothing changes in the contract besides what this paper says. Both keep a copy.</p></article>
        <div class="line"><p-checkbox inputId="hrm-read" [binary]="true" [ngModel]="read()" (ngModelChange)="read.set($event)" /><label for="hrm-read">I read it and I agree</label></div>
        <ox-signature-pad label="Signature" (onChange)="picture.set($event.value)" />
      </div>
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Not now" (onClick)="office.signing.set(null)" /><p-button label="Sign" [disabled]="!read() || !picture()" (onClick)="sign()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `article { max-height: 12rem; padding: 1.25rem 1.5rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); overflow: auto; } article p { margin-top: 0.75rem; } ox-signature-pad { display: block; }`],
})
export class SignDialog {
  private readonly files = inject(Files);
  protected readonly office = inject(Office);
  protected readonly staff = inject(Staff);
  protected readonly paper = computed(() => this.files.papers().find(({ id }) => id === this.office.signing()));
  protected readonly read = signal(false);
  /** The signature as an image; `null` while nothing is drawn. */
  protected readonly picture = signal<string | null>(null);

  protected sign(): void {
    const id = this.office.signing()!;
    const picture = this.picture()!;
    this.office.signing.set(null);
    this.files.sign(id, picture);
  }
}
