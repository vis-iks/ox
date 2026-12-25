import { Component, computed, inject } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxItemPicker, type PickerItem } from 'optimus-ext/item-picker';
import { OxSelectionBar } from 'optimus-ext/selection-bar';
import { Book, kindOf } from './book';
import { Desk } from './desk';
import type { RecordKind } from './model';
import { type Field, FIELD_NAMES, Options } from './options';
import { Selection } from './selection';

const FIELDS: Readonly<Record<RecordKind, readonly Field[]>> = { deal: ['stage', 'owner', 'source'], person: ['standing', 'owner', 'company'], company: ['industry', 'owner'] };
const ICONS: Readonly<Record<Field, string>> = { stage: 'pi pi-arrow-right', owner: 'pi pi-user', source: 'pi pi-globe', standing: 'pi pi-tag', company: 'pi pi-building', industry: 'pi pi-tag' };

/** What you can do with everything you ticked. */
@Component({
  selector: 'ox-crm-bulk',
  imports: [Button, OxItemPicker, OxSelectionBar],
  template: `
    <ox-selection-bar floating [count]="selection.refs().length" (onClear)="selection.refs.set([])">
      @for (field of fields(); track field) { <ox-item-picker [label]="names[field]" [icon]="icons[field]" [searchable]="field === 'company'" [items]="of(field)" [selected]="[]" (selectedChange)="set(field, $event[0])" /> }
      <p-button size="small" severity="danger" [text]="true" icon="pi pi-trash" label="Delete" (onClick)="remove()" />
    </ox-selection-bar>
  `,
})
export class BulkBar {
  protected readonly selection = inject(Selection);
  private readonly options = inject(Options);
  private readonly book = inject(Book);
  private readonly desk = inject(Desk);
  protected readonly names = FIELD_NAMES;
  protected readonly icons = ICONS;
  protected readonly fields = computed(() => (this.selection.refs().length ? FIELDS[kindOf(this.selection.refs()[0])] : []));

  /** Winning and losing goes one by one: each has its own value and reason. */
  protected of(field: Field): readonly PickerItem[] {
    return this.options.of(field).filter(({ id }) => field !== 'stage' || !this.desk.stage(id).end);
  }
  protected set(field: Field, id: string | undefined): void {
    if (id) this.options.set(this.selection.refs(), field, id);
  }
  protected remove(): void {
    this.book.remove(this.selection.refs());
    this.selection.refs.set([]);
  }
}
