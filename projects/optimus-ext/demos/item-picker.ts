import { Component, computed, signal } from '@angular/core';
import { Tag } from '@openng/optimus-ui/tag';
import { OxItemPicker, OxPickerButton, type PickerItem } from 'optimus-ext/item-picker';

/**
 * Basic
 * The picked labels are shown by the page, and the button opens the list. Type a name that is not there to create it.
 */
@Component({
  selector: 'ox-demo-item-picker-basic',
  imports: [OxItemPicker, Tag],
  template: `
    <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem">
      <ox-item-picker label="Labels" icon="pi pi-tag" multiple creatable [items]="labels()" [(selected)]="picked" (onCreate)="create($event)" />
      @for (label of shown(); track label.id) {
        <p-tag severity="secondary" [value]="label.label" />
      }
    </div>
  `,
})
export class ItemPickerBasicDemo {
  readonly labels = signal<readonly PickerItem[]>([
    { id: 'bug', label: 'Bug', detail: 'Something does not work', color: 'var(--p-red-500)' },
    { id: 'design', label: 'Design', detail: 'How it looks', color: 'var(--p-violet-500)' },
    { id: 'docs', label: 'Docs', detail: 'Texts and examples', color: 'var(--p-sky-500)' },
    { id: 'map', label: 'Map', color: 'var(--p-emerald-500)' },
  ]);
  readonly picked = signal<readonly string[]>(['bug', 'map']);
  readonly shown = computed(() => this.labels().filter((label) => this.picked().includes(label.id)));

  create(label: string): void {
    this.labels.update((list) => [...list, { id: label, label, color: 'var(--p-amber-500)' }]);
    this.picked.update((ids) => [...ids, label]);
  }
}

/**
 * One of a few
 * Without `multiple` a pick replaces the last one and closes the list. With `iconOnly` it goes beside a heading.
 */
@Component({
  selector: 'ox-demo-item-picker-single',
  imports: [OxItemPicker],
  template: `
    <div style="display: flex; align-items: center; justify-content: space-between; max-width: 16rem">
      <span>Status: <strong>{{ status() }}</strong></span>
      <ox-item-picker label="Status" iconOnly [searchable]="false" [items]="states" [(selected)]="picked" />
    </div>
  `,
})
export class ItemPickerSingleDemo {
  readonly states: readonly PickerItem[] = [
    { id: 'todo', label: 'To do', icon: 'pi pi-circle' },
    { id: 'doing', label: 'In progress', icon: 'pi pi-circle-fill' },
    { id: 'done', label: 'Done', icon: 'pi pi-check-circle' },
  ];
  readonly picked = signal<readonly string[]>(['doing']);
  readonly status = computed(() => this.states.find((state) => state.id === this.picked()[0])?.label ?? 'None');
}

/**
 * The value as the button
 * `oxPickerButton` draws the button: in a row of a list the status is also the way to change it. Say the value in `label` too, it is the button's name.
 */
@Component({
  selector: 'ox-demo-item-picker-value',
  imports: [OxItemPicker, OxPickerButton, Tag],
  template: `
    <ox-item-picker [label]="'Status: ' + status().label" [searchable]="false" [items]="states" [(selected)]="picked">
      <ng-template oxPickerButton><p-tag [severity]="status().id === 'done' ? 'success' : 'info'" [value]="status().label" /></ng-template>
    </ox-item-picker>
  `,
})
export class ItemPickerValueDemo {
  readonly states: readonly PickerItem[] = [
    { id: 'todo', label: 'To do' },
    { id: 'doing', label: 'In progress' },
    { id: 'done', label: 'Done' },
  ];
  readonly picked = signal<readonly string[]>(['doing']);
  readonly status = computed(() => this.states.find((state) => state.id === this.picked()[0]) ?? this.states[0]);
}
