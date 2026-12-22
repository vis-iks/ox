import { CdkDrag, CdkDropList } from '@angular/cdk/drag-drop';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { OxReorderList } from './reorder-list';
import { type ReorderMove, applyReorder } from './reorder-list-model';

interface Row {
  id: string;
  name: string;
}

@Component({
  imports: [CdkDropList, CdkDrag, OxReorderList],
  template: `
    <ul cdkDropList [oxReorderList]="ids()" (onReorder)="move($event)">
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
});
