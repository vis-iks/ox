import { Component, inject, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { OxRichText, OxRichTextToolbar, type RichTextTool } from 'optimus-ext/rich-text';
import { Mailbox } from './mailbox';
import type { Settings } from './types';

/** How the list looks, the signature, the time to take a mail back, and the answer while you are away. Each change counts at once. */
@Component({
  selector: 'ox-inbox-settings',
  imports: [Button, Dialog, FormsModule, OxRichText, OxRichTextToolbar, SelectButton, ToggleSwitch],
  template: `
    <p-dialog closeAriaLabel="Close" header="Settings" [modal]="true" [dismissableMask]="true" [(visible)]="visible" [style]="{ width: 'min(36rem, calc(100vw - 2rem))' }" appendTo="body">
      @let settings = mailbox.settings();
      <div class="row"><span id="set-list">List</span><p-selectbutton ariaLabelledBy="set-list" size="small" [options]="sizes" optionLabel="label" optionValue="id" [allowEmpty]="false" [ngModel]="settings.compact" (ngModelChange)="set({ compact: $event })" /></div>
      <div class="row"><span id="set-undo">Take back a sent mail</span><p-selectbutton ariaLabelledBy="set-undo" size="small" [options]="times" optionLabel="label" optionValue="id" [allowEmpty]="false" [ngModel]="settings.undoFor" (ngModelChange)="set({ undoFor: $event })" /></div>
      <span id="set-signature">Signature</span>
      <ox-rich-text ariaLabelledBy="set-signature" [dt]="small" [ngModel]="settings.signature" (ngModelChange)="set({ signature: $event })"><ox-rich-text-toolbar [tools]="tools" /></ox-rich-text>
      <div class="row away"><label for="set-away">Answer by itself while I am away</label><p-toggleswitch inputId="set-away" [ngModel]="settings.away" (ngModelChange)="set({ away: $event })" /></div>
      @if (settings.away) {
        <ox-rich-text ariaLabel="Answer while away" [dt]="small" [ngModel]="settings.awayText" (ngModelChange)="set({ awayText: $event })"><ox-rich-text-toolbar [tools]="tools" /></ox-rich-text>
      }
      <ng-template #footer><p-button label="Ready" (onClick)="visible.set(false)" /></ng-template>
    </p-dialog>
  `,
  styles: `
    .row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem 1rem; margin-bottom: 1rem; }
    ox-rich-text { margin-top: 0.5rem; }
    .away { margin: 1.25rem 0 0; }
  `,
})
export class InboxSettings {
  protected readonly mailbox = inject(Mailbox);
  readonly visible = model(false);
  protected readonly tools: readonly RichTextTool[] = ['bold', 'italic', 'link'];
  protected readonly small = { field: { minHeight: '4rem' } };
  protected readonly sizes = [{ id: false, label: 'Roomy' }, { id: true, label: 'Compact' }];
  protected readonly times = [{ id: 3, label: '3 s' }, { id: 6, label: '6 s' }, { id: 15, label: '15 s' }];

  protected set(change: Partial<Settings>): void {
    this.mailbox.settings.update((settings) => ({ ...settings, ...change }));
  }
}
