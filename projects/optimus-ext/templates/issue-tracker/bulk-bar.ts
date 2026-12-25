import { Component, inject } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxItemPicker } from 'optimus-ext/item-picker';
import { OxSelectionBar } from 'optimus-ext/selection-bar';
import { Issues } from './issues';
import { type Field, FIELD_NAMES, Options } from './options';
import { Selection } from './selection';

const FIELDS: readonly { readonly id: Field; readonly icon: string }[] = [
  { id: 'status', icon: 'pi pi-arrow-right' },
  { id: 'assignee', icon: 'pi pi-user' },
  { id: 'priority', icon: 'pi pi-sort-alt' },
  { id: 'sprint', icon: 'pi pi-calendar' },
  { id: 'epic', icon: 'pi pi-bolt' },
];

/** What you can do with everything you ticked. */
@Component({
  selector: 'ox-tracker-bulk',
  imports: [Button, OxItemPicker, OxSelectionBar],
  template: `
    <ox-selection-bar floating [count]="selection.keys().length" (onClear)="selection.set([])">
      @for (field of fields; track field.id) { <ox-item-picker [label]="names[field.id]" [icon]="field.icon" [searchable]="false" [items]="options.of(field.id)" [selected]="[]" (selectedChange)="set(field.id, $event[0])" /> }
      <p-button size="small" severity="danger" [text]="true" icon="pi pi-trash" label="Delete" (onClick)="issues.remove(selection.keys())" />
    </ox-selection-bar>
  `,
})
export class BulkBar {
  protected readonly selection = inject(Selection);
  protected readonly options = inject(Options);
  protected readonly issues = inject(Issues);
  protected readonly fields = FIELDS;
  protected readonly names = FIELD_NAMES;

  protected set(field: Field, id: string | undefined): void {
    if (id) this.options.set(this.selection.keys(), field, id);
  }
}
