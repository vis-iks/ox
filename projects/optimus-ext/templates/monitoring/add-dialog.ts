import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Textarea } from '@openng/optimus-ui/textarea';
import { OxFileDrop } from 'optimus-ext/file-drop';
import { Boards } from './boards';
import { Current } from './current';
import { Desk } from './desk';
import { DIALOG } from './dialog';
import { fromFile, missingVariables } from './file';
import { LOOK } from './look';
import { panelsOf } from './make';
import { TagPicker } from './tag-picker';
import { count } from './words';

/** Makes a new dashboard: an empty one, or one from a file. */
@Component({
  selector: 'ox-monitoring-add',
  imports: [Button, DIALOG, FormsModule, InputText, OxFileDrop, Select, SelectButton, TagPicker, Textarea],
  template: `
    <p-dialog closeAriaLabel="Close" header="New dashboard" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(34rem, calc(100vw - 2rem))' }" [visible]="desk.adding() !== null" (visibleChange)="$event || desk.adding.set(null)">
      @if (desk.adding() !== null) {
        <form class="stack" (ngSubmit)="save()">
          <p-selectbutton name="way" [options]="ways" optionLabel="name" optionValue="id" [allowEmpty]="false" ariaLabel="How to begin" [ngModel]="way()" (ngModelChange)="way.set($event)" />
          @if (way() === 'file') {
            <div class="field">
              <label for="monitoring-add-file">The text of a dashboard</label>
              <textarea pTextarea id="monitoring-add-file" name="file" class="code" rows="8" spellcheck="false" [ngModel]="text()" (ngModelChange)="text.set($event)"></textarea>
              <ox-file-drop size="small" accept="application/json,.json" hint="JSON" (onFiles)="read($event[0])" />
              @if (trouble(); as wrong) { <span class="small bad" role="status">{{ wrong }}</span> } @else if (file(); as own) { <span class="small" role="status">{{ own.title }}, with {{ sizeOf() }}</span> }
            </div>
          } @else {
            <div class="field"><label for="monitoring-add-title">Name</label><input pInputText id="monitoring-add-title" name="title" autocomplete="off" [ngModel]="own().title" (ngModelChange)="set({ title: $event })" /></div>
          }
          <div class="two">
            <div class="field"><label for="monitoring-add-folder">Folder</label><p-select inputId="monitoring-add-folder" name="folder" fluid appendTo="body" optionLabel="name" optionValue="id" [options]="$any(boards.folders())" [ngModel]="own().folder" (ngModelChange)="set({ folder: $event })" /></div>
            @if (way() !== 'file') { <div class="field"><span class="label">Tags</span><ox-monitoring-tags [tags]="own().tags" (tagsChange)="set({ tags: $event })" /></div> }
          </div>
          <button type="submit" hidden></button>
        </form>
      }
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="desk.adding.set(null)" /><p-button label="Make it" [disabled]="!ready()" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `textarea { width: 100%; box-sizing: border-box; resize: vertical; }`],
})
export class AddDialog {
  protected readonly boards = inject(Boards);
  protected readonly desk = inject(Desk);
  private readonly current = inject(Current);
  protected readonly ways = [{ id: 'empty', name: 'An empty one' }, { id: 'file', name: 'From a file' }];
  protected readonly way = linkedSignal(() => (this.desk.adding(), 'empty'));
  protected readonly own = linkedSignal(() => ({ title: '', folder: this.desk.adding() || (this.current.board()?.folder ?? this.boards.folders()[0].id), tags: [] as readonly string[] }));
  protected readonly text = signal('');
  private readonly result = computed(() => (this.text().trim() ? fromFile(this.text()) : null));
  protected readonly file = computed(() => { const own = this.result(); return own && typeof own !== 'string' ? own : null; });
  protected readonly trouble = computed(() => { const own = this.result(); return typeof own === 'string' ? own : null; });
  protected readonly sizeOf = computed(() => { const own = this.file()!; const missing = missingVariables(own); return `${count(panelsOf(own).length, 'panel')}${missing.length ? `, but without the variable $${missing[0]}` : ''}`; });
  protected readonly ready = computed(() => (this.way() === 'file' ? !!this.file() : !!this.own().title.trim()));

  protected set(patch: Partial<{ title: string; folder: string; tags: readonly string[] }>): void {
    this.own.update((own) => ({ ...own, ...patch }));
  }
  protected async read(file: File): Promise<void> {
    this.text.set(await file.text());
  }
  protected save(): void {
    if (!this.ready()) return;
    const { title, folder, tags } = this.own();
    const id = this.way() === 'file' ? this.boards.add({ ...this.file()!, folder }) : this.boards.create(title.trim(), folder, tags);
    this.text.set('');
    this.desk.adding.set(null);
    this.desk.open(id);
    if (this.desk.place().board === id && this.way() !== 'file') this.current.editing.set(true);
  }
}
