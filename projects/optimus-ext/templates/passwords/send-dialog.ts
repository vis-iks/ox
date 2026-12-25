import { Component, ElementRef, computed, inject, linkedSignal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Textarea } from '@openng/optimus-ui/textarea';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { OxFileDrop } from 'optimus-ext/file-drop';
import { DIALOG } from './dialog';
import { readKept } from './item-files';
import { LOOK } from './look';
import type { Sent } from './model';
import { PasswordField } from './password-field';
import { Sending } from './sending';
import { fromNow, moment, weight } from './words';

type Form = Pick<Sent, 'name' | 'kind' | 'text' | 'file' | 'covered' | 'password' | 'note' | 'most'> & { readonly days: number | null };
const NEW: Form = { name: '', kind: 'text', text: '', file: null, covered: false, password: '', note: '', most: null, days: 7 };
const DAYS = [{ days: 1 / 24, name: 'In an hour' }, { days: 1, name: 'Tomorrow' }, { days: 3, name: 'In 3 days' }, { days: 7, name: 'In a week' }, { days: 30, name: 'In 30 days' }];

/** A text or a file for somebody without this app, and when its link ends. */
@Component({
  selector: 'ox-passwords-send-form',
  imports: [Button, DIALOG, FormsModule, InputNumber, InputText, OxFileDrop, PasswordField, Select, SelectButton, Textarea, ToggleSwitch],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="before() ? 'Change ' + before()!.name : 'Send something'" [modal]="true" [draggable]="false" [resizable]="false" [style]="{ width: 'min(34rem, calc(100vw - 2rem))' }" [focusOnShow]="false" [visible]="!!sending.editing()" (onShow)="field()?.nativeElement?.focus()" (visibleChange)="sending.editing.set(null)">
      @if (sending.editing()) {
        @let own = form();
        <form class="stack" (ngSubmit)="save()">
          <div class="field"><label for="passwords-send-name">What is it</label><input #field pInputText fluid id="passwords-send-name" name="name" autocomplete="off" placeholder="Wi-Fi for the guests" [ngModel]="own.name" (ngModelChange)="set({ name: $event })" /></div>
          @if (!before()) { <p-selectbutton optionLabel="name" optionValue="id" aria-label="A text or a file" [allowEmpty]="false" [options]="kinds" [ngModel]="own.kind" [ngModelOptions]="{ standalone: true }" (ngModelChange)="set({ kind: $event })" /> }
          @if (own.kind === 'text') {
            <div class="field"><label for="passwords-send-text">Text</label><textarea pTextarea fluid id="passwords-send-text" name="text" rows="4" [ngModel]="own.text" (ngModelChange)="set({ text: $event })"></textarea></div>
            <div class="line"><p-toggleswitch inputId="passwords-send-covered" name="covered" [ngModel]="own.covered" (ngModelChange)="set({ covered: $event })" /><label for="passwords-send-covered">Covered until they press Show</label></div>
          } @else {
            @if (own.file; as file) {
              <div class="line file"><i class="pi pi-file muted" aria-hidden="true"></i><span class="cut grow">{{ file.name }}</span><span class="muted small">{{ size(file.size) }}</span><p-button size="small" severity="secondary" [text]="true" icon="pi pi-times" [ariaLabel]="'Take ' + file.name + ' away'" (onClick)="set({ file: null })" /></div>
            } @else { <ox-file-drop [maxSize]="5_000_000" (onFiles)="take($event[0])" /> }
          }
          <div class="two">
            <div class="field"><label for="passwords-send-ends">The link ends</label><p-select fluid appendTo="body" inputId="passwords-send-ends" name="days" optionLabel="name" optionValue="days" [options]="days()" [ngModel]="own.days" (ngModelChange)="set({ days: $event })" /></div>
            <div class="field"><label for="passwords-send-most">How often it opens</label><p-inputnumber fluid inputId="passwords-send-most" name="most" placeholder="No limit" [min]="1" [max]="999" [showClear]="true" [ngModel]="own.most" (ngModelChange)="set({ most: $event })" /></div>
          </div>
          <div class="field"><label for="passwords-send-password">Password, if you want one</label><ox-passwords-field key="passwords-send-password" [value]="own.password" (valueChange)="set({ password: $event })" /><span class="muted small">Tell them in another way than you send the link.</span></div>
          <div class="field"><label for="passwords-send-note">A note for yourself</label><input pInputText fluid id="passwords-send-note" name="note" autocomplete="off" [ngModel]="own.note" (ngModelChange)="set({ note: $event })" /></div>
        </form>
      }
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="sending.editing.set(null)" /><p-button [label]="before() ? 'Save' : 'Make the link'" [disabled]="!!problem()" [title]="problem() ?? ''" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: LOOK,
})
export class SendDialog {
  protected readonly sending = inject(Sending);
  protected readonly field = viewChild<ElementRef<HTMLInputElement>>('field');
  protected readonly size = weight;
  protected readonly kinds = [{ id: 'text', name: 'Text' }, { id: 'file', name: 'File' }];
  protected readonly before = computed(() => {
    const own = this.sending.editing();
    return own && own !== 'new' ? own : null;
  });
  protected readonly form = linkedSignal<Form>(() => (this.before() ? { ...this.before()!, days: null } : NEW));
  /** One that is there can keep the end it has. */
  protected readonly days = computed(() => [...(this.before() ? [{ days: null, name: moment(this.before()!.ends) }] : []), ...DAYS]);
  protected readonly problem = computed(() => {
    const { name, kind, text, file } = this.form();
    if (!name.trim()) return 'Say what it is first';
    return kind === 'text' ? (text.trim() ? null : 'There is no text yet') : file ? null : 'Choose a file first';
  });

  protected set(patch: Partial<Form>): void {
    this.form.update((own) => ({ ...own, ...patch }));
  }
  protected async take(file: File): Promise<void> {
    this.set({ file: await readKept(file), ...(this.form().name ? {} : { name: file.name }) });
  }
  protected save(): void {
    if (this.problem()) return;
    const { days, ...own } = this.form();
    const { name, kind, text, file, covered, password, note, most } = own;
    const before = this.before();
    const id = this.sending.save({ name: name.trim(), kind, text: kind === 'text' ? text : '', file: kind === 'file' ? file : null, covered, password, note, most, ends: days === null ? before!.ends : fromNow(days) }, before?.id);
    this.sending.editing.set(null);
    if (!before) this.sending.ready.set(id);
  }
}
