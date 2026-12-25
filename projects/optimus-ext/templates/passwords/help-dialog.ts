import { Component, ElementRef, computed, inject, linkedSignal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { RadioButton } from '@openng/optimus-ui/radiobutton';
import { Select } from '@openng/optimus-ui/select';
import { DIALOG } from './dialog';
import { Helping } from './helping';
import { LOOK } from './look';
import type { Help } from './model';
import { HELP_RIGHTS } from './names';
import { count } from './words';

type Form = Pick<Help, 'name' | 'email' | 'right' | 'days'>;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Somebody you trust: what they may do, and how long you have to say no. */
@Component({
  selector: 'ox-passwords-help-form',
  imports: [Button, DIALOG, FormsModule, InputText, RadioButton, Select],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="before()?.name ?? 'Somebody you trust'" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(28rem, calc(100vw - 2rem))' }" [focusOnShow]="false" [visible]="!!helping.editing()" (onShow)="field()?.nativeElement?.focus()" (visibleChange)="helping.editing.set(null)">
      @if (helping.editing()) {
        @let own = form();
        <form class="stack" (ngSubmit)="save()">
          <div class="field"><label for="passwords-help-name">Name</label><input #field pInputText fluid id="passwords-help-name" name="name" autocomplete="off" [ngModel]="own.name" (ngModelChange)="set({ name: $event })" /></div>
          <div class="field"><label for="passwords-help-email">Email</label><input pInputText fluid id="passwords-help-email" name="email" type="email" autocomplete="off" [readonly]="!!before()" [ngModel]="own.email" (ngModelChange)="set({ email: $event })" /></div>
          <div class="field" role="radiogroup" aria-label="What they may do"><span class="label">What they may do</span>
            @for (right of rights; track right.id) { <div class="line choice"><p-radiobutton name="right" [inputId]="'passwords-help-' + right.id" [value]="right.id" [ngModel]="own.right" (ngModelChange)="set({ right: $event })" /><label [for]="'passwords-help-' + right.id"><span>{{ right.name }}</span><span class="muted small">{{ right.detail }}</span></label></div> }
          </div>
          <div class="field"><label for="passwords-help-days">After they asked, you have</label><p-select fluid appendTo="body" inputId="passwords-help-days" name="days" optionLabel="name" optionValue="days" [options]="days" [ngModel]="own.days" (ngModelChange)="set({ days: $event })" /><span class="muted small">You get a mail when they ask. If you say nothing in that time, they get in.</span></div>
        </form>
      }
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="helping.editing.set(null)" /><p-button [label]="before() ? 'Save' : 'Invite'" [disabled]="!good()" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `.choice { align-items: flex-start; } .choice label { display: grid; }`],
})
export class HelpDialog {
  protected readonly helping = inject(Helping);
  protected readonly field = viewChild<ElementRef<HTMLInputElement>>('field');
  protected readonly rights = (['see', 'take'] as const).map((id) => ({ id, ...HELP_RIGHTS[id] }));
  protected readonly days = [1, 2, 3, 7, 14, 30, 90].map((days) => ({ days, name: count(days, 'day') }));
  protected readonly before = computed(() => {
    const own = this.helping.editing();
    return own && own !== 'new' ? own : null;
  });
  protected readonly form = linkedSignal<Form>(() => this.before() ?? { name: '', email: '', right: 'see', days: 7 });
  protected readonly good = computed(() => !!this.form().name.trim() && EMAIL.test(this.form().email.trim()));

  protected set(patch: Partial<Form>): void {
    this.form.update((own) => ({ ...own, ...patch }));
  }
  protected save(): void {
    if (!this.good()) return;
    const { name, email, right, days } = this.form();
    this.helping.save({ name: name.trim(), email: email.trim(), right, days }, this.before()?.id);
    this.helping.editing.set(null);
  }
}
