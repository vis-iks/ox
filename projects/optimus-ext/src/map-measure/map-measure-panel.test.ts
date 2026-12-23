import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import type { LngLat } from 'optimus-ext/geo';
import { type MeasureControl, type MeasureValue, measureLegs, measureTotals } from './map-measure-model';
import { OxMapMeasurePanel } from './map-measure-panel';

const POINTS: LngLat[] = [
  [4.9, 52.37],
  [4.91, 52.37],
  [4.91, 52.38],
];

/** A measure that is only state: what the panel reads and calls. */
function fake(initial: MeasureValue): MeasureControl & { calls: string[] } {
  const value = signal(initial);
  const calls: string[] = [];
  return {
    calls,
    value,
    legs: computed(() => measureLegs(value())),
    totals: computed(() => measureTotals(value())),
    canUndo: computed(() => true),
    canRedo: computed(() => false),
    finished: computed(() => false),
    hover: signal<number | null>(null),
    undo: () => calls.push('undo'),
    redo: () => calls.push('redo'),
    clear: () => (calls.push('clear'), true),
    finish: () => calls.push('finish'),
    removePoint: (index: number) => calls.push(`remove ${index}`),
    setKind: (kind) => calls.push(`kind ${kind}`),
  };
}

describe('OxMapMeasurePanel', () => {
  beforeEach(() => TestBed.resetTestingModule());

  function render(inputs: Record<string, unknown>) {
    const fixture = TestBed.createComponent(OxMapMeasurePanel);
    for (const [name, value] of Object.entries({ locale: 'en', ...inputs })) fixture.componentRef.setInput(name, value);
    fixture.detectChanges();
    return { fixture, host: fixture.nativeElement as HTMLElement };
  }

  it('lists the points with the length of the leg to each, and the total', () => {
    const { host } = render({ value: { kind: 'line', points: POINTS } });
    const rows = [...host.querySelectorAll('li')].map((row) => row.textContent?.replace(/\s+/g, ' ').trim());
    expect(rows[0]).toBe('Start');
    expect(rows[1]).toMatch(/^Point 2\s*\d+ m$/);
    expect(rows[2]).toMatch(/^Point 3\s*1\.\d km$/);
    expect(host.querySelector('dt')?.textContent).toBe('Length');
    expect(host.querySelector('dd')?.textContent).toMatch(/km$/);
    expect(host.querySelector('button')).toBeNull();
  });

  it('adds the closing leg, the area and the perimeter for an area', () => {
    const { host } = render({ value: { kind: 'area', points: POINTS } });
    expect(host.querySelectorAll('li')).toHaveLength(3);
    expect([...host.querySelectorAll('dt')].map((dt) => dt.textContent)).toEqual(['Area', 'Perimeter']);
    expect(host.querySelector('dd')?.textContent).toMatch(/ha$/);
  });

  it('says what to do next while there is nothing to list', () => {
    expect(render({}).host.querySelector('p')?.textContent).toBe('Click the map to start a line.');
    expect(render({ value: { kind: 'area', points: [] } }).host.querySelector('p')?.textContent).toBe('Click the map to start an area.');
    const started = render({ value: { kind: 'area', points: POINTS.slice(0, 1) } }).host;
    expect(started.querySelector('li')).toBeTruthy();
    expect(started.querySelector('p')?.textContent).toBe('Click to add points; an area needs three.');
    expect(render({ value: { kind: 'line', points: POINTS } }).host.querySelector('p')).toBeNull();
  });

  it('edits through the measure it is given: kind, remove, undo, redo, clear, and what the pointer is on', () => {
    const measure = fake({ kind: 'line', points: POINTS });
    const { fixture, host } = render({ measure });
    const names = [...host.querySelectorAll('button')].map((button) => button.getAttribute('aria-label') ?? button.textContent?.trim());
    expect(names).toEqual(expect.arrayContaining(['Remove point 2', 'Undo', 'Redo', 'Clear']));
    host.querySelector<HTMLButtonElement>('button[aria-label="Remove point 2"]')?.click();
    host.querySelector<HTMLButtonElement>('button[aria-label="Undo"]')?.click();
    expect(measure.calls).toEqual(['remove 1', 'undo']);
    (host.querySelectorAll('li')[2] as HTMLElement).dispatchEvent(new MouseEvent('mouseenter'));
    fixture.detectChanges();
    expect(measure.hover()).toBe(1);
    expect(host.querySelectorAll('.ox-map-measure-panel-row-hot')).toHaveLength(1);
    (host.querySelector('ol') as HTMLElement).dispatchEvent(new MouseEvent('mouseleave'));
    expect(measure.hover()).toBeNull();
  });

  it('takes its words from the translation', () => {
    const { fixture, host } = render({ value: { kind: 'line', points: POINTS } });
    TestBed.inject(Optimus).setTranslation({ oxMapMeasurePanelStart: 'Begin' } as never);
    TestBed.tick();
    fixture.detectChanges();
    expect(host.querySelector('li')?.textContent).toContain('Begin');
  });
});
