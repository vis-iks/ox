import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { type BrushBucket, OxPeriodBrush, PERIOD_BRUSH_TRANSLATION_KEYS } from './period-brush';

const BUCKETS: BrushBucket[] = ['2026-01', '2026-02', '2026-03', '2026-04', '2026-05'].map((key, i) => ({ key, label: key, count: i * 2 }));

function render(inputs: Record<string, unknown> = {}) {
  const fixture = TestBed.createComponent(OxPeriodBrush);
  fixture.componentRef.setInput('buckets', BUCKETS);
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  const bars = host.querySelector('.ox-periodbrush-bars') as HTMLElement;
  return { fixture, host, bars, columns: () => Array.from(host.querySelectorAll('.ox-periodbrush-column')) as HTMLElement[] };
}

function pointer(target: HTMLElement, type: string, x: number): void {
  target.dispatchEvent(new PointerEvent(type, { clientX: x, pointerId: 1, bubbles: true }));
}

describe('OxPeriodBrush', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('draws one column per bucket, all inside while the period is open', () => {
    const { columns, host } = render();
    expect(columns()).toHaveLength(5);
    expect(columns().every((c) => c.classList.contains('ox-periodbrush-column-inside'))).toBe(true);
    expect(host.querySelector('.ox-periodbrush-range')?.textContent).toBe('All time');
  });

  it('marks the columns of a period and says it', () => {
    const { columns, host } = render({ from: '2026-02', until: '2026-04' });
    expect(columns().map((c) => c.classList.contains('ox-periodbrush-column-inside'))).toEqual([false, true, true, true, false]);
    expect(host.querySelector('.ox-periodbrush-range')?.textContent).toBe('2026-02 to 2026-04');
  });

  it('picks a period by dragging across the columns and opens the ends', () => {
    const { fixture, bars } = render();
    vi.spyOn(bars, 'getBoundingClientRect').mockReturnValue({ left: 0, width: 500 } as DOMRect);
    vi.spyOn(bars, 'setPointerCapture').mockImplementation(() => undefined);
    pointer(bars, 'pointerdown', 250);
    pointer(bars, 'pointermove', 350);
    pointer(bars, 'pointerup', 350);
    fixture.detectChanges();
    expect(fixture.componentInstance.from()).toBe('2026-03');
    expect(fixture.componentInstance.until()).toBe('2026-04');
    pointer(bars, 'pointerdown', 10);
    pointer(bars, 'pointermove', 490);
    expect(fixture.componentInstance.from()).toBeNull();
    expect(fixture.componentInstance.until()).toBeNull();
  });

  it('clears the period with the button', () => {
    const { fixture, host } = render({ from: '2026-02' });
    (host.querySelector('p-button button') as HTMLElement).click();
    fixture.detectChanges();
    expect(fixture.componentInstance.from()).toBeNull();
    expect(host.querySelector('p-button')).toBeNull();
  });

  it('has a range slider with named handles as the keyboard path', () => {
    const { host } = render({ from: '2026-02' });
    const handles = Array.from(host.querySelectorAll('[role=slider]')) as HTMLElement[];
    expect(handles.map((h) => h.getAttribute('aria-label'))).toEqual(['Period starts', 'Period ends']);
    expect(handles.map((h) => h.getAttribute('aria-valuetext'))).toEqual(['2026-02', '2026-05']);
  });

  it('says how many are undated, and takes its texts from Optimus translation', () => {
    TestBed.inject(Optimus).setTranslation({ [PERIOD_BRUSH_TRANSLATION_KEYS.undated]: '{count} zonder datum' } as never);
    const { host } = render({ undated: 3 });
    expect(host.querySelector('.ox-periodbrush-note')?.textContent).toBe('3 zonder datum');
  });
});
