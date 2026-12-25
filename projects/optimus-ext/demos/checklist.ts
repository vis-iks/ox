import { Component, signal } from '@angular/core';
import { Tag } from '@openng/optimus-ui/tag';
import {
  type ChecklistAdd,
  type ChecklistItem,
  type ChecklistRename,
  type ChecklistReorder,
  type ChecklistToggle,
  OxChecklist,
  OxChecklistItem,
  OxChecklistMeta,
  applyChecklistReorder,
} from 'optimus-ext/checklist';

const ITEMS: readonly ChecklistItem[] = [
  { id: 'spec', text: 'Write the spec', done: true },
  { id: 'outline', text: 'Outline the sections', done: true, parentId: 'spec' },
  { id: 'review', text: 'Ask for review', done: false, parentId: 'spec', due: '2026-04-10' },
  { id: 'build', text: 'Build the first version', done: false, due: '2026-04-15' },
  { id: 'ship', text: 'Ship it', done: false, due: '2026-04-30' },
];

/** The demos' list: the page applies what the checklist reports. */
abstract class ChecklistDemoBase {
  readonly items = signal<readonly ChecklistItem[]>(ITEMS);
  private readonly seq = signal(0);

  toggle(change: ChecklistToggle): void {
    this.items.update((list) => list.map((item) => (item.id === change.id ? { ...item, done: change.done } : item)));
  }
  add(add: ChecklistAdd): void {
    this.seq.update((own) => own + 1);
    this.items.update((list) => [...list, { id: `new-${this.seq()}`, text: add.text, done: false, parentId: add.parentId }]);
  }
  remove(id: string): void {
    this.items.update((list) => list.filter((item) => item.id !== id && item.parentId !== id));
  }
  rename(change: ChecklistRename): void {
    this.items.update((list) => list.map((item) => (item.id === change.id ? { ...item, text: change.text } : item)));
  }
  reorder(move: ChecklistReorder): void {
    this.items.update((list) => applyChecklistReorder(list, move));
  }
}

/**
 * Basic
 * Items with subtasks, due dates, progress, adding, renaming (double-click a text), removing, and reordering by the grip or Alt+Arrow. The checklist only reports; the page changes the list.
 */
@Component({
  selector: 'ox-demo-checklist-basic',
  imports: [OxChecklist],
  template: `
    <ox-checklist
      [items]="items()"
      today="2026-04-15"
      (onToggle)="toggle($event)"
      (onAdd)="add($event)"
      (onRemove)="remove($event)"
      (onRename)="rename($event)"
      (onReorder)="reorder($event)"
    />
  `,
})
export class ChecklistBasicDemo extends ChecklistDemoBase {}

/**
 * Read only, flat
 * `editable` off leaves only the ticking; items without a `parentId` make a flat list.
 */
@Component({
  selector: 'ox-demo-checklist-read-only',
  imports: [OxChecklist],
  template: `<ox-checklist [items]="items" today="2026-04-15" [editable]="false" />`,
})
export class ChecklistReadOnlyDemo {
  readonly items = ITEMS.filter((item) => !item.parentId);
}

/**
 * Template
 * `oxChecklistItem` draws an item's text and `oxChecklistMeta` the end of its line, with the due date already in words. The checkbox, the grip and the actions stay the checklist's.
 */
@Component({
  selector: 'ox-demo-checklist-template',
  imports: [OxChecklist, OxChecklistItem, OxChecklistMeta, Tag],
  template: `
    <ox-checklist [items]="items()" today="2026-04-15" (onToggle)="toggle($event)" (onAdd)="add($event)" (onRemove)="remove($event)" (onRename)="rename($event)" (onReorder)="reorder($event)">
      <ng-template oxChecklistItem let-item let-id="inputId" let-rename="rename">
        <label [for]="id" (dblclick)="rename()" style="font-weight: 500">{{ item.text }}</label>
      </ng-template>
      <ng-template oxChecklistMeta let-item let-state="dueState" let-text="dueText">
        @if (text) {
          <p-tag [value]="text" [severity]="state === 'overdue' ? 'danger' : state === 'today' ? 'warn' : 'secondary'" />
        }
      </ng-template>
    </ox-checklist>
  `,
})
export class ChecklistTemplateDemo extends ChecklistDemoBase {}
