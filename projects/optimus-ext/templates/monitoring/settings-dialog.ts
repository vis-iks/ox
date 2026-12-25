import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { Tabs, Tab, TabList, TabPanel, TabPanels } from '@openng/optimus-ui/tabs';
import { Textarea } from '@openng/optimus-ui/textarea';
import { Boards } from './boards';
import { REFRESHES } from './clock';
import { Current } from './current';
import { Desk } from './desk';
import { DIALOG } from './dialog';
import { fromFile, missingVariables, toFile } from './file';
import { LOOK } from './look';
import type { Variable } from './model';
import { TagPicker } from './tag-picker';
import { refreshName } from './time-tools';
import { VariableEditor } from './variable-editor';
import { choicesOf } from './variables';
import { count, listed } from './words';

const TIMES = [{ id: 'now-15m', name: 'Last 15 minutes' }, { id: 'now-1h', name: 'Last hour' }, { id: 'now-3h', name: 'Last 3 hours' }, { id: 'now-6h', name: 'Last 6 hours' }, { id: 'now-24h', name: 'Last 24 hours' }, { id: 'now-7d', name: 'Last 7 days' }];

/** Everything about a dashboard that is not a panel. What you change here is saved with the dashboard. */
@Component({
  selector: 'ox-monitoring-settings',
  imports: [Button, DIALOG, FormsModule, InputText, Select, Tab, TabList, TabPanel, TabPanels, Tabs, TagPicker, Textarea, VariableEditor],
  template: `
    <p-dialog closeAriaLabel="Close" header="Dashboard settings" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(44rem, calc(100vw - 2rem))' }" [visible]="!!current.setting()" (visibleChange)="$event || close()">
      @if (current.setting() && current.board(); as own) {
        <p-tabs [value]="current.setting()!" (valueChange)="current.setting.set($any($event))">
          <!-- A tab keeps every key to itself, so Escape would not reach the dialog. -->
          <p-tablist><p-tab value="general" (keydown.escape)="close()">General</p-tab><p-tab value="variables" (keydown.escape)="close()">Variables</p-tab><p-tab value="file" (keydown.escape)="close()">As a file</p-tab></p-tablist>
          <p-tabpanels>
            <p-tabpanel value="general">
              <div class="stack">
                <div class="field"><label for="monitoring-board-title">Name</label><input pInputText id="monitoring-board-title" [ngModel]="own.title" (ngModelChange)="current.change({ title: $event })" [invalid]="!own.title.trim()" /></div>
                <div class="field"><label for="monitoring-board-note">What it is for</label><textarea pTextarea id="monitoring-board-note" rows="2" [autoResize]="true" [ngModel]="own.note" (ngModelChange)="current.change({ note: $event })"></textarea></div>
                <div class="two">
                  <div class="field"><label for="monitoring-board-folder">Folder</label><p-select inputId="monitoring-board-folder" fluid appendTo="body" optionLabel="name" optionValue="id" [options]="$any(boards.folders())" [ngModel]="own.folder" (ngModelChange)="current.change({ folder: $event })" /></div>
                  <div class="field"><span class="label">Tags</span><ox-monitoring-tags [tags]="own.tags" (tagsChange)="current.change({ tags: $event })" /></div>
                  <div class="field"><label for="monitoring-board-time">Opens with</label><p-select inputId="monitoring-board-time" fluid appendTo="body" optionLabel="name" optionValue="id" [options]="times()" [ngModel]="own.from" (ngModelChange)="current.change({ from: $event, to: 'now' })" /></div>
                  <div class="field"><label for="monitoring-board-refresh">Refreshes</label><p-select inputId="monitoring-board-refresh" fluid appendTo="body" optionLabel="name" optionValue="id" [options]="refreshes" [ngModel]="own.refresh" (ngModelChange)="current.change({ refresh: $event })" /></div>
                </div>
              </div>
            </p-tabpanel>
            <p-tabpanel value="variables">
              @if (changing() !== null) { <ox-monitoring-variable-editor [variable]="changed()" [others]="others()" (saved)="keep($event)" (closed)="changing.set(null)" /> }
              @else {
                <div class="stack">
                  <p class="muted">A variable is a choice at the top of the dashboard. A query uses it as <span class="code">{{ '$' }}name</span>, and a panel can be there once for each of its values.</p>
                  @if (own.variables.length) {
                    <ul class="box rows">
                      @for (one of own.variables; track one.name) {
                        <li class="line"><button type="button" class="link grow name" (click)="changing.set(one.name)"><span class="code strong">{{ '$' + one.name }}</span><span class="muted small">{{ detailOf(one) }}</span></button><p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-pencil" [ariaLabel]="'Change ' + one.name" (onClick)="changing.set(one.name)" /><p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" [ariaLabel]="'Remove ' + one.name" (onClick)="remove(one.name)" /></li>
                      }
                    </ul>
                  }
                  @if (missing().length) { <p class="small bad" role="status">Panels ask for {{ missing() }}, which is not here.</p> }
                  <div><p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-plus" label="Add a variable" (onClick)="changing.set('')" /></div>
                </div>
              }
            </p-tabpanel>
            <p-tabpanel value="file">
              <div class="stack">
                <div class="field"><label for="monitoring-board-file">The dashboard as text. Paste another one to replace it.</label><textarea pTextarea id="monitoring-board-file" class="code file" rows="14" spellcheck="false" [ngModel]="text()" (ngModelChange)="text.set($event)" [invalid]="!!fileTrouble()"></textarea></div>
                <div class="line wrap">
                  <p-button size="small" label="Replace the dashboard" [disabled]="!!fileTrouble() || text() === file()" (onClick)="replace()" />
                  <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-copy" label="Copy" (onClick)="desk.copy(text(), 'The dashboard is copied')" />
                  @if (fileTrouble(); as wrong) { <span class="small bad" role="status">{{ wrong }}</span> }
                </div>
              </div>
            </p-tabpanel>
          </p-tabpanels>
        </p-tabs>
      }
      <ng-template #footer><p-button label="Done" (onClick)="close()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `
    p-tabpanels { display: block; padding: 1.25rem 0 0; }
    .rows li { padding: 0.375rem 0.5rem 0.375rem 1rem; }
    .rows li + li { border-top: 1px solid var(--p-content-border-color); }
    .name { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 0.75rem; }
    .file { width: 100%; box-sizing: border-box; resize: vertical; }
  `],
})
export class SettingsDialog {
  protected readonly boards = inject(Boards);
  protected readonly current = inject(Current);
  protected readonly desk = inject(Desk);
  protected readonly refreshes = REFRESHES.map((id) => ({ id, name: id ? `Every ${refreshName(id)}` : 'Not by itself' }));
  protected readonly times = computed(() => { const own = this.current.board()!.from; return TIMES.some(({ id }) => id === own) ? TIMES : [...TIMES, { id: own, name: /^now-/.test(own) ? `Last ${own.slice(4)}` : 'A fixed time' }]; });

  /** The name of the variable in the editor, `''` for a new one. */
  protected readonly changing = signal<string | null>(null);
  protected readonly changed = computed(() => this.current.board()?.variables.find(({ name }) => name === this.changing()) ?? null);
  protected readonly others = computed(() => (this.current.board()?.variables ?? []).filter((own) => own !== this.changed()));
  protected readonly missing = computed(() => listed(missingVariables(this.current.board()!).map((name) => `$${name}`)));

  protected readonly file = computed(() => (this.current.setting() ? toFile(this.current.board()!) : ''));
  protected readonly text = linkedSignal(() => this.file());
  private readonly read = computed(() => fromFile(this.text()));
  protected readonly fileTrouble = computed(() => (typeof this.read() === 'string' ? (this.read() as string) : null));

  protected detailOf(own: Variable): string {
    return own.kind === 'text' ? 'whatever is typed' : `${own.kind === 'label' ? `${own.from} of ${own.metric}` : 'a list'}, ${count(choicesOf(own).length, 'value')}`;
  }
  protected keep(own: Variable): void {
    this.current.setVariable(this.changing() || null, own);
    this.changing.set(null);
  }
  protected remove(name: string): void {
    const before = this.current.board();
    this.current.change({ variables: before!.variables.filter((own) => own.name !== name) });
    this.desk.undoable(`$${name} is gone`, () => this.current.board.set(before));
  }
  protected replace(): void {
    const own = this.read();
    if (typeof own === 'string') return;
    const before = this.current.board()!;
    this.current.board.set({ ...own, id: before.id });
    this.current.setting.set(null);
    this.desk.undoable('The dashboard is replaced', () => this.current.board.set(before));
  }
  protected close(): void {
    this.changing.set(null);
    this.current.setting.set(null);
  }
}
