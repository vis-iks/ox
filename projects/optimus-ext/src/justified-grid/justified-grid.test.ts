import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { JUSTIFIED_GRID_TRANSLATION_KEYS, OxJustifiedGrid } from './justified-grid';
import { type JustifiedItem, entriesBetween, idRange, justifiedLayout, tileAcross } from './justified-layout';

const DAY = 86_400_000;
const at = (y: number, m: number, d: number, h = 12): number => new Date(y, m - 1, d, h).getTime();
const item = (id: string, width: number, height: number, time: number): JustifiedItem => ({ id, width, height, at: time });

describe('justifiedLayout', () => {
  it('fills full rows to the width exactly and leaves the last row at the target height', () => {
    const items = Array.from({ length: 10 }, (_, i) => item(`i${i}`, 4, 3, at(2026, 10, 1)));
    const layout = justifiedLayout(items, 1000, { groupBy: 'none', rowHeight: 200, gap: 4 });
    const firstRow = layout.tiles.filter((tile) => tile.row === 0);
    const last = firstRow[firstRow.length - 1];
    expect(last.x + last.width).toBeCloseTo(1000, 5);
    expect(firstRow[0].height).toBeLessThanOrEqual(200);
    const lastRow = layout.tiles.filter((tile) => tile.row === layout.rows.length - 1);
    expect(lastRow[0].height).toBeLessThanOrEqual(200);
    expect(layout.tiles).toHaveLength(10);
  });

  it('groups by month and day with a heading each, newest first as given', () => {
    const items = [item('a', 3, 2, at(2026, 10, 23)), item('b', 3, 2, at(2026, 10, 23)), item('c', 3, 2, at(2026, 10, 20)), item('d', 2, 3, at(2026, 9, 2))];
    const layout = justifiedLayout(items, 800);
    expect(layout.headers.map((h) => `${h.kind}:${h.key}`)).toEqual(['month:2026-10', 'day:2026-10-23', 'day:2026-10-20', 'month:2026-09', 'day:2026-09-02']);
    expect(layout.months.map((m) => [m.key, m.count])).toEqual([
      ['2026-10', 3],
      ['2026-09', 1],
    ]);
    expect(layout.headers[1]).toMatchObject({ from: 0, to: 2 });
  });

  it('lays out three thousand items quickly, and finds what is in view', () => {
    const start = at(2026, 10, 23);
    const items = Array.from({ length: 3000 }, (_, i) => item(`i${i}`, i % 5 === 0 ? 3 : 4, i % 7 === 0 ? 4 : 3, start - Math.floor(i / 6) * DAY));
    const t0 = performance.now();
    const layout = justifiedLayout(items, 1200);
    expect(performance.now() - t0).toBeLessThan(200);
    expect(layout.tiles).toHaveLength(3000);
    const seen = entriesBetween(layout.tiles, 5000, 6000);
    expect(seen.length).toBeGreaterThan(0);
    expect(seen.every((tile) => tile.y + tile.height >= 5000 && tile.y <= 6000)).toBe(true);
  });

  it('moves up and down to the nearest tile of the next row', () => {
    const items = Array.from({ length: 8 }, (_, i) => item(`i${i}`, 1, 1, at(2026, 10, 1)));
    const layout = justifiedLayout(items, 400, { groupBy: 'none', rowHeight: 100, gap: 0 });
    expect(tileAcross(layout, 0, 1)).toBe(4);
    expect(tileAcross(layout, 5, -1)).toBe(1);
    expect(tileAcross(layout, 1, -1)).toBe(1);
  });

  it('selects a range either way', () => {
    expect(idRange(['a', 'b', 'c', 'd'], 3, 1)).toEqual(['b', 'c', 'd']);
  });
});

@Component({
  selector: 'ox-test-host',
  imports: [OxJustifiedGrid],
  template: `
    <ox-justified-grid
      [items]="items()"
      [groupBy]="groupBy()"
      [rowHeight]="100"
      [gap]="0"
      [locale]="'en'"
      [now]="now"
      [emptyText]="'Nothing here'"
      [(selectedIds)]="selected"
      [hrefFor]="href"
      [pt]="pt()"
      (open)="opened.push($event.id)"
      style="display: block; width: 800px; height: 300px"
    >
      <ng-template #tile let-item let-index="index" let-selected="selected"><b class="probe">{{ item.id }}:{{ index }}:{{ selected }}</b></ng-template>
    </ox-justified-grid>
  `,
})
class TestHost {
  readonly items = signal<readonly JustifiedItem[]>([]);
  readonly groupBy = signal<'day' | 'month' | 'none'>('day');
  readonly selected = signal<readonly string[]>([]);
  readonly pt = signal<Record<string, unknown> | undefined>(undefined);
  readonly opened: string[] = [];
  readonly now = at(2026, 10, 23);
  readonly href = (item: JustifiedItem): string => `/photo/${item.id}`;
}

const photos = (count: number, time = at(2026, 10, 23)): JustifiedItem[] => Array.from({ length: count }, (_, i) => item(`p${i}`, 4, 3, time - Math.floor(i / 4) * DAY));

async function setup(items: readonly JustifiedItem[], groupBy: 'day' | 'month' | 'none' = 'day'): Promise<{ fixture: ComponentFixture<TestHost>; host: HTMLElement; grid: HTMLElement }> {
  const fixture = TestBed.createComponent(TestHost);
  fixture.componentInstance.items.set(items);
  fixture.componentInstance.groupBy.set(groupBy);
  fixture.detectChanges();
  await new Promise((resolve) => setTimeout(resolve, 50));
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  return { fixture, host, grid: host.querySelector('ox-justified-grid') as HTMLElement };
}

const key = (grid: HTMLElement, init: KeyboardEventInit): void => {
  grid.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }));
};

describe('OxJustifiedGrid', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('is a multi-select listbox of option links, with the template drawn in each tile', async () => {
    const { grid } = await setup(photos(8));
    expect(grid.getAttribute('role')).toBe('listbox');
    expect(grid.getAttribute('aria-multiselectable')).toBe('true');
    expect(grid.classList).toContain('ox-justified-grid');
    const tiles = grid.querySelectorAll<HTMLAnchorElement>('a.ox-justified-grid-tile');
    expect(tiles.length).toBe(8);
    expect(tiles[0].getAttribute('role')).toBe('option');
    expect(tiles[0].getAttribute('href')).toBe('/photo/p0');
    expect(tiles[0].querySelector('.probe')?.textContent).toBe('p0:0:false');
  });

  it('draws only the tiles near the viewport', async () => {
    const { grid } = await setup(photos(3000), 'none');
    const count = grid.querySelectorAll('a.ox-justified-grid-tile').length;
    expect(count).toBeGreaterThan(0);
    expect(count).toBeLessThan(300);
  });

  it('has a heading per day, with Today and Yesterday in words and the check named', async () => {
    const now = at(2026, 10, 23);
    const items = [item('a', 4, 3, now), item('b', 4, 3, now - DAY), item('c', 4, 3, now - 5 * DAY)];
    const { grid } = await setup(items);
    const labels = [...grid.querySelectorAll('.ox-justified-grid-header-day .ox-justified-grid-header-label')].map((e) => e.textContent);
    expect(labels[0]).toBe('Today');
    expect(labels[1]).toBe('Yesterday');
    expect(labels[2]).toContain('Oct');
    expect(grid.querySelector('.ox-justified-grid-header-month')?.textContent).toContain('October 2026');
    expect(grid.querySelector('.ox-justified-grid-header-day .ox-justified-grid-check-group')?.getAttribute('aria-label')).toBe('Select everything of Today');
  });

  it('shows the empty text when there are no items', async () => {
    const { grid } = await setup([]);
    expect(grid.querySelector('.ox-justified-grid-empty')?.textContent).toBe('Nothing here');
  });

  it('opens an item on click and on Enter, and selects with Space, Ctrl+A and Escape', async () => {
    const { fixture, grid } = await setup(photos(6), 'none');
    const host = fixture.componentInstance;
    grid.querySelector<HTMLElement>('[data-index="1"]')?.click();
    expect(host.opened).toEqual(['p1']);

    key(grid, { key: 'Enter' });
    expect(host.opened).toEqual(['p1', 'p1']);

    key(grid, { key: ' ' });
    fixture.detectChanges();
    expect(host.selected()).toEqual(['p1']);
    expect(grid.querySelector('[data-index="1"]')?.getAttribute('aria-selected')).toBe('true');
    expect(grid.querySelector('[data-index="1"]')?.classList).toContain('ox-justified-grid-tile-selected');

    // While something is selected a click toggles instead of opening.
    grid.querySelector<HTMLElement>('[data-index="2"]')?.click();
    expect(host.selected()).toEqual(['p1', 'p2']);
    expect(host.opened).toHaveLength(2);

    key(grid, { key: 'a', ctrlKey: true });
    expect(host.selected()).toHaveLength(6);
    key(grid, { key: 'Escape' });
    expect(host.selected()).toEqual([]);
  });

  it('selects a range with Shift-click and a whole day with its heading check', async () => {
    const { fixture, grid } = await setup(photos(8));
    const host = fixture.componentInstance;
    grid.querySelector<HTMLElement>('[data-index="0"] .ox-justified-grid-check')?.click();
    grid.querySelector<HTMLElement>('[data-index="2"] .ox-justified-grid-check')?.dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: true }));
    expect(host.selected()).toEqual(['p0', 'p1', 'p2']);

    host.selected.set([]);
    fixture.detectChanges();
    grid.querySelector<HTMLElement>('.ox-justified-grid-header-day .ox-justified-grid-check-group')?.click();
    expect(host.selected()).toEqual(['p0', 'p1', 'p2', 'p3']);
  });

  it('moves the active tile with the arrow keys', async () => {
    const { fixture, grid } = await setup(photos(6), 'none');
    key(grid, { key: 'ArrowRight' });
    fixture.detectChanges();
    expect(grid.querySelector('[data-index="1"]')?.getAttribute('tabindex')).toBe('0');
    key(grid, { key: 'End' });
    fixture.detectChanges();
    expect(grid.querySelector('[data-index="5"]')?.getAttribute('tabindex')).toBe('0');
    key(grid, { key: 'Home' });
    fixture.detectChanges();
    expect(grid.querySelector('[data-index="0"]')?.getAttribute('tabindex')).toBe('0');
  });

  it('carries its parts as classes and takes attributes through pt', async () => {
    const { fixture, grid } = await setup(photos(2), 'none');
    expect(grid.querySelector('.ox-justified-grid-content')).not.toBeNull();
    expect(grid.querySelector('.ox-justified-grid-picture')).not.toBeNull();

    fixture.componentInstance.pt.set({ tile: { 'data-test': 'tile' }, root: { 'data-root': 'yes' } });
    fixture.detectChanges();
    expect(grid.querySelector('a.ox-justified-grid-tile')?.getAttribute('data-test')).toBe('tile');
    expect(grid.getAttribute('data-root')).toBe('yes');
  });

  it("takes its texts from Optimus's translation, and follows a change", async () => {
    const config = TestBed.inject(Optimus);
    config.setTranslation({
      [JUSTIFIED_GRID_TRANSLATION_KEYS.today]: 'Vandaag',
      aria: { [JUSTIFIED_GRID_TRANSLATION_KEYS.selectGroup]: 'Alles van {group} selecteren' },
    } as never);
    const { fixture, grid } = await setup([item('a', 4, 3, at(2026, 10, 23))]);
    expect(grid.querySelector('.ox-justified-grid-header-day .ox-justified-grid-header-label')?.textContent).toBe('Vandaag');
    expect(grid.querySelector('.ox-justified-grid-header-day .ox-justified-grid-check-group')?.getAttribute('aria-label')).toBe('Alles van Vandaag selecteren');

    config.setTranslation({
      [JUSTIFIED_GRID_TRANSLATION_KEYS.today]: 'Heute',
      aria: { [JUSTIFIED_GRID_TRANSLATION_KEYS.selectGroup]: 'Alles von {group}' },
    } as never);
    fixture.detectChanges();
    expect(grid.querySelector('.ox-justified-grid-header-day .ox-justified-grid-header-label')?.textContent).toBe('Heute');
    expect(grid.querySelector('.ox-justified-grid-header-day .ox-justified-grid-check-group')?.getAttribute('aria-label')).toBe('Alles von Heute');
  });

  it('can be read by a neighbour before its inputs are bound', () => {
    const grid = TestBed.createComponent(OxJustifiedGrid).componentInstance;
    expect(grid.months()).toEqual([]);
    expect(grid.contentHeight()).toBeGreaterThanOrEqual(0);
  });
});
