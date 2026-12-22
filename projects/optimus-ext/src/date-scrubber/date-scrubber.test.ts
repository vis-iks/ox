import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { DATE_SCRUBBER_TRANSLATION_KEYS, OxDateScrubber, type DateScrubberMark } from './date-scrubber';

const MARKS: DateScrubberMark[] = [
  { key: '2026-02', at: Date.UTC(2026, 1, 10), top: 0 },
  { key: '2026-01', at: Date.UTC(2026, 0, 10), top: 100 },
  { key: '2025-12', at: Date.UTC(2025, 11, 10), top: 200 },
  { key: '2025-11', at: Date.UTC(2025, 10, 10), top: 300 },
  { key: '2024-05', at: Date.UTC(2024, 4, 10), top: 400 },
];

function render(inputs: Record<string, unknown> = {}) {
  const fixture = TestBed.createComponent(OxDateScrubber);
  const seeks: number[] = [];
  fixture.componentInstance.seek.subscribe((top) => seeks.push(top));
  const all = { marks: MARKS, scrollTop: 0, viewportHeight: 100, contentHeight: 500, locale: 'en', ...inputs };
  for (const [name, value] of Object.entries(all)) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  return { fixture, host, rail: host.querySelector('[role="slider"]') as HTMLElement, seeks };
}

function press(rail: HTMLElement, key: string): void {
  rail.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
}

describe('OxDateScrubber', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('is a slider over the months with the current one as its text', () => {
    const { rail } = render({ scrollTop: 300 });
    expect(rail.getAttribute('aria-valuemin')).toBe('0');
    expect(rail.getAttribute('aria-valuemax')).toBe('4');
    expect(rail.getAttribute('aria-valuenow')).toBe('3');
    expect(rail.getAttribute('aria-valuetext')).toBe('Nov 2025');
    expect(rail.tabIndex).toBe(0);
  });

  it('names months in the locale it is given', () => {
    const { rail } = render({ scrollTop: 100, locale: 'nl' });
    expect(rail.getAttribute('aria-valuetext')).toBe('jan 2026');
  });

  it('is empty without marks', () => {
    const { rail, seeks } = render({ marks: [] });
    expect(rail.getAttribute('aria-valuemax')).toBe('0');
    press(rail, 'ArrowDown');
    expect(seeks).toEqual([]);
  });

  it('moves a month with the arrows, a year with Page Up and Down, to the ends with Home and End', () => {
    const { rail, seeks } = render({ scrollTop: 100 });
    press(rail, 'ArrowDown');
    press(rail, 'ArrowUp');
    press(rail, 'PageDown');
    press(rail, 'End');
    press(rail, 'Home');
    expect(seeks).toEqual([200, 0, 200, 400, 0]);
  });

  it('goes to the start of this year, or the year before, with Page Up', () => {
    expect(
      (() => {
        const { rail, seeks } = render({ scrollTop: 200 });
        press(rail, 'PageUp');
        return seeks;
      })(),
    ).toEqual([0]);
    const { rail, seeks } = render({ scrollTop: 0 });
    press(rail, 'PageUp');
    expect(seeks).toEqual([0]);
  });

  it('prevents the default of the keys it handles only', () => {
    const { rail } = render();
    const handled = new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true });
    const other = new KeyboardEvent('keydown', { key: 'a', bubbles: true, cancelable: true });
    rail.dispatchEvent(handled);
    rail.dispatchEvent(other);
    expect(handled.defaultPrevented).toBe(true);
    expect(other.defaultPrevented).toBe(false);
  });

  it('draws a dot per month and a label per year', () => {
    const { host } = render();
    expect(host.querySelectorAll('.ox-date-scrubber-dot')).toHaveLength(5);
    expect([...host.querySelectorAll('.ox-date-scrubber-year')].map((el) => el.textContent?.trim())).toEqual(['2026', '2025', '2024']);
    expect(host.querySelector('.ox-date-scrubber-now')).not.toBeNull();
  });

  it('seeks on a click and while dragging, and shows the month under the pointer', () => {
    const { fixture, host, rail, seeks } = render();
    const box = rail.getBoundingClientRect();
    const at = (type: string, y: number) =>
      rail.dispatchEvent(new PointerEvent(type, { clientY: box.top + y, button: 0, pointerId: 1, bubbles: true }));
    at('pointerdown', 0);
    at('pointermove', 0);
    expect(seeks).toHaveLength(2);
    at('pointerup', 0);
    at('pointermove', 0);
    expect(seeks).toHaveLength(2);
    fixture.detectChanges();
    expect(host.querySelector('.ox-date-scrubber-bubble')?.textContent?.trim()).toBe('Feb 2026');
    rail.dispatchEvent(new PointerEvent('pointerleave'));
    fixture.detectChanges();
    expect(host.querySelector('.ox-date-scrubber-bubble')).toBeNull();
  });

  it('carries its class on the host and its parts', () => {
    const { host, rail } = render();
    expect(host.classList).toContain('ox-date-scrubber');
    expect(rail.classList).toContain('ox-date-scrubber-rail');
  });

  it('passes attributes through to an element with pt', () => {
    const { rail } = render({ pt: { rail: { 'data-test': 'rail' } } });
    expect(rail.getAttribute('data-test')).toBe('rail');
  });

  it('speaks "Jump to a date" by default', () => {
    expect(render().rail.getAttribute('aria-label')).toBe('Jump to a date');
  });

  it("takes its text from Optimus's translation, and follows a change", () => {
    const config = TestBed.inject(Optimus);
    config.setTranslation({ aria: { [DATE_SCRUBBER_TRANSLATION_KEYS.label]: 'Naar een datum springen' } } as never);
    const { fixture, rail } = render();
    expect(rail.getAttribute('aria-label')).toBe('Naar een datum springen');

    config.setTranslation({ aria: { [DATE_SCRUBBER_TRANSLATION_KEYS.label]: 'Go to a date' } } as never);
    fixture.detectChanges();
    expect(rail.getAttribute('aria-label')).toBe('Go to a date');
  });
});
