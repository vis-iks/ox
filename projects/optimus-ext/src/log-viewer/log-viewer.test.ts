import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { OxLogLine, OxLogMessage, OxLogViewer, OxLogState } from './log-viewer';
import { logSegments, parseAnsi, stripAnsi } from './log-viewer-ansi';
import { highlightSegments, matchesQuery } from './log-viewer-text';
import { type LogLevel, type LogViewerColumn, type LogViewerEntry, filterLogEntries, formatLogTime, logFilterOptions, logGridTemplate, moveSelection } from './log-viewer-model';

interface Line extends LogViewerEntry {
  readonly service: string;
}
const LEVELS: LogLevel[] = ['info', 'warn', 'error'];
const lines = (count: number): Line[] =>
  Array.from({ length: count }, (_, i) => ({ id: `l${i}`, time: `2026-10-10T09:42:0${i % 10}.250Z`, level: LEVELS[i % 3], service: `svc-${i % 2}`, message: `message ${i} timeout` }));
const COLUMNS: LogViewerColumn[] = [{ id: 'service', label: 'Service', value: (entry) => (entry as Line).service, accent: true }];
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('log viewer model', () => {
  it('marks every case-insensitive match', () => {
    expect(highlightSegments('Timeout calling payments: TIMEOUT', 'timeout')).toEqual([
      { text: 'Timeout', match: true },
      { text: ' calling payments: ', match: false },
      { text: 'TIMEOUT', match: true },
    ]);
    expect(highlightSegments('abc', '')).toEqual([{ text: 'abc', match: false }]);
    expect(highlightSegments('aaaa', 'aa').filter((segment) => segment.match)).toHaveLength(2);
    expect(matchesQuery('Payment FAILED', 'failed')).toBe(true);
    expect(matchesQuery('ok', 'no')).toBe(false);
  });

  it('writes a time with milliseconds in a zone and leaves other text alone', () => {
    expect(formatLogTime('2026-10-10T09:42:03.250Z', 'en-GB', 'UTC')).toBe('09:42:03.250');
    expect(formatLogTime('2026-10-10T09:42:03Z', 'en-GB', 'UTC')).toBe('09:42:03');
    expect(formatLogTime('not a time')).toBe('not a time');
  });

  it('moves the selection by keys and stays inside the list', () => {
    expect(moveSelection('ArrowDown', -1, 5, 3)).toBe(0);
    expect(moveSelection('ArrowUp', -1, 5, 3)).toBe(4);
    expect(moveSelection('PageDown', 3, 5, 3)).toBe(4);
    expect(moveSelection('Home', 3, 5, 3)).toBe(0);
    expect(moveSelection('x', 3, 5, 3)).toBeNull();
    expect(moveSelection('ArrowDown', -1, 0, 3)).toBeNull();
  });

  it('filters by values and text, and counts each value under the other filters', () => {
    const six = lines(6);
    expect(filterLogEntries(six, COLUMNS, { level: [] })).toBe(six);
    expect(filterLogEntries(six, COLUMNS, { level: ['warn', 'error'], service: ['svc-1'] }).map((entry) => entry.id)).toEqual(['l1', 'l5']);
    expect(filterLogEntries(six, COLUMNS, {}, 'SVC-0')).toHaveLength(3);
    expect(filterLogEntries(six, COLUMNS, {}, 'message 4').map((entry) => entry.id)).toEqual(['l4']);
    expect(logFilterOptions(six, COLUMNS, 'level', { level: ['warn'], service: ['svc-1'] })).toEqual([
      { value: 'info', count: 1 },
      { value: 'warn', count: 1 },
      { value: 'error', count: 1 },
    ]);
  });

  it('lays the columns out, the level small when compact', () => {
    expect(logGridTemplate([{ id: 'a', label: 'A', value: () => '', width: '5rem' }], false)).toBe('6.75rem 4.75rem 5rem minmax(0, 1fr)');
    expect(logGridTemplate([], false, { time: false, level: false })).toBe('minmax(0, 1fr)');
    expect(logGridTemplate([], false, { time: true, level: false, short: true })).toBe('4.75rem minmax(0, 1fr)');
    expect(logGridTemplate([], true)).toBe('6.75rem 1.25rem minmax(0, 1fr)');
  });
});

describe('ANSI colours', () => {
  it('returns plain text as one unstyled span', () => {
    expect(parseAnsi('npm ci')).toEqual([{ text: 'npm ci', color: null, bold: false, dim: false, italic: false, underline: false }]);
  });

  it('applies colours and resets', () => {
    expect(parseAnsi('\u001b[31merror\u001b[0m: build failed').map((span) => [span.text, span.color])).toEqual([
      ['error', 'red'],
      [': build failed', null],
    ]);
  });

  it('combines codes in one sequence and maps bright colours to the base colour', () => {
    expect(parseAnsi('\u001b[1;92mPASS\u001b[22;39m')[0]).toMatchObject({ text: 'PASS', color: 'green', bold: true });
  });

  it('treats an empty sequence as a reset and drops non-SGR escapes', () => {
    expect(parseAnsi('\u001b[33mwarn\u001b[m ok\u001b[2K').map((span) => [span.text, span.color])).toEqual([
      ['warn', 'yellow'],
      [' ok', null],
    ]);
  });

  it('keeps dim and underline, and turns them off with 22 and 24', () => {
    expect(parseAnsi('\u001b[2;4ma\u001b[22mb\u001b[24mc').map((span) => [span.text, span.dim, span.underline])).toEqual([
      ['a', true, true],
      ['b', false, true],
      ['c', false, false],
    ]);
  });

  it('merges adjacent text in the same style, and strips every escape', () => {
    expect(parseAnsi('\u001b[36ma\u001b[36mb')).toHaveLength(1);
    expect(stripAnsi('\u001b[1;31mfail\u001b[0m here\u001b[2K')).toBe('fail here');
  });

  it('marks a match that runs over a change of colour', () => {
    const pieces = logSegments('\u001b[31mFAIL\u001b[0m cart.spec', 'l cart').map(({ text, match, style }) => [text, match, style?.color ?? null]);
    expect(pieces).toEqual([
      ['FAI', false, 'red'],
      ['L', true, 'red'],
      [' cart', true, null],
      ['.spec', false, null],
    ]);
    expect(logSegments('plain', '')).toEqual([{ text: 'plain', match: false }]);
  });

  it('searches the text without its codes', () => {
    expect(filterLogEntries([{ id: 'a', message: '\u001b[31mFA\u001b[1mIL\u001b[0m' }], [], {}, 'fail')).toHaveLength(1);
  });
});

@Component({
  imports: [OxLogViewer, OxLogMessage],
  template: `
    <ox-log-viewer [entries]="entries" height="12rem">
      <ng-template oxLogMessage let-view><b class="msg">{{ view.entry.message }}</b></ng-template>
    </ox-log-viewer>
  `,
})
class MessageSlot {
  readonly entries = lines(3);
}

@Component({
  imports: [OxLogViewer, OxLogLine],
  template: `
    <ox-log-viewer [entries]="entries" height="12rem">
      <ng-template oxLogLine let-view><span role="gridcell" class="mine">{{ view.level }}: {{ view.entry.message }}</span></ng-template>
    </ox-log-viewer>
  `,
})
class LineSlot {
  readonly entries = lines(3);
}

@Component({ imports: [OxLogViewer], template: `<ox-log-viewer [entries]="entries" [columns]="columns" height="12rem" [(selectedId)]="selected" [(follow)]="follow" (onSelect)="picks.push($event.id)" />` })
class Keys {
  readonly entries = lines(40);
  readonly columns = COLUMNS;
  readonly selected = signal<string | null>(null);
  readonly follow = signal(false);
  readonly picks: string[] = [];
}

@Component({
  imports: [OxLogViewer, OxLogState],
  template: `
    <ox-log-viewer [entries]="entries" height="12rem">
      <ng-template oxLogState><p class="busy"></p></ng-template>
    </ox-log-viewer>
  `,
})
class StateSlot {
  readonly entries = lines(3);
}

describe('OxLogViewer', () => {
  beforeEach(() => TestBed.resetTestingModule());

  async function render(inputs: Record<string, unknown> = {}) {
    const fixture = TestBed.createComponent(OxLogViewer);
    document.body.appendChild(fixture.nativeElement);
    for (const [name, value] of Object.entries({ entries: lines(5), height: '12rem', ...inputs })) fixture.componentRef.setInput(name, value);
    fixture.detectChanges();
    await fixture.whenStable();
    await wait(50);
    fixture.detectChanges();
    return fixture;
  }

  it('leaves out the time and the level when no line has one, colours the output and can do without headings', async () => {
    const fixture = await render({ entries: [{ id: 'a', message: '\u001b[31mFAIL\u001b[0m cart' }], showHeadings: false });
    const host = fixture.nativeElement as HTMLElement;
    const row = host.querySelector('.ox-log-viewer-entry')!;
    expect(row.querySelectorAll('[role="gridcell"]')).toHaveLength(1);
    expect(row.querySelector('.ox-log-viewer-ansi-red')?.textContent).toBe('FAIL');
    expect(row.getAttribute('aria-rowindex')).toBe('1');
    expect(host.querySelector('[role="columnheader"]')).toBeNull();
    expect(host.querySelector('[role="grid"]')?.getAttribute('aria-colcount')).toBe('1');
    fixture.destroy();
  });

  it('shows its lines once it is no longer hidden', async () => {
    const box = document.createElement('div');
    box.style.display = 'none';
    document.body.append(box);
    const fixture = TestBed.createComponent(OxLogViewer);
    box.append(fixture.nativeElement);
    fixture.componentRef.setInput('entries', lines(5));
    fixture.componentRef.setInput('height', '12rem');
    fixture.autoDetectChanges();
    await wait(50);
    box.style.display = '';
    await vi.waitFor(() => expect((fixture.nativeElement as HTMLElement).querySelectorAll('.ox-log-viewer-entry')).toHaveLength(5));
    fixture.destroy();
    box.remove();
  });

  it('is a grid of lines with a level icon and word, a column of your own and the search marked', async () => {
    const fixture = await render({ columns: COLUMNS, search: 'timeout', formatTime: () => 'T', pt: { root: { 'data-x': 'y' } } });
    const host = fixture.nativeElement as HTMLElement;
    expect(host.getAttribute('data-x')).toBe('y');
    const grid = host.querySelector('[role="grid"]');
    expect(grid?.getAttribute('aria-label')).toBe('Log');
    expect(grid?.getAttribute('aria-rowcount')).toBe('6');
    expect([...host.querySelectorAll('[role="columnheader"]')].map((e) => e.textContent)).toEqual(['Time', 'Level', 'Service', 'Message']);
    const first = host.querySelector('.ox-log-viewer-entry');
    expect(first?.querySelector('.ox-log-viewer-time')?.textContent).toBe('T');
    expect(first?.querySelector('.ox-log-viewer-level')?.textContent?.trim()).toBe('Info');
    expect(first?.querySelector('.pi-info-circle')).not.toBeNull();
    expect(first?.querySelector('.ox-log-viewer-column-accent')?.textContent).toBe('svc-0');
    expect(first?.querySelector('mark')?.textContent).toBe('timeout');
    fixture.destroy();
  });

  it('selects with the keys, reports it and keeps the row ids for the active descendant', async () => {
    const fixture = TestBed.createComponent(Keys);
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const grid = host.querySelector<HTMLElement>('[role="grid"]')!;
    grid.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
    grid.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(fixture.componentInstance.selected()).toBe('l1');
    expect(fixture.componentInstance.picks).toEqual(['l0', 'l1']);
    const row = host.querySelector('[aria-selected="true"]');
    expect(row?.id).toBe(grid.getAttribute('aria-activedescendant'));
    grid.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(fixture.componentInstance.selected()).toBe('l39');
    fixture.destroy();
  });

  it('renders only the rows on screen of a long log', async () => {
    const fixture = await render({ entries: lines(5000), follow: false });
    expect(fixture.nativeElement.querySelectorAll('.ox-log-viewer-entry').length).toBeLessThan(60);
    fixture.destroy();
  });

  it('pauses follow when scrolled up, counts what came, and jumps back', async () => {
    const fixture = await render({ entries: lines(200), follow: true });
    const host = fixture.nativeElement as HTMLElement;
    const viewport = host.querySelector<HTMLElement>('cdk-virtual-scroll-viewport')!;
    viewport.scrollTop = 0;
    viewport.dispatchEvent(new Event('scroll'));
    await wait(80);
    fixture.detectChanges();
    expect(fixture.componentInstance.follow()).toBe(false);
    expect(host.querySelector('[role="status"]')?.textContent).toContain('Paused · 200 entries');
    fixture.componentRef.setInput('entries', lines(205));
    fixture.detectChanges();
    expect(host.querySelector('.ox-log-viewer-jump')?.textContent).toContain('5 new');
    // A filter of the page takes the line away it paused at: it counts on from what is left.
    fixture.componentRef.setInput('entries', lines(150));
    fixture.detectChanges();
    expect(host.querySelector('.ox-log-viewer-jump')).toBeNull();
    fixture.componentRef.setInput('entries', lines(152));
    fixture.detectChanges();
    expect(host.querySelector('.ox-log-viewer-jump')?.textContent).toContain('2 new');
    fixture.destroy();
  });

  it('hides a column below its width and shows the level as an icon when compact', async () => {
    const fixture = await render({ columns: [{ ...COLUMNS[0], minWidth: 100_000 }] });
    const host = fixture.nativeElement as HTMLElement;
    expect([...host.querySelectorAll('[role="columnheader"]')].map((e) => e.textContent)).toEqual(['Time', 'Level', 'Message']);
    fixture.componentRef.setInput('compactBelow', 100_000);
    fixture.detectChanges();
    expect(host.classList.contains('ox-log-viewer-compact')).toBe(true);
    expect(host.querySelector('.ox-log-viewer-level-text')?.textContent).toBe('Info');
    fixture.destroy();
  });

  it('draws the message or the whole line you give it, and keeps the row', async () => {
    const message = TestBed.createComponent(MessageSlot);
    document.body.appendChild(message.nativeElement);
    message.detectChanges();
    await message.whenStable();
    await wait(50);
    message.detectChanges();
    expect(message.nativeElement.querySelector('.msg')?.textContent).toBe('message 0 timeout');
    expect(message.nativeElement.querySelector('.ox-log-viewer-time')).not.toBeNull();
    message.destroy();
    TestBed.resetTestingModule();
    const line = TestBed.createComponent(LineSlot);
    document.body.appendChild(line.nativeElement);
    line.detectChanges();
    await line.whenStable();
    await wait(50);
    line.detectChanges();
    const row = line.nativeElement.querySelector('.ox-log-viewer-entry');
    expect(row?.getAttribute('role')).toBe('row');
    expect(row?.querySelector('.mine')?.textContent).toBe('Info: message 0 timeout');
    expect(row?.querySelector('.ox-log-viewer-time')).toBeNull();
    line.destroy();
  });

  it('takes its words from the translation, also when it changes', async () => {
    const fixture = await render({ entries: [] });
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.ox-log-viewer-empty')?.textContent).toBe('No log entries.');
    TestBed.inject(Optimus).setTranslation({ oxLogViewerEmpty: 'Geen regels.', aria: { oxLogViewerLabel: 'Logboek' } } as never);
    TestBed.tick();
    expect(host.querySelector('.ox-log-viewer-empty')?.textContent).toBe('Geen regels.');
    expect(host.querySelector('[role="grid"]')?.getAttribute('aria-label')).toBe('Logboek');
    fixture.destroy();
  });

  it('puts what oxLogState holds in place of the grid and keeps the bar working', async () => {
    const fixture = TestBed.createComponent(StateSlot);
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.busy')).not.toBeNull();
    expect(host.querySelector('[role="grid"]')).toBeNull();
    const before = host.querySelector('[role="status"]')?.textContent;
    host.querySelector<HTMLButtonElement>('.ox-log-viewer-follow button')?.click();
    fixture.detectChanges();
    expect(host.querySelector('[role="status"]')?.textContent).not.toBe(before);
    expect(host.querySelector('.ox-log-viewer-bar')).not.toBeNull();
    fixture.destroy();
  });
});
