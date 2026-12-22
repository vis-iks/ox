import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { type OxSpan, OxSpanBar, OxSpanLabel, OxSpanState, OxSpanWaterfall } from './span-waterfall';

const SPANS: readonly OxSpan[] = [
  { id: 'root', parentId: null, group: 'web', name: 'GET /', start: 0, duration: 100 },
  { id: 'a', parentId: 'root', group: 'db', name: 'query', start: 5, duration: 35 },
  { id: 'b', parentId: 'root', group: 'psp', name: 'charge', start: 20, duration: 75, error: true },
  { id: 'b1', parentId: 'b', group: 'psp', name: 'authorise', start: 30, duration: 30 },
];

@Component({
  imports: [OxSpanWaterfall, OxSpanLabel],
  template: `
    <ox-span-waterfall [spans]="spans">
      <ng-template oxSpanLabel let-view><b class="mine">{{ view.span.name }}:{{ view.duration }}</b></ng-template>
    </ox-span-waterfall>
  `,
})
class LabelSlot {
  readonly spans = SPANS;
}

@Component({
  imports: [OxSpanWaterfall, OxSpanBar],
  template: `
    <ox-span-waterfall [spans]="spans">
      <ng-template oxSpanBar let-view><i class="own" [style.left.%]="view.left">{{ view.critical }}</i></ng-template>
    </ox-span-waterfall>
  `,
})
class BarSlot {
  readonly spans = SPANS;
}

@Component({
  imports: [OxSpanWaterfall, OxSpanState],
  template: `
    <ox-span-waterfall [spans]="spans">
      <ng-template oxSpanState><p class="busy"></p></ng-template>
    </ox-span-waterfall>
  `,
})
class StateSlot {
  readonly spans = SPANS;
}

@Component({ imports: [OxSpanWaterfall], template: `<ox-span-waterfall [spans]="spans" [selectedId]="selected()" (onSelect)="picks.push($event.id); selected.set($event.id)" />` })
class Keys {
  readonly spans = SPANS;
  readonly selected = signal<string | null>(null);
  readonly picks: string[] = [];
}

async function settle(fixture: { detectChanges(): void; whenStable(): Promise<unknown> }) {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

function press(row: Element | null, key: string): void {
  row?.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
}

describe('OxSpanWaterfall', () => {
  beforeEach(() => TestBed.resetTestingModule());

  async function render(inputs: Record<string, unknown> = {}) {
    const fixture = TestBed.createComponent(OxSpanWaterfall);
    document.body.appendChild(fixture.nativeElement);
    for (const [name, value] of Object.entries({ spans: SPANS, ...inputs })) fixture.componentRef.setInput(name, value);
    await settle(fixture);
    return fixture;
  }

  it('is a tree grid of rows with levels, a bar each, the critical path and an error word', async () => {
    const fixture = await render({ pt: { root: { 'data-x': 'y' } } });
    const host = fixture.nativeElement as HTMLElement;
    expect(host.getAttribute('data-x')).toBe('y');
    expect(host.querySelector('[role="treegrid"]')?.getAttribute('aria-label')).toBe('Spans');
    const rows = [...host.querySelectorAll('.ox-span-waterfall-item')];
    expect(rows.map((row) => row.getAttribute('aria-level'))).toEqual(['1', '2', '2', '3']);
    expect(rows[0].getAttribute('aria-expanded')).toBe('true');
    expect(rows[1].getAttribute('aria-expanded')).toBeNull();
    expect(rows[2].getAttribute('aria-label')).toBe('psp charge, 75 ms, Error, on the critical path');
    expect(rows[2].querySelector('.pi-times-circle')).not.toBeNull();
    expect(host.querySelectorAll('.ox-span-waterfall-bar-critical').length).toBe(3);
    expect(host.querySelector('.ox-span-waterfall-summary')?.textContent).toContain('100 ms');
    expect(host.querySelector('.ox-span-waterfall-summary')?.textContent).toContain('· 4 spans in 3 groups');
    expect(host.querySelector('.ox-span-waterfall-errors')?.textContent).toContain('1 with errors');
    fixture.destroy();
  });

  it('moves with the arrow keys, opens and closes with Right and Left, and reports a pick', async () => {
    const fixture = TestBed.createComponent(Keys);
    document.body.appendChild(fixture.nativeElement);
    await settle(fixture);
    const host = fixture.nativeElement as HTMLElement;
    const row = (id: string) => host.querySelector<HTMLElement>(`[data-span-id="${id}"]`)!;
    expect(row('root').tabIndex).toBe(0);
    expect(row('a').tabIndex).toBe(-1);
    row('root').focus();
    press(row('root'), 'ArrowDown');
    fixture.detectChanges();
    expect(document.activeElement).toBe(row('a'));
    press(row('a'), 'ArrowLeft');
    fixture.detectChanges();
    expect(document.activeElement).toBe(row('root'));
    press(row('root'), 'ArrowLeft');
    fixture.detectChanges();
    expect(host.querySelectorAll('.ox-span-waterfall-item').length).toBe(1);
    expect(row('root').getAttribute('aria-expanded')).toBe('false');
    press(row('root'), 'ArrowRight');
    fixture.detectChanges();
    expect(host.querySelectorAll('.ox-span-waterfall-item').length).toBe(4);
    press(row('root'), 'End');
    fixture.detectChanges();
    expect(document.activeElement).toBe(row('b1'));
    press(row('b1'), 'Enter');
    fixture.detectChanges();
    expect(fixture.componentInstance.picks).toEqual(['b1']);
    expect(row('b1').getAttribute('aria-selected')).toBe('true');
    row('b').querySelector<HTMLElement>('[data-ox-twisty]')!.click();
    fixture.detectChanges();
    expect(host.querySelector('[data-span-id="b1"]')).toBeNull();
    expect(fixture.componentInstance.picks).toEqual(['b1']);
    row('a').click();
    expect(fixture.componentInstance.picks).toEqual(['b1', 'a']);
    fixture.destroy();
  });

  it('turns the summary and the critical path off, and says no spans', async () => {
    const fixture = await render({ showSummary: false, showCriticalPath: false });
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.ox-span-waterfall-summary')).toBeNull();
    expect(host.querySelector('.ox-span-waterfall-bar-critical')).toBeNull();
    fixture.componentRef.setInput('spans', []);
    fixture.detectChanges();
    expect(host.querySelector('.ox-span-waterfall-empty')?.textContent).toBe('No spans.');
    fixture.destroy();
  });

  it('takes its words from the translation, also when it changes', async () => {
    const fixture = await render({ spans: [] });
    const host = fixture.nativeElement as HTMLElement;
    TestBed.inject(Optimus).setTranslation({ oxSpanWaterfallEmpty: 'Geen spans.', oxSpanWaterfallHead: 'Span', aria: { oxSpanWaterfallLabel: 'Trace' } } as never);
    TestBed.tick();
    expect(host.querySelector('.ox-span-waterfall-empty')?.textContent).toBe('Geen spans.');
    fixture.componentRef.setInput('spans', SPANS);
    await settle(fixture);
    expect(host.querySelector('[role="treegrid"]')?.getAttribute('aria-label')).toBe('Trace');
    fixture.destroy();
  });

  it('draws the name cell you give it and keeps the row, the twisty and the keys', async () => {
    const fixture = TestBed.createComponent(LabelSlot);
    document.body.appendChild(fixture.nativeElement);
    await settle(fixture);
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.mine')?.textContent).toBe('GET /:100 ms');
    expect(host.querySelector('.ox-span-waterfall-label')).toBeNull();
    expect(host.querySelector('.ox-span-waterfall-bar')).not.toBeNull();
    const root = host.querySelector<HTMLElement>('[data-span-id="root"]')!;
    expect(root.getAttribute('role')).toBe('row');
    expect(root.querySelector('[data-ox-twisty]')).not.toBeNull();
    press(root, 'ArrowLeft');
    fixture.detectChanges();
    expect(host.querySelectorAll('.ox-span-waterfall-item').length).toBe(1);
    fixture.destroy();
  });

  it('draws the time cell you give it and leaves the name cell alone', async () => {
    const fixture = TestBed.createComponent(BarSlot);
    document.body.appendChild(fixture.nativeElement);
    await settle(fixture);
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelectorAll('.own').length).toBe(4);
    expect(host.querySelector('.ox-span-waterfall-bar')).toBeNull();
    expect(host.querySelector('.ox-span-waterfall-label')?.textContent).toBe('GET /');
    expect(host.querySelectorAll('[role="gridcell"]').length).toBe(8);
    fixture.destroy();
  });

  it('puts what oxSpanState holds in place of the grid and keeps the summary', async () => {
    const fixture = TestBed.createComponent(StateSlot);
    document.body.appendChild(fixture.nativeElement);
    await settle(fixture);
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.busy')).not.toBeNull();
    expect(host.querySelector('[role="treegrid"]')).toBeNull();
    expect(host.querySelector('.ox-span-waterfall-summary')).not.toBeNull();
    fixture.destroy();
  });
});
