import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { OxStatusCell, OxStatusHeader, OxStatusIcon, OxStatusMatrix } from './status-matrix';
import { type StatusMatrixCell, type StatusMatrixLegend, moveCell, statusCellKey } from './status-matrix-model';

const ROWS = [
  { id: 'api', label: 'API', hint: 'Team A' },
  { id: 'web', label: 'Web' },
];
const COLUMNS = [
  { id: 'up', label: 'Uptime' },
  { id: 'lat', label: 'Latency' },
];
const LEGEND: StatusMatrixLegend[] = [
  { id: 'ok', label: 'Fine', severity: 'success' },
  { id: 'bad', label: 'Broken', severity: 'danger' },
];
const CELLS = new Map<string, StatusMatrixCell>([
  [statusCellKey('api', 'up'), { status: 'ok', text: '99.9%', detail: 'Last 30 days' }],
  [statusCellKey('api', 'lat'), { status: 'bad', text: '900 ms', marked: true }],
  [statusCellKey('web', 'up'), { status: 'ok', text: '100%' }],
]);

describe('status matrix model', () => {
  it('moves along rows and columns and stops at the edges', () => {
    const at = { row: 1, column: 1 };
    expect(moveCell(at, 'ArrowRight', 3, 3)).toEqual({ row: 1, column: 2 });
    expect(moveCell({ row: 0, column: 0 }, 'ArrowUp', 3, 3)).toEqual({ row: 0, column: 0 });
    expect(moveCell(at, 'Home', 3, 3)).toEqual({ row: 1, column: 0 });
    expect(moveCell(at, 'End', 3, 3, true)).toEqual({ row: 2, column: 2 });
    expect(moveCell(at, 'a', 3, 3)).toBeNull();
  });
});

@Component({
  imports: [OxStatusMatrix, OxStatusCell, OxStatusHeader, OxStatusIcon],
  template: `
    <ox-status-matrix [rows]="rows" [columns]="columns" [cells]="cells" [legend]="legend" corner="Service">
      <ng-template oxStatusCell let-view><b class="mine">{{ view.status || '-' }}</b></ng-template>
      <ng-template oxStatusHeader let-axis let-kind="kind"><i class="head">{{ kind }}:{{ axis.label }}</i></ng-template>
      <ng-template oxStatusIcon let-severity let-legend="legend"><u class="glyph">{{ legend ? 'L' : 'C' }}{{ severity }}</u></ng-template>
    </ox-status-matrix>
  `,
})
class Slots {
  readonly rows = ROWS;
  readonly columns = COLUMNS;
  readonly cells = CELLS;
  readonly legend = LEGEND;
}

@Component({ imports: [OxStatusMatrix], template: `<ox-status-matrix [rows]="rows" [columns]="columns" [cells]="cells" [legend]="legend" [(selected)]="selected" (onSelect)="picks.push($event)" />` })
class Selecting {
  readonly rows = ROWS;
  readonly columns = COLUMNS;
  readonly cells = CELLS;
  readonly legend = LEGEND;
  readonly selected = signal<string | null>(null);
  readonly picks: unknown[] = [];
}

describe('OxStatusMatrix', () => {
  beforeEach(() => TestBed.resetTestingModule());

  function render(inputs: Record<string, unknown> = {}) {
    const fixture = TestBed.createComponent(OxStatusMatrix);
    for (const [name, value] of Object.entries({ rows: ROWS, columns: COLUMNS, cells: CELLS, legend: LEGEND, ...inputs })) fixture.componentRef.setInput(name, value);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('names every cell by row, column, status, value and detail, and says the status in the legend', () => {
    const host = render({ pt: { root: { 'data-x': 'y' } } });
    expect(host.getAttribute('data-x')).toBe('y');
    const buttons = [...host.querySelectorAll('button')];
    expect(buttons).toHaveLength(4);
    expect(buttons[0].getAttribute('aria-label')).toBe('API, Uptime, Fine, 99.9%, Last 30 days');
    expect(buttons[1].classList.contains('ox-status-matrix-cell-marked')).toBe(true);
    expect(buttons[3].getAttribute('aria-label')).toBe('Web, Latency');
    expect(buttons[3].classList.contains('ox-status-matrix-cell-empty')).toBe(true);
    expect(host.querySelector('table')?.getAttribute('aria-label')).toBe('Status matrix');
    expect([...host.querySelectorAll('li')].map((li) => li.textContent?.trim())).toEqual(['Fine', 'Broken']);
    expect(host.querySelector('.ox-status-matrix-icon')?.className).toContain('pi-check-circle');
  });

  it('has one tab stop and moves it with the arrow keys', async () => {
    const fixture = TestBed.createComponent(Selecting);
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const buttons = () => [...host.querySelectorAll<HTMLButtonElement>('button')];
    expect(buttons().map((b) => b.tabIndex)).toEqual([0, -1, -1, -1]);
    buttons()[0].focus();
    buttons()[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    await Promise.resolve();
    expect(document.activeElement).toBe(buttons()[1]);
    expect(buttons().map((b) => b.tabIndex)).toEqual([-1, 0, -1, -1]);
    buttons()[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'End', ctrlKey: true, bubbles: true, cancelable: true }));
    await Promise.resolve();
    expect(document.activeElement).toBe(buttons()[3]);
    host.remove();
  });

  it('selects a cell on click, two-way, and says so', () => {
    const fixture = TestBed.createComponent(Selecting);
    fixture.detectChanges();
    const buttons = [...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('button')];
    buttons[2].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.selected()).toBe(statusCellKey('web', 'up'));
    expect(fixture.componentInstance.picks).toEqual([{ rowId: 'web', columnId: 'up' }]);
    expect(buttons.map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'true', 'false']);
  });

  it('draws the cell, header and icon you give it and keeps the button, its name and the keys', () => {
    const fixture = TestBed.createComponent(Slots);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect([...host.querySelectorAll('.mine')].map((e) => e.textContent)).toEqual(['Fine', 'Broken', 'Fine', '-']);
    expect(host.querySelector('.ox-status-matrix-text')).toBeNull();
    expect([...host.querySelectorAll('.head')].map((e) => e.textContent)).toEqual(['column:Uptime', 'column:Latency', 'row:API', 'row:Web']);
    expect([...host.querySelectorAll('.glyph')].map((e) => e.textContent)).toEqual(['Lsuccess', 'Ldanger']);
    const first = host.querySelector('button');
    expect(first?.getAttribute('aria-label')).toBe('API, Uptime, Fine, 99.9%, Last 30 days');
    first?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(host.querySelectorAll('button')[2].tabIndex).toBe(0);
  });

  it('takes its words from the translation, also when it changes', () => {
    const host = render({ rows: [] });
    expect(host.querySelector('.ox-status-matrix-empty')?.textContent).toBe('Nothing to show.');
    TestBed.inject(Optimus).setTranslation({ oxStatusMatrixEmpty: 'Niets.', aria: { oxStatusMatrixLabel: 'Matrix' } } as never);
    TestBed.tick();
    expect(host.querySelector('.ox-status-matrix-empty')?.textContent).toBe('Niets.');
    expect(host.querySelector('table')?.getAttribute('aria-label')).toBe('Matrix');
  });
});
