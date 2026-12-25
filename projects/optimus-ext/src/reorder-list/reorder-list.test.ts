import { CdkDrag, type CdkDragDrop, CdkDropList, type DropListOrientation } from '@angular/cdk/drag-drop';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Optimus } from '@openng/optimus-ui/config';
import { OxReorderList } from './reorder-list';
import { type ReorderMove, applyReorder } from './reorder-list-model';

interface Row {
  id: string;
  name: string;
}

let orientation: DropListOrientation = 'vertical';

@Component({
  imports: [CdkDropList, CdkDrag, OxReorderList],
  template: `
    <ul cdkDropList [cdkDropListDisabled]="disabled()" [cdkDropListOrientation]="orientation" [oxReorderList]="ids()" (onReorder)="move($event)">
      @for (row of rows(); track row.id) {
        <li cdkDrag tabindex="0" [attr.data-reorder-label]="row.name">
          {{ row.name }} <button type="button" [attr.aria-label]="more"></button>
        </li>
      }
    </ul>
  `,
})
class Host {
  readonly rows = signal<Row[]>([
    { id: 'a', name: 'Pasta' },
    { id: 'b', name: 'Sauce' },
    { id: 'c', name: 'Cheese' },
  ]);
  readonly orientation = orientation;
  readonly disabled = signal(false);
  readonly more = 'more';
  readonly ids = () => this.rows().map((row) => row.id);
  readonly moves: ReorderMove[] = [];
  move(move: ReorderMove): void {
    this.moves.push(move);
    this.rows.update((rows) => applyReorder(rows, move));
  }
}

async function stable(fixture: { whenStable(): Promise<unknown>; detectChanges(): void }): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

const items = (host: HTMLElement) => [...host.querySelectorAll<HTMLElement>('li')];
const key = (el: Element, init: KeyboardEventInit) => el.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }));
const said = (host: HTMLElement) => host.querySelector('[role="status"]')?.textContent?.trim();
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('OxReorderList', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('moves the focused item with Alt+ArrowDown, keeps focus on it and announces the place', async () => {
    const fixture = TestBed.createComponent(Host);
    await stable(fixture);
    const host = fixture.nativeElement as HTMLElement;
    items(host)[0].focus();
    expect(key(items(host)[0], { key: 'ArrowDown', altKey: true })).toBe(false);
    await stable(fixture);
    expect(fixture.componentInstance.moves).toEqual([{ id: 'a', fromIndex: 0, toIndex: 1 }]);
    expect(items(host).map((li) => li.dataset['reorderLabel'])).toEqual(['Sauce', 'Pasta', 'Cheese']);
    expect(document.activeElement).toBe(items(host)[1]);
    await wait(80);
    expect(said(host)).toBe('Pasta moved to place 2 of 3');
  });

  it('works from a control inside the item, and moves to the ends with Alt+End', async () => {
    const fixture = TestBed.createComponent(Host);
    await stable(fixture);
    const host = fixture.nativeElement as HTMLElement;
    key(items(host)[0].querySelector('button')!, { key: 'End', altKey: true });
    await stable(fixture);
    expect(fixture.componentInstance.moves).toEqual([{ id: 'a', fromIndex: 0, toIndex: 2 }]);
  });

  it('leaves a disabled list as it is', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.disabled.set(true);
    await stable(fixture);
    const first = items(fixture.nativeElement as HTMLElement)[0];
    expect(key(first, { key: 'ArrowDown', altKey: true })).toBe(true);
    expect(fixture.componentInstance.moves).toEqual([]);
  });

  it.each([
    ['vertical', [0, 60]],
    ['horizontal', [40, 0]],
    ['mixed', [40, 60]],
  ] as const)('drags along a %s list', async (direction, moved) => {
    orientation = direction;
    const fixture = TestBed.createComponent(Host);
    await stable(fixture);
    const item = items(fixture.nativeElement as HTMLElement)[0];
    const { left, top } = item.getBoundingClientRect();
    const mouse = (type: string, target: EventTarget, x: number, y: number) => target.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, buttons: 1, detail: 1, clientX: left + 5 + x, clientY: top + 5 + y }));
    mouse('mousedown', item, 0, 0);
    // The first move passes the CDK's threshold, the second is the drag.
    mouse('mousemove', document, 10, 10);
    mouse('mousemove', document, 40, 60);
    await wait(50);
    const preview = document.querySelector<HTMLElement>('.cdk-drag-preview')?.getBoundingClientRect();
    expect([Math.round((preview?.left ?? NaN) - left), Math.round((preview?.top ?? NaN) - top)]).toEqual(moved);
    mouse('mouseup', document, 40, 60);
    await wait(50);
    orientation = 'vertical';
  });

  it('ignores plain arrows, other modifiers and the edges', async () => {
    const fixture = TestBed.createComponent(Host);
    await stable(fixture);
    const host = fixture.nativeElement as HTMLElement;
    key(items(host)[0], { key: 'ArrowDown' });
    key(items(host)[0], { key: 'ArrowDown', altKey: true, ctrlKey: true });
    expect(key(items(host)[0], { key: 'ArrowUp', altKey: true })).toBe(true);
    expect(fixture.componentInstance.moves).toEqual([]);
  });

  it('reads its text from Optimus translation.aria, with {label}, {position} and {count}', async () => {
    const fixture = TestBed.createComponent(Host);
    TestBed.inject(Optimus).setTranslation({ aria: { oxReorderListMoved: '{label} staat nu {position}/{count}' } } as never);
    await stable(fixture);
    const host = fixture.nativeElement as HTMLElement;
    key(items(host)[1], { key: 'ArrowUp', altKey: true });
    await stable(fixture);
    await wait(80);
    expect(said(host)).toBe('Sauce staat nu 1/3');
  });

  it('says nothing about an item that comes from another list', async () => {
    const fixture = TestBed.createComponent(Host);
    await stable(fixture);
    const list = fixture.debugElement.query(By.directive(CdkDropList)).injector.get(CdkDropList);
    const drop = (previousContainer: unknown) => list.dropped.emit({ previousIndex: 0, currentIndex: 2, container: list, previousContainer } as CdkDragDrop<unknown>);
    drop({});
    expect(fixture.componentInstance.moves).toEqual([]);
    drop(list);
    expect(fixture.componentInstance.moves).toEqual([{ id: 'a', fromIndex: 0, toIndex: 2 }]);
  });
});
