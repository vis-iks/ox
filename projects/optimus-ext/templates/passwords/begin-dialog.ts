import { Component, ElementRef, inject, linkedSignal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { DIALOG } from './dialog';
import { LOOK } from './look';
import type { Circle } from './model';
import { Sharing } from './sharing';

/** A family or company of your own, to share vaults with. */
@Component({
  selector: 'ox-passwords-begin',
  imports: [Button, DIALOG, FormsModule, InputText, SelectButton],
  template: `
    <p-dialog closeAriaLabel="Close" header="Begin to share" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(26rem, calc(100vw - 2rem))' }" [focusOnShow]="false" [visible]="!!sharing.formOf('begin')" (onShow)="field()?.nativeElement?.focus()" (visibleChange)="sharing.form.set(null)">
      @if (sharing.formOf('begin')) {
        <form class="stack" (ngSubmit)="save()">
          <p-selectbutton optionLabel="name" optionValue="id" aria-label="With whom" [allowEmpty]="false" [options]="kinds" [ngModel]="kind()" [ngModelOptions]="{ standalone: true }" (ngModelChange)="kind.set($event)" />
          <div class="field"><label for="passwords-begin">Name</label><input #field pInputText fluid id="passwords-begin" name="name" autocomplete="off" [ngModel]="name()" (ngModelChange)="name.set($event)" /></div>
          <p class="muted small">{{ kind() === 'family' ? 'For people you live with. Each of you keeps a vault of your own beside it.' : 'With groups, so somebody new gets what their colleagues have.' }}</p>
        </form>
      }
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="sharing.form.set(null)" /><p-button label="Begin" [disabled]="!name().trim()" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: LOOK,
})
export class BeginDialog {
  protected readonly sharing = inject(Sharing);
  protected readonly field = viewChild<ElementRef<HTMLInputElement>>('field');
  protected readonly kinds: readonly { readonly id: Circle['kind']; readonly name: string }[] & unknown[] = [{ id: 'family', name: 'A family' }, { id: 'company', name: 'A company' }];
  protected readonly kind = linkedSignal<unknown, Circle['kind']>({ source: this.sharing.form, computation: () => 'family' });
  protected readonly name = linkedSignal<unknown, string>({ source: this.sharing.form, computation: () => '' });

  protected save(): void {
    if (!this.name().trim()) return;
    this.sharing.form.set(null);
    this.sharing.begin(this.name().trim(), this.kind());
  }
}
