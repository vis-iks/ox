import { Component, computed, inject, input, output, signal } from '@angular/core';
import { OxItemPicker, type PickerItem } from 'optimus-ext/item-picker';
import { Boards } from './boards';

/** The tags of a dashboard, to choose or to make up. */
@Component({
  selector: 'ox-monitoring-tags',
  imports: [OxItemPicker],
  template: `<ox-item-picker [icon]="'pi pi-tag'" [label]="tags().join(', ') || 'Choose tags'" [multiple]="true" [creatable]="true" [items]="items()" [selected]="tags()" (selectedChange)="tagsChange.emit($event)" (onCreate)="create($event)" />`,
  styles: `:host { display: flex; min-width: 0; }`,
})
export class TagPicker {
  private readonly boards = inject(Boards);
  readonly tags = input.required<readonly string[]>();
  readonly tagsChange = output<readonly string[]>();
  private readonly made = signal<readonly string[]>([]);
  protected readonly items = computed<readonly PickerItem[]>(() => [...new Set([...this.boards.tags(), ...this.made(), ...this.tags()])].map((own) => ({ id: own, label: own })));

  protected create(name: string): void {
    const own = name.trim().toLowerCase();
    this.made.update((all) => [...all, own]);
    if (!this.tags().includes(own)) this.tagsChange.emit([...this.tags(), own]);
  }
}
