import { Component, computed, inject, input, linkedSignal, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { OxIconPicker, OxIconPickerIcon } from 'optimus-ext/icon-picker';
import { EMOJIS } from './emojis';
import { LOOK } from './look';
import type { Space } from './model';
import { Shelf } from './shelf';

/** The name of a space, what it is for, and what everybody may do there. */
@Component({
  selector: 'ox-wiki-space-form',
  imports: [Button, FormsModule, InputText, OxIconPicker, OxIconPickerIcon, Select],
  template: `
    <form class="stack" (submit)="$event.preventDefault(); save()">
      <div class="field"><label for="space-name">Name</label><div class="line"><ox-icon-picker compact name="icon" [sets]="emojis" [ngModel]="icon()" (ngModelChange)="icon.set($event ?? '📁')" aria-label="Icon"><ng-template oxIconPickerIcon let-name><span class="emoji">{{ name }}</span></ng-template></ox-icon-picker><input pInputText fluid id="space-name" name="name" autocomplete="off" [ngModel]="name()" (ngModelChange)="name.set($event)" /></div></div>
      <div class="field"><label for="space-text">What is it for?</label><input pInputText fluid id="space-text" name="text" autocomplete="off" [ngModel]="text()" (ngModelChange)="text.set($event)" /></div>
      <div class="field"><label for="space-open">Everybody in the company</label><p-select inputId="space-open" name="open" fluid appendTo="body" optionLabel="name" optionValue="id" [options]="rights" [ngModel]="open()" (ngModelChange)="open.set($event)" /></div>
      <footer class="line"><p-button type="submit" [label]="space() ? 'Save' : 'Make the space'" [disabled]="!name().trim() || !changed()" /></footer>
    </form>
  `,
  styles: [LOOK, `.emoji { font-size: 1.25rem; line-height: 1; } footer { justify-content: flex-end; }`],
})
export class SpaceForm {
  private readonly shelf = inject(Shelf);
  readonly space = input<Space | null>(null);
  readonly saved = output<string>();
  protected readonly emojis = [EMOJIS];
  protected readonly rights = [{ id: 'read', name: 'Can read' }, { id: 'write', name: 'Can read and write' }, { id: 'none', name: 'Cannot see it' }];
  protected readonly name = linkedSignal(() => this.space()?.name ?? '');
  protected readonly icon = linkedSignal(() => this.space()?.icon ?? '📁');
  protected readonly text = linkedSignal(() => this.space()?.text ?? '');
  protected readonly open = linkedSignal<string>(() => (this.space() ? (this.space()!.open ?? 'none') : 'read'));
  protected readonly changed = computed(() => {
    const own = this.space();
    return !own || own.name !== this.name() || own.icon !== this.icon() || own.text !== this.text() || (own.open ?? 'none') !== this.open();
  });

  protected save(): void {
    if (!this.name().trim()) return;
    const open = this.open() === 'none' ? null : (this.open() as 'read' | 'write');
    this.saved.emit(this.shelf.saveSpace(this.space()?.id ?? null, { name: this.name().trim(), icon: this.icon(), text: this.text().trim(), open }));
  }
}
