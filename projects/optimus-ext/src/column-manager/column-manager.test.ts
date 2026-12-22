import { CdkDropList } from '@angular/cdk/drag-drop';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { OxColumnManager } from './column-manager';
import { type ColumnManagerChange, type ColumnManagerItem, canHide, moveColumnItem, toggleColumn, visibleCount } from './column-manager-model';

const COLUMNS: ColumnManagerItem[] = [
  { id: 'a', label: 'Alpha', visible: true, locked: true },
  { id: 'b', label: 'Beta', visible: true },
  { id: 'c', label: 'Gamma', visible: false },
];

describe('column manager model', () => {
  it('toggles and moves a copy', () => {
    expect(toggleColumn(COLUMNS, 'c', true).map((column) => column.visible)).toEqual([true, true, true]);
    expect(moveColumnItem(COLUMNS, 'a', 2).map((column) => column.id)).toEqual(['b', 'c', 'a']);
    expect(moveColumnItem(COLUMNS, 'zz', 0).map((column) => column.id)).toEqual(['a', 'b', 'c']);
    expect(COLUMNS.map((column) => column.id)).toEqual(['a', 'b', 'c']);
  });

  it('never hides a locked column or the last one shown', () => {
    expect(visibleCount(COLUMNS)).toBe(2);
    expect([canHide(COLUMNS, COLUMNS[0]), canHide(COLUMNS, COLUMNS[1]), canHide(COLUMNS, COLUMNS[2])]).toEqual([false, true, true]);
    const only = [{ id: 'a', label: 'A', visible: false }, { id: 'b', label: 'B', visible: true }];
    expect([canHide(only, only[0]), canHide(only, only[1])]).toEqual([true, false]);
  });
});

@Component({
  imports: [OxColumnManager],
  template: `<ox-column-manager [columns]="columns()" (onChange)="changes.push($event); columns.set($event.columns)" (onReset)="resets = resets + 1" />`,
})
class Host {
  readonly columns = signal<readonly ColumnManagerItem[]>(COLUMNS);
  readonly changes: ColumnManagerChange[] = [];
  resets = 0;
}

describe('OxColumnManager', () => {
  const setup = async () => {
    const fixture = TestBed.createComponent(Host);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const rows = () => [...root.querySelectorAll<HTMLElement>('li')];
    const order = () => rows().map((row) => row.querySelector('label')!.textContent!.trim());
    return { fixture, host: fixture.componentInstance, root, rows, order };
  };

  it('lists the columns in order, named, with their checkboxes', async () => {
    const { root, rows, order } = await setup();
    expect(root.querySelector('ul')!.getAttribute('aria-label')).toBe('Show, hide and order columns');
    expect(order()).toEqual(['Alpha', 'Beta', 'Gamma']);
    expect(rows().map((row) => row.querySelector<HTMLInputElement>('input[type="checkbox"]')!.checked)).toEqual([true, true, false]);
    expect(rows()[0].querySelector<HTMLInputElement>('input')!.disabled).toBe(true);
    expect(rows()[1].querySelector<HTMLInputElement>('input')!.disabled).toBe(false);
    expect(rows()[0].querySelector('label')!.getAttribute('for')).toBe(rows()[0].querySelector('input')!.id);
  });

  it('reports a column shown, and refuses to hide the last one', async () => {
    const { fixture, host, rows } = await setup();
    rows()[2].querySelector<HTMLInputElement>('input')!.click();
    await fixture.whenStable();
    expect(host.changes.map((change) => [change.kind, change.id])).toEqual([['toggle', 'c']]);
    expect(host.columns().map((column) => column.visible)).toEqual([true, true, true]);
    host.columns.set([{ id: 'a', label: 'Alpha', visible: false }, { id: 'b', label: 'Beta', visible: true }]);
    await fixture.whenStable();
    expect(rows()[1].querySelector<HTMLInputElement>('input')!.disabled).toBe(true);
  });

  it('moves a column with its buttons, named after it, the first and last having no way further', async () => {
    const { fixture, host, rows, order } = await setup();
    const buttons = (row: HTMLElement) => [...row.querySelectorAll<HTMLButtonElement>('button')];
    expect(buttons(rows()[1]).map((button) => button.getAttribute('aria-label'))).toEqual(['Move Beta up', 'Move Beta down']);
    expect(buttons(rows()[0])[0].disabled).toBe(true);
    expect(buttons(rows()[2])[1].disabled).toBe(true);
    buttons(rows()[1])[1].click();
    await fixture.whenStable();
    expect(host.changes[0]).toMatchObject({ kind: 'move', id: 'b', fromIndex: 1, toIndex: 2 });
    expect(order()).toEqual(['Alpha', 'Gamma', 'Beta']);
    expect(document.activeElement).toBe(buttons(rows()[2])[0]);
  });

  it('moves with Alt+Arrow and says so', async () => {
    const { fixture, host, root, rows, order } = await setup();
    rows()[1].querySelector<HTMLInputElement>('input')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', altKey: true, bubbles: true, cancelable: true }));
    await fixture.whenStable();
    expect(host.changes[0]).toMatchObject({ kind: 'move', id: 'b', fromIndex: 1, toIndex: 0 });
    expect(order()).toEqual(['Beta', 'Alpha', 'Gamma']);
    await new Promise((resolve) => setTimeout(resolve, 120));
    expect(root.querySelector('[role="status"]')!.textContent).toBe('Beta moved to place 1 of 3');
  });

  it('reports a drop of the handle as a move', async () => {
    const { fixture, host, rows } = await setup();
    const list = fixture.debugElement.query(By.directive(CdkDropList)).injector.get(CdkDropList);
    list.dropped.emit({ previousIndex: 0, currentIndex: 2 } as never);
    await fixture.whenStable();
    expect(host.changes[0]).toMatchObject({ kind: 'move', id: 'a', fromIndex: 0, toIndex: 2 });
    expect(rows()).toHaveLength(3);
  });

  it('resets on the button', async () => {
    const { fixture, host, root } = await setup();
    [...root.querySelectorAll<HTMLButtonElement>('button')].find((button) => button.textContent!.includes('Reset columns'))!.click();
    await fixture.whenStable();
    expect(host.resets).toBe(1);
  });
});
