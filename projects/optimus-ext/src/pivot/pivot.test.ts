import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { OxPivot } from './pivot';
import { pivot } from './pivot-model';

const SALES = [
  { region: 'North', quarter: 'Q1', amount: 100 },
  { region: 'North', quarter: 'Q2', amount: 300 },
  { region: 'South', quarter: 'Q1', amount: 200 },
  { region: 'South', quarter: 'Q2', amount: 1500 },
];
const RESULT = pivot(SALES, { row: (s) => s.region, column: (s) => s.quarter, value: (s) => s.amount, aggregate: 'sum' });

function render(inputs: Record<string, unknown> = {}) {
  const fixture = TestBed.createComponent(OxPivot);
  fixture.componentRef.setInput('result', RESULT);
  fixture.componentRef.setInput('ariaLabel', 'Sales');
  fixture.componentRef.setInput('locale', 'en');
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  return { fixture, host: fixture.nativeElement as HTMLElement };
}

describe('OxPivot', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('is a table with column and row headers, a region name and totals', () => {
    const { host } = render({ rowHeader: 'Region' });
    expect(host.querySelector('[role="region"]')?.getAttribute('aria-label')).toBe('Sales');
    expect([...host.querySelectorAll('thead th')].map((th) => th.textContent?.trim())).toEqual(['Region', 'Q1', 'Q2', 'Total']);
    expect(host.querySelectorAll('tbody th[scope="row"]')).toHaveLength(2);
    expect([...host.querySelectorAll('tfoot td')].map((td) => td.textContent?.trim())).toEqual(['300', '1,800', '2,100']);
  });

  it('leaves out the totals when asked', () => {
    const { host } = render({ totals: false });
    expect(host.querySelector('tfoot')).toBeNull();
    expect(host.querySelectorAll('thead th')).toHaveLength(3);
  });

  it('formats numbers with the locale, or with the formatter it is given', () => {
    expect(render({ locale: 'nl' }).host.querySelector('tfoot td:last-child')?.textContent?.trim()).toBe('2.100');
    expect(render({ formatter: (v: number) => `${v}!` }).host.querySelector('tfoot td:last-child')?.textContent?.trim()).toBe('2100!');
  });

  it('shades cells by value only when heat is on', () => {
    const cells = (host: HTMLElement) =>
      [...host.querySelectorAll<HTMLElement>('tbody td.ox-pivot-cell:not(.ox-pivot-total)')].map((td) => td.style.getPropertyValue('--ox-pivot-heat'));
    expect(cells(render().host)).toEqual(['0%', '6%', '3%', '40%']);
    expect(cells(render({ heat: false }).host).every((value) => value === '')).toBe(true);
  });

  it('makes cells buttons that emit the cell and mark the selected one', () => {
    const { fixture, host } = render({ selected: { row: 'South', column: 'Q2' } });
    const emitted: unknown[] = [];
    fixture.componentInstance.cellSelected.subscribe((cell) => emitted.push(cell));
    const buttons = host.querySelectorAll<HTMLButtonElement>('button.ox-pivot-button');
    expect(buttons).toHaveLength(4);
    expect(buttons[0].getAttribute('aria-label')).toBe('North, Q1: 100. Show the records');
    expect(buttons[3].getAttribute('aria-pressed')).toBe('true');
    expect(host.querySelectorAll('.ox-pivot-cell-selected')).toHaveLength(1);
    buttons[1].click();
    expect(emitted).toEqual([{ row: 'North', column: 'Q2', value: 300, count: 1 }]);
  });

  it('shows plain numbers when not drillable, and a dot for an empty cell', () => {
    const result = pivot([{ r: 'a', c: 'x' }, { r: 'b', c: 'y' }], { row: (v) => v.r, column: (v) => v.c, aggregate: 'count' });
    const { host } = render({ result, drillable: false });
    expect(host.querySelector('button')).toBeNull();
    expect(host.querySelectorAll('.ox-pivot-value')[1].textContent).toBe('·');
  });

  it('names the highest cell to a screen reader, under the table when asked, and always says there is nothing', () => {
    expect(render().host.querySelector('.ox-pivot-summary')?.textContent).toBe('2 × 2 table; highest: South / Q2 at 1,500.');
    const spoken = (inputs: Record<string, unknown>) => render(inputs).host.querySelector('.ox-pivot-summary')?.classList.contains('ox-pivot-summary-spoken');
    expect(spoken({})).toBe(true);
    expect(spoken({ showSummary: true })).toBe(false);
    const empty = pivot([], { row: () => '', column: () => '', aggregate: 'count' });
    expect(render({ result: empty }).host.querySelector('.ox-pivot-summary')?.textContent).toBe('No records to summarise.');
    expect(spoken({ result: empty })).toBe(false);
  });

  it('carries its classes, and dense on the table', () => {
    const { host } = render({ dense: true });
    expect(host.classList).toContain('ox-pivot');
    expect(host.querySelector('table')?.classList).toContain('ox-pivot-dense');
    expect(host.querySelector('.ox-pivot-total')).not.toBeNull();
  });

  it('passes attributes through to an element with pt', () => {
    const { host } = render({ pt: { table: { 'data-test': 'grid' }, cell: { 'data-c': '1' } } });
    expect(host.querySelector('table')?.getAttribute('data-test')).toBe('grid');
    expect(host.querySelector('td')?.getAttribute('data-c')).toBe('1');
  });

  it("takes its texts from Optimus's translation, and follows a change", () => {
    const config = TestBed.inject(Optimus);
    config.setTranslation({ oxPivotTotal: 'Totaal', oxPivotEmpty: 'Niets', aria: { oxPivotCellLabel: '{row}, {column}: {value}. Toon' } } as never);
    const { fixture, host } = render();
    expect(host.querySelector('tfoot th')?.textContent?.trim()).toBe('Totaal');
    expect(host.querySelector('button')?.getAttribute('aria-label')).toBe('North, Q1: 100. Toon');

    config.setTranslation({ oxPivotTotal: 'Sum' } as never);
    fixture.detectChanges();
    expect(host.querySelector('tfoot th')?.textContent?.trim()).toBe('Sum');
  });
});
