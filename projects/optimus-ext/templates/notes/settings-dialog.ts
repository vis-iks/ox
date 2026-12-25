import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { OxSettingRow, OxSettingsLayout } from 'optimus-ext/settings-layout';
import { Desk } from './desk';
import { FocusBack } from './focus-back';
import { KeysPage } from './keys-page';
import type { Mode } from './model';
import { Options } from './options';
import { Stencils } from './stencils';
import { Vault } from './vault';
import { byText, formatDate } from './words';

const GROUPS = [{ items: [
  { id: 'writing', label: 'Writing', icon: 'pi pi-pencil' },
  { id: 'files', label: 'Files and links', icon: 'pi pi-folder' },
  { id: 'days', label: 'Daily notes', icon: 'pi pi-calendar' },
  { id: 'templates', label: 'Templates', icon: 'pi pi-clone' },
  { id: 'keys', label: 'Shortcuts', icon: 'pi pi-bolt' },
] }];

/** The settings. Each change holds at once. */
@Component({
  selector: 'ox-notes-settings',
  imports: [Dialog, FocusBack, FormsModule, InputNumber, InputText, KeysPage, OxSettingRow, OxSettingsLayout, Select, SelectButton, ToggleSwitch],
  template: `
    <p-dialog [oxNotesFocusBack]="desk.asking() === 'settings'" [visible]="desk.asking() === 'settings'" (visibleChange)="$event || close()" header="Settings" [modal]="true" [draggable]="false" [dismissableMask]="true" closeAriaLabel="Close" [style]="{ width: '56rem', maxWidth: 'calc(100vw - 2rem)', height: '40rem', maxHeight: 'calc(100vh - 2rem)' }" [contentStyle]="{ display: 'flex', flexDirection: 'column', flex: '1', padding: '0', minHeight: '0', overflow: 'hidden', borderRadius: '0 0 var(--p-dialog-border-radius) var(--p-dialog-border-radius)' }">
      @if (desk.asking() === 'settings') {
        <ox-settings-layout label="Settings" [groups]="groups" [active]="desk.section()" (activeChange)="desk.section.set($event ?? 'writing')">
          <h2 oxSettingsHeader>{{ title() }}</h2>
          @switch (desk.section()) {
            @case ('files') {
              <ox-setting-row heading="Where new notes go"><p-select size="small" [options]="places" optionLabel="label" optionValue="value" [ngModel]="options.newPlace()" (ngModelChange)="options.newPlace.set($event)" ariaLabel="Where new notes go" appendTo="body" /></ox-setting-row>
              @if (options.newPlace() === 'folder') { <ox-setting-row heading="Folder for new notes"><p-select size="small" [options]="folders()" [editable]="true" [ngModel]="options.newFolder()" (ngModelChange)="options.newFolder.set($event ?? '')" ariaLabel="Folder for new notes" appendTo="body" /></ox-setting-row> }
              <ox-setting-row heading="Folder for pasted pictures"><p-select size="small" [options]="folders()" [editable]="true" [ngModel]="options.pictureFolder()" (ngModelChange)="options.pictureFolder.set($event ?? '')" ariaLabel="Folder for pasted pictures" appendTo="body" /></ox-setting-row>
              <ox-setting-row heading="Links follow" description="When a note gets another name or folder, the links to it change too."><p-toggleswitch [ngModel]="options.follow()" (ngModelChange)="options.follow.set($event)" ariaLabel="Links follow" /></ox-setting-row>
              <ox-setting-row heading="Ask before deleting" description="Without it you can undo for a few seconds."><p-toggleswitch [ngModel]="options.askDelete()" (ngModelChange)="options.askDelete.set($event)" ariaLabel="Ask before deleting" /></ox-setting-row>
            }
            @case ('days') {
              <ox-setting-row heading="Folder"><p-select size="small" [options]="folders()" [editable]="true" [ngModel]="options.dailyFolder()" (ngModelChange)="options.dailyFolder.set($event ?? '')" ariaLabel="Folder of the daily notes" appendTo="body" /></ox-setting-row>
              <ox-setting-row heading="Name" [description]="'Today is ' + example(options.dailyForm())"><input pInputText pSize="small" class="form" [ngModel]="options.dailyForm()" (ngModelChange)="options.dailyForm.set($event || 'YYYY-MM-DD')" [ngModelOptions]="{ updateOn: 'blur' }" aria-label="Name of a daily note" /></ox-setting-row>
              <ox-setting-row heading="Template" description="A new day begins with it."><p-select size="small" [options]="names()" [showClear]="true" placeholder="None" [ngModel]="options.dailyTemplate() || null" (ngModelChange)="options.dailyTemplate.set($event ?? '')" ariaLabel="Template of the daily notes" appendTo="body" /></ox-setting-row>
            }
            @case ('templates') {
              <ox-setting-row heading="Folder" [description]="names().length + ' in it now'"><p-select size="small" [options]="folders()" [editable]="true" [ngModel]="options.templateFolder()" (ngModelChange)="options.templateFolder.set($event ?? '')" ariaLabel="Folder of the templates" appendTo="body" /></ox-setting-row>
              <ox-setting-row heading="Date" [description]="dateHelp()"><input pInputText pSize="small" class="form" [ngModel]="options.dateForm()" (ngModelChange)="options.dateForm.set($event || 'YYYY-MM-DD')" [ngModelOptions]="{ updateOn: 'blur' }" aria-label="How a date is written" /></ox-setting-row>
              <ox-setting-row heading="Time" [description]="timeHelp()"><input pInputText pSize="small" class="form" [ngModel]="options.timeForm()" (ngModelChange)="options.timeForm.set($event || 'HH:mm')" [ngModelOptions]="{ updateOn: 'blur' }" aria-label="How a time is written" /></ox-setting-row>
              <p class="muted">{{ help }}</p>
            }
            @case ('keys') { <ox-notes-keys /> }
            @default {
              <ox-setting-row heading="A note opens to"><p-selectbutton size="small" [options]="modes" optionLabel="label" optionValue="value" [allowEmpty]="false" [ngModel]="options.mode()" (ngModelChange)="options.mode.set($event)" ariaLabel="A note opens to" /></ox-setting-row>
              <ox-setting-row heading="Short lines" description="No longer than is pleasant to read, also on a wide screen."><p-toggleswitch [ngModel]="options.readable()" (ngModelChange)="options.readable.set($event)" ariaLabel="Short lines" /></ox-setting-row>
              <ox-setting-row heading="Size of the text"><p-inputnumber size="small" [showButtons]="true" [min]="12" [max]="24" suffix=" px" [ngModel]="options.size()" (ngModelChange)="options.size.set($event ?? 16)" ariaLabel="Size of the text" inputStyleClass="amount" /></ox-setting-row>
              <ox-setting-row heading="Name above the note"><p-toggleswitch [ngModel]="options.title()" (ngModelChange)="options.title.set($event)" ariaLabel="Name above the note" /></ox-setting-row>
              <ox-setting-row heading="Properties above the note"><p-toggleswitch [ngModel]="options.properties()" (ngModelChange)="options.properties.set($event)" ariaLabel="Properties above the note" /></ox-setting-row>
              <ox-setting-row heading="Bar with buttons" description="Bold, lists and links above the text, for when you would rather not type the signs."><p-toggleswitch [ngModel]="options.bar()" (ngModelChange)="options.bar.set($event)" ariaLabel="Bar with buttons" /></ox-setting-row>
            }
          }
        </ox-settings-layout>
      }
    </p-dialog>
  `,
  styles: `
    p-dialog { display: contents; }
    h2 { margin: 0; font-size: 1.125rem; font-weight: 600; }
    .form { width: 13rem; }
    .muted { margin: 0; padding-block: 0.75rem; color: var(--p-text-muted-color); font-size: 0.875rem; }
    ox-settings-layout { flex: 1; min-height: 0; border-top: 1px solid var(--p-content-border-color); }
    p-select { width: 13rem; }
    ox-setting-row ::ng-deep .ox-setting-row-control { flex: none; }
    p-inputnumber ::ng-deep .amount { box-sizing: border-box; width: 7rem; }
  `,
})
export class SettingsDialog {
  protected readonly desk = inject(Desk);
  protected readonly options = inject(Options);
  private readonly vault = inject(Vault);
  private readonly stencils = inject(Stencils);
  protected readonly groups = GROUPS;
  protected readonly help = 'In a template {{title}}, {{date}} and {{time}} are filled in. {{date:dddd D MMMM}} writes the date in its own way.';
  protected readonly modes: { readonly value: Mode; readonly label: string }[] = [{ value: 'write', label: 'Write' }, { value: 'read', label: 'Read' }, { value: 'source', label: 'Markdown' }];
  protected readonly places = [{ value: 'beside', label: 'Beside the open note' }, { value: 'top', label: 'At the top' }, { value: 'folder', label: 'In a folder' }];
  protected readonly folders = computed(() => [...this.vault.folders()].sort(byText));
  protected readonly names = computed(() => this.stencils.all().map(({ name }) => name));
  protected readonly title = computed(() => GROUPS[0].items.find(({ id }) => id === this.desk.section())?.label ?? '');
  /** While the settings are open the clock stands still. */
  private readonly now = signal(new Date());
  protected readonly dateHelp = computed(() => `{{date}} becomes ${this.example(this.options.dateForm())}`);
  protected readonly timeHelp = computed(() => `{{time}} becomes ${this.example(this.options.timeForm())}`);
  protected example(form: string): string {
    return formatDate(this.now(), form);
  }
  protected close(): void {
    this.desk.asking.set(null);
  }
}
