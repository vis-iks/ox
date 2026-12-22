import { Component, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxInlineEdit, OxInlineEditDisplay, OxInlineEditEditor, type InlineEditOption, type InlineEditValue } from 'optimus-ext/inline-edit';

const STATUSES: readonly InlineEditOption[] = [
  { value: 'open', label: 'Open' },
  { value: 'review', label: 'In review' },
  { value: 'done', label: 'Done' },
];

/**
 * Basic
 * A value as text; double-click it or press Enter or F2 to edit. Enter or leaving commits, Escape cancels. A text, a number and a choice.
 */
@Component({
  selector: 'ox-demo-inline-edit-basic',
  imports: [OxInlineEdit],
  template: `
    <ox-inline-edit [value]="title()" ariaLabel="Title" (onCommit)="title.set('' + $event)" />
    <ox-inline-edit [value]="price()" type="number" ariaLabel="Price" (onCommit)="price.set($event)" />
    <ox-inline-edit [value]="status()" [display]="statusLabel()" type="select" [options]="statuses" ariaLabel="Status" (onCommit)="status.set('' + $event)" />
  `,
})
export class InlineEditBasicDemo {
  readonly statuses = STATUSES;
  readonly title = signal('Quarterly plan');
  readonly price = signal<InlineEditValue>(12.5);
  readonly status = signal('review');
  readonly statusLabel = () => STATUSES.find((option) => option.value === this.status())?.label ?? '';
}

/**
 * Controlled
 * `[(editing)]` opens and closes the editor from outside; started with `[editing]="true"` it is a rename field that ends with `onClose`.
 */
@Component({
  selector: 'ox-demo-inline-edit-controlled',
  imports: [Button, OxInlineEdit],
  template: `
    <div><p-button size="small" severity="secondary" [outlined]="true" label="Rename" (onClick)="editing.set(true)" /></div>
    <ox-inline-edit [value]="name()" ariaLabel="Name" [pencil]="false" [(editing)]="editing" (onCommit)="name.set('' + $event)" />
    <p>Editing: {{ editing() }}</p>
  `,
})
export class InlineEditControlledDemo {
  readonly name = signal('Release notes');
  readonly editing = signal(false);
}

/**
 * Slots
 * `oxInlineEditDisplay` draws the value, `oxInlineEditEditor` builds the editor; its context says how to commit or cancel.
 */
@Component({
  selector: 'ox-demo-inline-edit-slots',
  imports: [Button, OxInlineEdit, OxInlineEditDisplay, OxInlineEditEditor],
  template: `
    <ox-inline-edit [value]="rating()" ariaLabel="Rating" (onCommit)="rating.set($event)">
      <ng-template oxInlineEditDisplay let-text>{{ stars(text) }}</ng-template>
      <ng-template oxInlineEditEditor let-draft let-commit="commit" let-cancel="cancel">
        @for (n of [1, 2, 3, 4, 5]; track n) {
          <p-button size="small" severity="secondary" [outlined]="'' + n === draft" [text]="'' + n !== draft" [label]="'' + n" [attr.aria-pressed]="'' + n === draft" (onClick)="commit('' + n)" />
        }
        <p-button size="small" severity="secondary" [text]="true" label="Cancel" (onClick)="cancel()" />
      </ng-template>
    </ox-inline-edit>
  `,
})
export class InlineEditSlotsDemo {
  readonly rating = signal<InlineEditValue>('3');
  readonly stars = (text: string): string => '★'.repeat(Number(text) || 0) + '☆'.repeat(5 - (Number(text) || 0));
}
