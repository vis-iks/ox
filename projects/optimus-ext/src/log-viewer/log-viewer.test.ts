import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus, provideOptimus } from '@openng/optimus-ui/config';
import Aura from '@openng/optimus-ui-themes/aura';
import { OxLogLine, OxLogMessage, OxLogViewer, OxLogState } from './log-viewer';
import { type LogLevel, type LogViewerColumn, type LogViewerEntry, filterLogEntries, formatLogTime, highlightSegments, logFilterOptions, logGridTemplate, matchesQuery, moveSelection, newestAt, sortLogEntries } from './log-viewer-model';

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

  it('sorts by a column, a level by how severe it is, and time by the order the lines came in', () => {
    const took: LogViewerColumn = { id: 'took', label: 'Took', value: (entry) => `${Number(entry.id.slice(1)) * 7 % 10} ms`, sortValue: (entry) => (Number(entry.id.slice(1)) * 7) % 10 };
    const five = lines(5);
    const ids = (field: string | null, order: 1 | -1) => sortLogEntries(five, [...COLUMNS, took], field, order).map((entry) => entry.id).join(' ');
    expect(sortLogEntries(five, COLUMNS, null, 1)).toBe(five);
    expect(ids('time', -1)).toBe('l4 l3 l2 l1 l0');
    expect(ids('level', -1)).toBe('l2 l1 l4 l0 l3');
    expect(ids('service', 1)).toBe('l0 l2 l4 l1 l3');
    expect(ids('took', 1)).toBe('l0 l3 l2 l1 l4'.split(' ').sort((a, b) => ((Number(a.slice(1)) * 7) % 10) - ((Number(b.slice(1)) * 7) % 10)).join(' '));
    expect([newestAt(null, 1), newestAt('time', 1), newestAt('time', -1), newestAt('level', 1)]).toEqual(['end', 'end', 'start', null]);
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
    expect(logGridTemplate([], true)).toBe('6.75rem 1.25rem minmax(0, 1fr)');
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

@Component({
  imports: [OxLogViewer],
  template: `<ox-log-viewer [entries]="entries()" [columns]="columns" sortable filterable height="12rem" [(sortField)]="field" [(sortOrder)]="order" [(filters)]="filters" [(follow)]="follow" />`,
})
class TableHost {
  readonly entries = signal(lines(90));
  readonly columns = COLUMNS;
  readonly field = signal<string | null>(null);
  readonly order = signal<1 | -1>(1);
  readonly filters = signal<Readonly<Record<string, readonly string[]>>>({});
  readonly follow = signal(true);
}

describe('log viewer as a table', () => {
  async function render() {
    TestBed.resetTestingModule().configureTestingModule({ providers: [provideOptimus({ theme: { preset: Aura } })] });
    const fixture = TestBed.createComponent(TableHost);
    fixture.autoDetectChanges();
    const el = fixture.nativeElement as HTMLElement;
    el.style.cssText = 'display: block; width: 900px';
    await wait(120);
    const heading = (text: string) => [...el.querySelectorAll<HTMLElement>('[role=columnheader]')].find((h) => h.textContent?.includes(text))!;
    const click = async (target: Element | null | undefined) => {
      (target as HTMLElement).click();
      await wait(80);
    };
    return { fixture, host: fixture.componentInstance, el, heading, click, status: () => el.querySelector('[role=status]')?.textContent?.trim(), viewport: el.querySelector('.ox-log-viewer-viewport') as HTMLElement };
  }

  it('sorts a heading up, down and back, and says so', async () => {
    const { host, el, heading, click, status } = await render();
    const level = () => heading('Level');
    expect(heading('Time').getAttribute('aria-sort')).toBe('ascending');
    await click(level().querySelector('button'));
    expect([host.field(), host.order(), level().getAttribute('aria-sort'), heading('Time').getAttribute('aria-sort')]).toEqual(['level', 1, 'ascending', null]);
    expect(status()).toBe('90 entries');
    await click(level().querySelector('button'));
    expect([host.order(), level().getAttribute('aria-sort')]).toEqual([-1, 'descending']);
    expect(el.querySelector('[data-log-index="0"]')?.textContent).toContain('Error');
    await click(level().querySelector('button'));
    expect([host.field(), host.order()]).toEqual([null, 1]);
  });

  it('filters by the values picked in the panel, keeps its height, and clears', async () => {
    const { host, el, click, status } = await render();
    const height = el.getBoundingClientRect().height;
    await click(el.querySelector('[data-filter=level]'));
    await vi.waitFor(() => expect(document.querySelectorAll('.ox-log-viewer-panel [role=option]').length).toBe(3));
    await click([...document.querySelectorAll('.ox-log-viewer-panel [role=option]')].find((o) => o.textContent?.includes('Warn')));
    expect(host.filters()).toEqual({ level: ['warn'] });
    expect(status()).toContain('30 of 90');
    expect(el.querySelector('[data-filter=level]')?.getAttribute('aria-label')).toContain('1');
    host.filters.set({ service: ['gone'] });
    await wait(80);
    expect(el.querySelector('.ox-log-viewer-empty')?.textContent).toContain('match');
    expect(el.getBoundingClientRect().height).toBe(height);
    await click(el.querySelector('.ox-log-viewer-clear button'));
    expect(host.filters()).toEqual({});
    expect(status()).toContain('90 entries');
  });

  it('opens at the newest line, and follows it on top when the newest come first', async () => {
    const { host, viewport, el } = await render();
    expect(host.follow()).toBe(true);
    expect(viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop).toBeLessThan(2);
    host.field.set('time');
    host.order.set(-1);
    await wait(120);
    expect([viewport.scrollTop, host.follow()]).toEqual([0, true]);
    viewport.scrollTop = 560;
    await wait(120);
    expect(host.follow()).toBe(false);
    host.entries.set(lines(95));
    await wait(150);
    expect(viewport.scrollTop).toBe(560 + 5 * (el.querySelector('[data-log-index]') as HTMLElement).offsetHeight);
    expect(el.querySelector('.ox-log-viewer-jump')?.textContent).toContain('5');
  });
});
