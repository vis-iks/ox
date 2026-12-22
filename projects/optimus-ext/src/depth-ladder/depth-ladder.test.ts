import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { DEPTH_LADDER_TRANSLATION_KEYS, OxDepthLadder } from './depth-ladder';
import { buildDepthLadder } from './depth-ladder-model';

const UPPER = [
  { value: 101, size: 1 },
  { value: 100, size: 4 },
  { value: 102, size: 2 },
];
const LOWER = [
  { value: 99, size: 2 },
  { value: 98, size: 3 },
];

function render(inputs: Record<string, unknown> = {}) {
  const fixture = TestBed.createComponent(OxDepthLadder);
  fixture.componentRef.setInput('upper', UPPER);
  fixture.componentRef.setInput('lower', LOWER);
  fixture.componentRef.setInput('locale', 'en');
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  return { fixture, host };
}

const rowsOf = (host: HTMLElement): HTMLElement[] => Array.from(host.querySelectorAll<HTMLElement>('tbody tr.ox-depth-ladder-row'));
const cells = (row: HTMLElement): string[] => Array.from(row.querySelectorAll('td')).map((td) => td.textContent?.trim() ?? '');

describe('buildDepthLadder', () => {
  it('orders both sides, totals from the spread outwards and scales depth to the deeper side', () => {
    const ladder = buildDepthLadder(UPPER, LOWER);
    expect(ladder.upper.map((r) => r.value)).toEqual([102, 101, 100]);
    expect(ladder.lower.map((r) => r.value)).toEqual([99, 98]);
    expect(ladder.nearestUpper).toBe(100);
    expect(ladder.nearestLower).toBe(99);
    expect(ladder.spread).toBe(1);
    expect(ladder.lower[1].total).toBe(5);
    expect(ladder.upper[0].total).toBe(7);
    expect(ladder.upper[0].depth).toBe(1);
  });

  it('has no spread while a side is empty', () => {
    expect(buildDepthLadder([], LOWER).spread).toBeNull();
  });
});

describe('OxDepthLadder', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('is a table with column headers, the upper side, the spread, then the lower side', () => {
    const { host } = render();
    const heads = Array.from(host.querySelectorAll('th[scope="col"]')).map((th) => th.textContent?.trim());
    expect(heads).toEqual(['Price', 'Size', 'Total']);
    const rows = rowsOf(host);
    expect(rows).toHaveLength(5);
    expect(cells(rows[0])).toEqual(['102', '2', '7']);
    expect(cells(rows[2])).toEqual(['100', '4', '4']);
    expect(cells(rows[3])).toEqual(['99', '2', '2']);
    const body = Array.from(host.querySelectorAll('tbody tr'));
    expect(body[3].textContent).toContain('Spread 1 (1.005%)');
  });

  it('says there is no spread and no levels when empty', () => {
    const { host } = render({ upper: [], lower: [] });
    expect(host.textContent).toContain('No spread: one side is empty');
    expect(host.textContent).toContain('No levels');
  });

  it('emits the value of a pressed level, from the row or the button', () => {
    const { fixture, host } = render();
    const values: number[] = [];
    fixture.componentInstance.onSelect.subscribe((v) => values.push(v));
    rowsOf(host)[3].click();
    rowsOf(host)[0].querySelector('button')?.click();
    expect(values).toEqual([99, 102]);
  });

  it('marks the selected level pressed', () => {
    const { host } = render({ selected: 99 });
    const pressed = Array.from(host.querySelectorAll('button')).filter((b) => b.getAttribute('aria-pressed') === 'true');
    expect(pressed).toHaveLength(1);
    expect(pressed[0].textContent?.trim()).toBe('99');
    expect(pressed[0].closest('tr')?.classList).toContain('ox-depth-ladder-row-selected');
  });

  it('colours the sides by severity, danger above and success below by default', () => {
    const { host } = render();
    const rows = rowsOf(host);
    expect(rows[0].classList).toContain('ox-depth-ladder-danger');
    expect(rows[3].classList).toContain('ox-depth-ladder-success');
    const custom = render({ upperSeverity: 'warn', lowerSeverity: 'primary' }).host;
    expect(rowsOf(custom)[0].classList).toContain('ox-depth-ladder-warn');
    expect(rowsOf(custom)[3].classList).toContain('ox-depth-ladder-primary');
  });

  it('sets the depth of each row as a custom property', () => {
    const rows = rowsOf(render().host);
    expect(rows[0].style.getPropertyValue('--ox-depth-ladder-depth')).toBe('1');
  });

  it('speaks each row with the side names it is given, and formats with its formatters', () => {
    const { host } = render({
      upperLabel: 'Ask',
      lowerLabel: 'Bid',
      valueFormatter: (v: number) => `$${v}`,
      sizeFormatter: (v: number) => `${v}u`,
    });
    const labels = Array.from(host.querySelectorAll('button')).map((b) => b.getAttribute('aria-label'));
    expect(labels[0]).toBe('Ask $102, size 2u, total 7u');
    expect(labels[3]).toBe('Bid $99, size 2u, total 2u');
  });

  it('takes a row text of the caller instead of its own', () => {
    const { host } = render({ rowLabel: (t: { side: string; value: string }) => `${t.side}/${t.value}` });
    expect(host.querySelector('button')?.getAttribute('aria-label')).toBe('Upper/102');
  });

  it('limits the levels shown per side', () => {
    expect(rowsOf(render({ levels: 1 }).host)).toHaveLength(2);
  });

  it('shows a note in the spread row and takes its headers from the caller', () => {
    const { host } = render({ spreadNote: 'Simulated', valueHeader: 'Prijs' });
    expect(host.querySelector('.ox-depth-ladder-note')?.textContent).toBe('Simulated');
    expect(host.querySelector('th')?.textContent?.trim()).toBe('Prijs');
  });

  it('carries its class and passes attributes through with pt', () => {
    const { host } = render({ pt: { row: { 'data-test': 'level' } } });
    expect(host.classList).toContain('ox-depth-ladder');
    expect(rowsOf(host)[0].getAttribute('data-test')).toBe('level');
  });

  it("takes its texts from Optimus's translation, and follows a change", () => {
    const config = TestBed.inject(Optimus);
    const keys = DEPTH_LADDER_TRANSLATION_KEYS;
    config.setTranslation({ [keys.size]: 'Omvang', aria: { [keys.upper]: 'Laat' } } as never);
    const { fixture, host } = render();
    expect(host.querySelectorAll('th')[1].textContent?.trim()).toBe('Omvang');
    expect(host.querySelector('button')?.getAttribute('aria-label')).toContain('Laat 102');

    config.setTranslation({ [keys.size]: 'Quantity', aria: { [keys.upper]: 'Above' } } as never);
    fixture.detectChanges();
    expect(host.querySelectorAll('th')[1].textContent?.trim()).toBe('Quantity');
    expect(host.querySelector('button')?.getAttribute('aria-label')).toContain('Above 102');
  });
});
