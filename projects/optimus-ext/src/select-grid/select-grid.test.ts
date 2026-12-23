import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus, provideOptimus } from '@openng/optimus-ui/config';
import Aura from '@openng/optimus-ui-themes/aura';
import { OxSelectGrid, OxSelectGridThumb, OxSelectGridTile } from './select-grid';
import { type SelectGridItem, type SelectGridState, clickChange, gridColumns, keyChange, moveInGrid, rangeBetween, toggleId } from './select-grid-model';

const IDS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'];
const STATE: SelectGridState = { ids: IDS, selected: [], anchor: 0, columns: 3 };

describe('select grid model', () => {
  it('fits as many columns as the width allows, at least one', () => {
    expect(gridColumns(500, 144, 8)).toBe(3);
    expect(gridColumns(100, 144, 8)).toBe(1);
    expect(gridColumns(0, 144, 8)).toBe(1);
  });

  it('moves by one sideways and a row up or down, stopping at the edges', () => {
    expect(moveInGrid(0, 'ArrowRight', 3, 9)).toBe(1);
    expect(moveInGrid(0, 'ArrowLeft', 3, 9)).toBe(0);
    expect(moveInGrid(1, 'ArrowDown', 3, 9)).toBe(4);
    expect(moveInGrid(7, 'ArrowDown', 3, 9)).toBe(7);
    expect(moveInGrid(4, 'ArrowUp', 3, 9)).toBe(1);
  });

  it('goes to the row ends with Home and End and the grid ends with Ctrl, and ignores other keys and empty grids', () => {
    expect(moveInGrid(4, 'Home', 3, 9)).toBe(3);
    expect(moveInGrid(4, 'End', 3, 9)).toBe(5);
    expect(moveInGrid(4, 'End', 3, 5)).toBe(4);
    expect(moveInGrid(4, 'Home', 3, 9, true)).toBe(0);
    expect(moveInGrid(1, 'End', 3, 9, true)).toBe(8);
    expect(moveInGrid(0, 'a', 3, 9)).toBeNull();
    expect(moveInGrid(0, 'ArrowRight', 3, 0)).toBeNull();
  });

  it('takes a range in either direction and toggles an id', () => {
    expect(rangeBetween(['a', 'b', 'c', 'd'], 3, 1)).toEqual(['b', 'c', 'd']);
    expect(toggleId(['a'], 'b')).toEqual(['a', 'b']);
    expect(toggleId(['a', 'b'], 'a')).toEqual(['b']);
  });

  it('selects by click: one, a toggle with Ctrl, a range with Shift from the anchor', () => {
    expect(clickChange(STATE, 2, false, false)).toEqual({ active: 2, anchor: 2, selected: ['c'] });
    expect(clickChange({ ...STATE, selected: ['a'] }, 2, false, true)).toEqual({ active: 2, anchor: 2, selected: ['a', 'c'] });
    expect(clickChange({ ...STATE, anchor: 1 }, 3, true, false)).toEqual({ active: 3, selected: ['b', 'c', 'd'] });
  });

  it('turns keys into changes, or null for a key that is not the grid\'s', () => {
    expect(keyChange(STATE, 1, ' ', false, false)).toEqual({ anchor: 1, selected: ['b'] });
    expect(keyChange({ ...STATE, anchor: 0 }, 2, ' ', true, false)).toEqual({ selected: ['a', 'b', 'c'] });
    expect(keyChange(STATE, 4, 'Enter', false, false)).toEqual({ open: 4 });
    expect(keyChange({ ...STATE, selected: ['a'] }, 4, 'Escape', false, false)).toEqual({ selected: [] });
    expect(keyChange(STATE, 4, 'Escape', false, false)).toBeNull();
    expect(keyChange(STATE, 4, 'A', false, true)?.selected).toEqual(IDS);
    expect(keyChange(STATE, 4, 'ArrowDown', false, false)).toEqual({ active: 7 });
    expect(keyChange(STATE, 4, 'x', false, false)).toBeNull();
  });
});

const ITEMS: readonly SelectGridItem[] = IDS.slice(0, 6).map((id) => ({ id, label: `Photo ${id}, 4 by 3`, title: `Photo ${id}`, caption: '4 × 3', data: { n: id } }));

@Component({
  imports: [OxSelectGrid, OxSelectGridTile, OxSelectGridThumb],
  template: `
    <div style="width: 500px">
      <ox-select-grid [items]="items" [minTileWidth]="144" [(selectedIds)]="selected" [currentId]="'b'" (onOpen)="opened.push($event.id)">
        @if (mode() === 'tile') {
          <ng-template oxSelectGridTile let-view><b class="own-tile">{{ view.item.title }} {{ view.selected }} {{ view.visible }}</b></ng-template>
        }
        @if (mode() === 'thumb') {
          <ng-template oxSelectGridThumb let-view><u class="own-thumb">{{ view.index }}</u></ng-template>
        }
      </ox-select-grid>
    </div>
  `,
})
class Host {
  items = ITEMS;
  readonly mode = signal<'none' | 'tile' | 'thumb'>('none');
  readonly selected = signal<readonly string[]>([]);
  opened: string[] = [];
}

describe('OxSelectGrid', () => {
  let fixture: ReturnType<typeof TestBed.createComponent<Host>>;
  let host: HTMLElement;
  const grid = (): HTMLElement => host.querySelector('ox-select-grid') as HTMLElement;
  const tile = (i: number): HTMLElement => host.querySelector(`[data-index="${i}"]`) as HTMLElement;
  const click = (i: number, init: MouseEventInit = {}): void => {
    tile(i).dispatchEvent(new MouseEvent('click', { bubbles: true, ...init }));
    fixture.detectChanges();
  };
  const key = (i: number, name: string, init: KeyboardEventInit = {}): KeyboardEvent => {
    const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...init });
    tile(i).dispatchEvent(event);
    fixture.detectChanges();
    return event;
  };

  beforeEach(async () => {
    TestBed.resetTestingModule();
    fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 60));
    fixture.detectChanges();
    host = fixture.nativeElement as HTMLElement;
  });

  it('is a multi-selectable listbox of named options with one tab stop', () => {
    expect(grid().getAttribute('role')).toBe('listbox');
    expect(grid().getAttribute('aria-multiselectable')).toBe('true');
    expect(grid().getAttribute('aria-label')).toBe('Items');
    expect(grid().style.gridTemplateColumns).toBe('repeat(3, minmax(0px, 1fr))');
    expect(host.querySelectorAll('[role=option]').length).toBe(6);
    expect(tile(0).getAttribute('aria-label')).toBe('Photo a, 4 by 3');
    expect([...host.querySelectorAll('[role=option]')].map((o) => (o as HTMLElement).tabIndex)).toEqual([0, -1, -1, -1, -1, -1]);
    expect(tile(1).classList).toContain('ox-select-grid-current');
    expect(tile(0).textContent).toContain('Photo a');
  });

  it('selects by click, Ctrl-click and Shift-click, and says so in aria-selected', () => {
    click(1);
    expect(fixture.componentInstance.selected()).toEqual(['b']);
    expect(tile(1).getAttribute('aria-selected')).toBe('true');
    click(3, { ctrlKey: true });
    expect(fixture.componentInstance.selected()).toEqual(['b', 'd']);
    click(4, { shiftKey: true });
    expect(fixture.componentInstance.selected()).toEqual(['d', 'e']);
    expect(tile(3).classList).toContain('ox-select-grid-selected');
  });

  it('moves the focus with the arrows, selects with Space, Ctrl+A and Escape, and opens with Enter and a double click', () => {
    key(0, 'ArrowRight');
    expect(document.activeElement).toBe(tile(1));
    expect(tile(1).tabIndex).toBe(0);
    key(1, 'ArrowDown');
    expect(document.activeElement).toBe(tile(4));
    expect(key(4, ' ').defaultPrevented).toBe(true);
    expect(fixture.componentInstance.selected()).toEqual(['e']);
    key(4, 'a', { ctrlKey: true });
    expect(fixture.componentInstance.selected().length).toBe(6);
    key(4, 'Escape');
    expect(fixture.componentInstance.selected()).toEqual([]);
    expect(key(4, 'Escape').defaultPrevented).toBe(false);
    key(4, 'Enter');
    tile(2).dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    expect(fixture.componentInstance.opened).toEqual(['e', 'c']);
  });

  it('draws only the thumbnail you give it, or the whole tile, and keeps the option, its name and the keys', () => {
    fixture.componentInstance.mode.set('thumb');
    fixture.detectChanges();
    expect(tile(2).querySelector('.ox-select-grid-thumb .own-thumb')?.textContent).toBe('2');
    expect(tile(2).textContent).toContain('Photo c');
    fixture.componentInstance.mode.set('tile');
    fixture.detectChanges();
    expect(tile(2).querySelector('.own-tile')?.textContent).toContain('Photo c false');
    expect(tile(2).querySelector('.ox-select-grid-thumb')).toBeNull();
    expect(tile(2).getAttribute('role')).toBe('option');
    expect(tile(2).getAttribute('aria-label')).toBe('Photo c, 4 by 3');
    click(2);
    expect(tile(2).getAttribute('aria-selected')).toBe('true');
    key(2, 'ArrowLeft');
    expect(document.activeElement).toBe(tile(1));
  });

  it('takes the list name from the translation', () => {
    TestBed.inject(Optimus).setTranslation({ aria: { oxSelectGridLabel: 'Foto\'s' } } as never);
    TestBed.tick();
    fixture.detectChanges();
    expect(grid().getAttribute('aria-label')).toBe('Foto\'s');
  });
});

describe('OxSelectGrid on a preset', () => {
  it('shows a selected tile by its picture drawn in, with no icon over it', async () => {
    TestBed.resetTestingModule().configureTestingModule({ providers: [provideOptimus({ theme: { preset: Aura } })] });
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const thumb = (i: number): HTMLElement => host.querySelector(`[data-index="${i}"] .ox-select-grid-thumb`) as HTMLElement;
    const before = thumb(1).getBoundingClientRect().width;
    fixture.componentInstance.selected.set(['b']);
    await fixture.whenStable();
    await Promise.all(thumb(1).getAnimations().map((animation) => animation.finished));
    expect(thumb(1).getBoundingClientRect().width).toBeLessThan(before);
    expect(thumb(0).getBoundingClientRect().width).toBeCloseTo(before);
    expect(host.querySelector('ox-select-grid i, ox-select-grid svg')).toBeNull();
  });
});
