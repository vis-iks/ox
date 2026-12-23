import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { type ChecklistAdd, type ChecklistItem, type ChecklistRename, type ChecklistReorder, type ChecklistToggle, applyChecklistReorder } from './checklist-model';
import { OxChecklist, OxChecklistItem, OxChecklistMeta } from './checklist';

const ITEMS: readonly ChecklistItem[] = [
  { id: 'a', text: 'Write spec', done: true },
  { id: 'a1', text: 'Outline', done: false, parentId: 'a', due: '2026-04-10' },
  { id: 'a2', text: 'Review', done: true, parentId: 'a' },
  { id: 'b', text: 'Build', done: false, due: '2026-04-15' },
  { id: 'c', text: 'Ship', done: false, due: '2026-04-20' },
];

@Component({
  imports: [OxChecklist],
  template: `
    <ox-checklist
      [items]="items()"
      today="2026-04-15"
      locale="en"
      [editable]="editable()"
      (onToggle)="toggles.push($event)"
      (onAdd)="adds.push($event)"
      (onRemove)="removes.push($event)"
      (onRename)="renames.push($event)"
      (onReorder)="reorder($event)"
    />
  `,
})
class Host {
  readonly items = signal(ITEMS);
  readonly editable = signal(true);
  readonly toggles: ChecklistToggle[] = [];
  readonly adds: ChecklistAdd[] = [];
  readonly removes: string[] = [];
  readonly renames: ChecklistRename[] = [];
  readonly reorders: ChecklistReorder[] = [];
  reorder(move: ChecklistReorder): void {
    this.reorders.push(move);
    this.items.update((list) => applyChecklistReorder(list, move));
  }
}

@Component({
  imports: [OxChecklist, OxChecklistItem, OxChecklistMeta],
  template: `
    <ox-checklist [items]="items" today="2026-04-15" locale="en" (onToggle)="toggles.push($event)" (onRename)="renames.push($event)">
      <ng-template oxChecklistItem let-item let-view="inputId" let-rename="rename"><em class="mine" (dblclick)="rename()">{{ item.text }}</em><label class="lab" [for]="view">{{ word }}</label></ng-template>
      <ng-template oxChecklistMeta let-item let-text="dueText">@if (item.id === 'b') {<b class="meta">{{ text }}!</b>}</ng-template>
    </ox-checklist>
  `,
})
class Slots {
  readonly word = 'tick';
  readonly items = ITEMS;
  readonly toggles: ChecklistToggle[] = [];
  readonly renames: ChecklistRename[] = [];
}

function type(input: HTMLInputElement, value: string): void {
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
}
function key(target: Element, init: KeyboardEventInit): void {
  target.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }));
}

describe('OxChecklist', () => {
  beforeEach(() => TestBed.resetTestingModule());

  function render() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    return { fixture, host, texts: () => [...host.querySelectorAll('.ox-checklist-text')].map((e) => e.textContent) };
  }

  it('shows the progress, the items with their subtasks and the due marks in words', () => {
    const { host, texts } = render();
    expect(host.querySelector('.ox-checklist-progress-text')?.textContent).toBe('2 of 5 done');
    const bar = host.querySelector('[role="progressbar"]');
    expect(bar?.getAttribute('aria-valuenow')).toBe('40');
    expect(bar?.getAttribute('aria-label')).toBe('40% done');
    expect(texts()).toEqual(['Write spec', 'Outline', 'Review', 'Build', 'Ship']);
    expect(host.querySelector('ul')?.getAttribute('aria-label')).toBe('Checklist');
    expect(host.querySelector('ul ul')?.getAttribute('aria-label')).toBe('Subtasks of Write spec');
    expect([...host.querySelectorAll('.ox-checklist-due')].map((e) => [e.getAttribute('data-due'), e.textContent?.trim()])).toEqual([
      ['overdue', 'Overdue · Apr 10'],
      ['today', 'Due today'],
      ['upcoming', 'Apr 20'],
    ]);
    expect(host.querySelectorAll('.ox-checklist-row-done')).toHaveLength(2);
  });

  it('reports a tick, a removal and the removal of a subtask', () => {
    const { fixture, host } = render();
    const boxes = host.querySelectorAll<HTMLInputElement>('input[type="checkbox"]');
    boxes[3].click();
    expect(fixture.componentInstance.toggles).toEqual([{ id: 'b', done: true }]);
    const remove = host.querySelectorAll<HTMLElement>('.ox-checklist-actions button[aria-label^="Remove"]');
    expect(remove[0].getAttribute('aria-label')).toBe('Remove Write spec');
    remove[1].click();
    expect(fixture.componentInstance.removes).toEqual(['a1']);
  });

  it('adds an item, and a subtask under its parent', async () => {
    const { fixture, host } = render();
    const forms = () => host.querySelectorAll<HTMLFormElement>('form');
    const field = host.querySelector<HTMLInputElement>('form input')!;
    expect(host.querySelector<HTMLButtonElement>('form button')?.disabled).toBe(true);
    type(field, '  Deploy ');
    fixture.detectChanges();
    forms()[0].dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(fixture.componentInstance.adds).toEqual([{ text: 'Deploy', parentId: null }]);
    await fixture.whenStable();
    expect(field.value).toBe('');
    host.querySelector<HTMLElement>('button[aria-label^="Add a subtask to Build"]')!.click();
    fixture.detectChanges();
    const sub = host.querySelector<HTMLInputElement>('.ox-checklist-add-sub input')!;
    expect(sub.getAttribute('aria-label')).toBe('New subtask of Build');
    type(sub, 'Compile');
    fixture.detectChanges();
    host.querySelector<HTMLFormElement>('.ox-checklist-add-sub')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(fixture.componentInstance.adds[1]).toEqual({ text: 'Compile', parentId: 'b' });
    expect(host.querySelector('.ox-checklist-add-sub')).toBeNull();
  });

  it('renames in place: Enter saves, Escape cancels, an unchanged text says nothing', async () => {
    const { fixture, host } = render();
    const label = () => host.querySelectorAll<HTMLElement>('.ox-checklist-text')[3];
    label().dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
    await fixture.whenStable();
    const field = host.querySelector<HTMLInputElement>('input.ox-checklist-rename')!;
    expect(field.value).toBe('Build');
    expect(field.getAttribute('aria-label')).toBe('New text for “Build”');
    type(field, 'Build it');
    key(field, { key: 'Enter' });
    fixture.detectChanges();
    expect(fixture.componentInstance.renames).toEqual([{ id: 'b', text: 'Build it' }]);
    expect(host.querySelector('input.ox-checklist-rename')).toBeNull();
    host.querySelector<HTMLElement>('button[aria-label^="Rename"]')!.click();
    fixture.detectChanges();
    key(host.querySelector('input.ox-checklist-rename')!, { key: 'Escape' });
    fixture.detectChanges();
    expect(host.querySelector('input.ox-checklist-rename')).toBeNull();
    expect(fixture.componentInstance.renames).toHaveLength(1);
  });

  it('reorders among siblings with Alt+Arrow and says which list it was', () => {
    const { fixture, host, texts } = render();
    key(host.querySelectorAll('li')[0], { key: 'ArrowDown', altKey: true });
    fixture.detectChanges();
    expect(fixture.componentInstance.reorders).toEqual([{ id: 'a', fromIndex: 0, toIndex: 1, parentId: null }]);
    expect(texts()).toEqual(['Build', 'Write spec', 'Outline', 'Review', 'Ship']);
    // Inside the subtasks only the subtasks move.
    key(host.querySelector('ul ul li')!, { key: 'ArrowDown', altKey: true });
    fixture.detectChanges();
    expect(fixture.componentInstance.reorders[1]).toEqual({ id: 'a1', fromIndex: 0, toIndex: 1, parentId: 'a' });
    expect(texts()).toEqual(['Build', 'Write spec', 'Review', 'Outline', 'Ship']);
  });

  it('has no add field or actions when it is not editable, and ignores a double-click', () => {
    const { fixture, host } = render();
    fixture.componentInstance.editable.set(false);
    fixture.detectChanges();
    expect(host.querySelector('form')).toBeNull();
    expect(host.querySelector('.ox-checklist-actions')).toBeNull();
    expect(host.querySelector('.ox-checklist-grip')).toBeNull();
    key(host.querySelectorAll('li')[0], { key: 'ArrowDown', altKey: true });
    expect(fixture.componentInstance.reorders).toEqual([]);
    host.querySelector('.ox-checklist-text')!.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    fixture.detectChanges();
    expect(host.querySelector('input.ox-checklist-rename')).toBeNull();
  });

  it('replaces only the part a slot draws; the checkbox, grip and actions stay', () => {
    const fixture = TestBed.createComponent(Slots);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect([...host.querySelectorAll('.mine')].map((e) => e.textContent)).toEqual(['Write spec', 'Outline', 'Review', 'Build', 'Ship']);
    expect(host.querySelector('.ox-checklist-text')).toBeNull();
    // The line under the text: the slot draws it, so the default due mark is gone and the line takes no room elsewhere.
    expect([...host.querySelectorAll('.meta')].map((e) => e.textContent)).toEqual(['Due today!']);
    expect(host.querySelector('.ox-checklist-due')).toBeNull();
    expect(host.querySelectorAll('.ox-checklist-grip')).toHaveLength(5);
    expect(host.querySelectorAll('.ox-checklist-actions')).toHaveLength(5);
    // A label in the slot ticks the item's checkbox.
    host.querySelectorAll<HTMLElement>('.lab')[3].click();
    expect(fixture.componentInstance.toggles).toEqual([{ id: 'b', done: true }]);
    // And the slot can open the rename field.
    host.querySelectorAll('.mine')[3].dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    fixture.detectChanges();
    expect(host.querySelector('input.ox-checklist-rename')).not.toBeNull();
  });

  it('passes attributes to its elements and takes its words from the translation', () => {
    const fixture = TestBed.createComponent(OxChecklist);
    fixture.componentRef.setInput('items', ITEMS);
    fixture.componentRef.setInput('pt', { root: { 'data-x': 'y' }, row: { 'data-row': 'z' } });
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.getAttribute('data-x')).toBe('y');
    expect(host.querySelector('.ox-checklist-row')?.getAttribute('data-row')).toBe('z');
    TestBed.inject(Optimus).setTranslation({ oxChecklistProgress: '{done} van {total} klaar', aria: { oxChecklistLabel: 'Checklijst' } } as never);
    TestBed.tick();
    fixture.detectChanges();
    expect(host.querySelector('.ox-checklist-progress-text')?.textContent).toBe('2 van 5 klaar');
    expect(host.querySelector('ul')?.getAttribute('aria-label')).toBe('Checklijst');
    fixture.componentRef.setInput('items', []);
    fixture.detectChanges();
    expect(host.querySelector('.ox-checklist-empty')?.textContent).toBe('Nothing on this checklist yet.');
  });
});
