import { Component, ElementRef, computed, inject, linkedSignal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputText } from '@openng/optimus-ui/inputtext';
import { DIALOG } from './dialog';
import { LOOK } from './look';
import { Sharing } from './sharing';

/** A group of people who all get the same vaults. */
@Component({
  selector: 'ox-passwords-group',
  imports: [Button, Checkbox, DIALOG, FormsModule, InputText],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="group()?.name ?? 'New group'" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(26rem, calc(100vw - 2rem))' }" [focusOnShow]="false" [visible]="!!circle()" (onShow)="field()?.nativeElement?.focus()" (visibleChange)="sharing.form.set(null)">
      @if (circle(); as circle) {
        <form class="stack" (ngSubmit)="save()">
          <div class="field"><label for="passwords-group-name">Name</label><input #field pInputText fluid id="passwords-group-name" name="name" autocomplete="off" [ngModel]="name()" (ngModelChange)="name.set($event)" /></div>
          <div class="field" role="group" aria-label="Who is in it"><span class="label">Who is in it</span>@for (own of circle.members; track own.id) { <span class="line"><p-checkbox name="people" [inputId]="'passwords-group-' + own.id" [value]="own.id" [ngModel]="picked()" (ngModelChange)="picked.set($event)" /><label [for]="'passwords-group-' + own.id">{{ own.name }}</label></span> }</div>
        </form>
      }
      <ng-template #footer>@if (group()) { <p-button class="out" severity="danger" [text]="true" label="Delete the group" (onClick)="remove()" /> }<p-button severity="secondary" [text]="true" label="Cancel" (onClick)="sharing.form.set(null)" /><p-button label="Save" [disabled]="!name().trim()" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `.out { margin-inline-end: auto; }`],
})
export class GroupDialog {
  protected readonly sharing = inject(Sharing);
  protected readonly field = viewChild<ElementRef<HTMLInputElement>>('field');
  private readonly form = computed(() => this.sharing.formOf('group'));
  protected readonly circle = computed(() => this.sharing.circle(this.form()?.circle));
  protected readonly group = computed(() => this.circle()?.groups.find(({ id }) => id === this.form()?.id));
  protected readonly name = linkedSignal(() => this.group()?.name ?? '');
  protected readonly picked = linkedSignal<readonly string[]>(() => (this.group() ? this.circle()!.members.filter(({ groups }) => groups.includes(this.group()!.id)).map(({ id }) => id) : []));

  protected save(): void {
    if (!this.name().trim()) return;
    this.sharing.saveGroup(this.circle()!.id, this.name().trim(), this.picked(), this.group()?.id);
    this.sharing.form.set(null);
  }
  protected remove(): void {
    const [circle, group] = [this.circle()!.id, this.group()!];
    this.sharing.form.set(null);
    this.sharing.removeGroup(circle, group);
  }
}
