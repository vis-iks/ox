import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { OxCheckboxMatrix, OxCheckboxMatrixColumn, OxCheckboxMatrixGroup, OxCheckboxMatrixLock, OxCheckboxMatrixRow } from './checkbox-matrix';
import { type CheckboxMatrixChange, checkboxMatrixKey, columnCounts, groupChanges, groupRows, groupState } from './checkbox-matrix-model';

const ROWS = [
  { id: 'r', label: 'Read', group: 'Files' },
  { id: 'w', label: 'Write', hint: 'Changes files', group: 'Files' },
  { id: 'x', label: 'Run' },
];
const COLUMNS = [
  { id: 'a', label: 'Admins' },
  { id: 'b', label: 'Guests', hint: 'Visitors' },
];
const key = checkboxMatrixKey;

describe('checkbox matrix model', () => {
  it('groups rows in the order they first appear and counts per column', () => {
    expect(groupRows(ROWS).map((g) => [g.name, g.rows.length])).toEqual([['Files', 2], [null, 1]]);
    expect([...columnCounts(ROWS, COLUMNS, new Set([key('r', 'a'), key('x', 'a')]))]).toEqual([['a', 2], ['b', 0]]);
  });

  it('says how much of a group is ticked and what ticking it changes', () => {
    const [files] = groupRows(ROWS);
    expect(groupState(files, 'a', new Set())).toBe('none');
    expect(groupState(files, 'a', new Set([key('r', 'a')]))).toBe('some');
    expect(groupState(files, 'a', new Set([key('r', 'a'), key('w', 'a')]))).toBe('all');
    expect(groupChanges(files, 'a', true, new Set([key('r', 'a')]), new Map())).toEqual([{ rowId: 'w', columnId: 'a', checked: true }]);
    expect(groupChanges(files, 'a', true, new Set(), new Map([[key('w', 'a'), 'fixed']]))).toEqual([{ rowId: 'r', columnId: 'a', checked: true }]);
  });
});

@Component({
  imports: [OxCheckboxMatrix, OxCheckboxMatrixRow, OxCheckboxMatrixColumn, OxCheckboxMatrixGroup, OxCheckboxMatrixLock],
  template: `
    <ox-checkbox-matrix [rows]="rows" [columns]="columns" [checked]="checked" [locked]="locked">
      <ng-template oxCheckboxMatrixRow let-row let-group="group"><b class="row">{{ group }}/{{ row.label }}</b></ng-template>
      <ng-template oxCheckboxMatrixColumn let-column let-count="count" let-summary="summary"><i class="col">{{ column.label }} {{ count }} {{ summary }}</i></ng-template>
      <ng-template oxCheckboxMatrixGroup let-name><u class="group">{{ name }}!</u></ng-template>
      <ng-template oxCheckboxMatrixLock let-reason><s class="lock">{{ reason }}</s></ng-template>
    </ox-checkbox-matrix>
  `,
})
class Slots {
  readonly rows = ROWS;
  readonly columns = COLUMNS;
  readonly checked = new Set([key('r', 'a')]);
  readonly locked = new Map([[key('x', 'b'), 'Built in']]);
}

@Component({ imports: [OxCheckboxMatrix], template: `<ox-checkbox-matrix [rows]="rows" [columns]="columns" [checked]="checked()" [locked]="locked" (onChange)="log($event)" />` })
class Changing {
  readonly rows = ROWS;
  readonly columns = COLUMNS;
  readonly checked = signal(new Set([key('r', 'a')]));
  readonly locked = new Map([[key('w', 'a'), 'Built in']]);
  readonly changes: (readonly CheckboxMatrixChange[])[] = [];
  log(changes: readonly CheckboxMatrixChange[]): void {
    this.changes.push(changes);
  }
}

describe('OxCheckboxMatrix', () => {
  beforeEach(() => TestBed.resetTestingModule());

  function render(inputs: Record<string, unknown> = {}) {
    const fixture = TestBed.createComponent(OxCheckboxMatrix);
    for (const [name, value] of Object.entries({ rows: ROWS, columns: COLUMNS, checked: new Set([key('r', 'a')]), ...inputs })) fixture.componentRef.setInput(name, value);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('draws groups with their own checkboxes, counts per column and a name for every box', () => {
    const host = render({ pt: { root: { 'data-x': 'y' } } });
    expect(host.getAttribute('data-x')).toBe('y');
    expect(host.querySelector('table')?.getAttribute('aria-label')).toBe('Checkbox matrix');
    expect([...host.querySelectorAll('thead .ox-checkbox-matrix-hint')].map((e) => e.textContent)).toEqual(['1 of 3', 'Visitors']);
    expect(host.querySelectorAll('tbody tr')).toHaveLength(4);
    const names = [...host.querySelectorAll('input[type="checkbox"]')].map((e) => e.getAttribute('aria-label'));
    expect(names[0]).toBe('All of Files for Admins');
    expect(names).toContain('Guests: Run');
    expect(host.querySelector('.ox-checkbox-matrix-row-grouped')?.textContent).toContain('Read');
    expect(host.querySelectorAll('.ox-checkbox-matrix-cell-checked')).toHaveLength(1);
  });

  it('reports one cell, and a whole group without its locked cells', () => {
    const fixture = TestBed.createComponent(Changing);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const boxes = () => [...host.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')];
    expect(host.querySelector('[data-p-indeterminate], .p-checkbox-icon')).toBeTruthy();
    boxes()[0].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.changes).toEqual([]);
    boxes()[1].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.changes.at(-1)).toEqual([
      { rowId: 'r', columnId: 'b', checked: true },
      { rowId: 'w', columnId: 'b', checked: true },
    ]);
    boxes()[7].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.changes.at(-1)).toEqual([{ rowId: 'x', columnId: 'b', checked: true }]);
  });

  it('disables locked cells and shows why', () => {
    const fixture = TestBed.createComponent(Changing);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const locked = host.querySelector<HTMLInputElement>('input[aria-label="Admins: Write (Built in)"]');
    expect(locked?.disabled).toBe(true);
    expect(host.querySelector('[role="img"]')?.getAttribute('aria-label')).toBe('Built in');
  });

  it('readonly takes every box away', () => {
    const host = render({ readonly: true });
    expect([...host.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')].every((box) => box.disabled)).toBe(true);
  });

  it('draws the row, column, group and lock you give it and keeps the boxes', () => {
    const fixture = TestBed.createComponent(Slots);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect([...host.querySelectorAll('.row')].map((e) => e.textContent)).toEqual(['Files/Read', 'Files/Write', '/Run']);
    expect([...host.querySelectorAll('.col')].map((e) => e.textContent)).toEqual(['Admins 1 1 of 3', 'Guests 0 Visitors']);
    expect(host.querySelector('.group')?.textContent).toBe('Files!');
    expect(host.querySelector('.lock')?.textContent).toBe('Built in');
    expect(host.querySelector('.ox-checkbox-matrix-lock')).toBeNull();
    expect(host.querySelectorAll('input[type="checkbox"]')).toHaveLength(8);
  });

  it('takes its words from the translation, also when it changes', () => {
    const host = render({ rows: [] });
    expect(host.querySelector('.ox-checkbox-matrix-empty')?.textContent).toBe('Nothing to show.');
    TestBed.inject(Optimus).setTranslation({ oxCheckboxMatrixEmpty: 'Niets.', aria: { oxCheckboxMatrixLabel: 'Matrix' } } as never);
    TestBed.tick();
    expect(host.querySelector('.ox-checkbox-matrix-empty')?.textContent).toBe('Niets.');
    expect(host.querySelector('table')?.getAttribute('aria-label')).toBe('Matrix');
  });
});
