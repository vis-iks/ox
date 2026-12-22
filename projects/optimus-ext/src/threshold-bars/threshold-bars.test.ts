import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { OxThresholdBars, THRESHOLD_BARS_TRANSLATION_KEYS, type ThresholdBarItem, thresholdLevel, thresholdShare } from './threshold-bars';

const CPU: ThresholdBarItem = { id: 'cpu', label: 'CPU', value: 3.1, max: 4, warn: 0.7, danger: 0.9, trend: [0.4, 0.6, 0.78] };

function render(inputs: Record<string, unknown>) {
  const fixture = TestBed.createComponent(OxThresholdBars);
  for (const [name, value] of Object.entries({ locale: 'en', ...inputs })) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  return { fixture, host: fixture.nativeElement as HTMLElement };
}

describe('OxThresholdBars', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('finds the share and the level against the thresholds', () => {
    expect(thresholdShare(3, 4)).toBe(0.75);
    expect(thresholdShare(9, 4)).toBe(1);
    expect(thresholdShare(1, 0)).toBe(0);
    expect(thresholdLevel(0.5, 0.7, 0.9)).toBe('normal');
    expect(thresholdLevel(0.7, 0.7, 0.9)).toBe('warn');
    expect(thresholdLevel(0.95, 0.7, 0.9)).toBe('danger');
    expect(thresholdLevel(0.95)).toBe('normal');
  });

  it('draws a meter per item with its value as text', () => {
    const { host } = render({ items: [CPU, { id: 'mem', label: 'Memory', value: 2, max: 16 }] });
    const meters = host.querySelectorAll('[role="meter"]');
    expect(meters.length).toBe(2);
    expect(meters[0].getAttribute('aria-label')).toBe('CPU');
    expect(meters[0].getAttribute('aria-valuenow')).toBe('77.5');
    expect(meters[0].getAttribute('aria-valuetext')).toBe('78% · 3.1 / 4 · High');
    expect(meters[1].getAttribute('aria-valuetext')).toBe('13% · 2 / 16');
    expect(host.querySelectorAll('.ox-threshold-bars-row').length).toBe(2);
  });

  it('marks each threshold with a tick', () => {
    const { host } = render({ items: [CPU] });
    const ticks = host.querySelectorAll<HTMLElement>('.ox-threshold-bars-tick');
    expect(ticks.length).toBe(2);
    expect(ticks[0].style.left).toBe('70%');
    expect(ticks[1].style.left).toBe('90%');
    expect(ticks[1].classList).toContain('ox-threshold-bars-tick-danger');
    expect(render({ items: [{ id: 'a', label: 'A', value: 1, max: 2 }] }).host.querySelector('.ox-threshold-bars-tick')).toBeNull();
  });

  it('says it in an icon and a word, not only a colour, past a threshold', () => {
    const { host } = render({ items: [CPU, { ...CPU, id: 'hot', value: 3.8 }, { id: 'ok', label: 'OK', value: 1, max: 4 }] });
    const rows = host.querySelectorAll('.ox-threshold-bars-row');
    expect(rows[0].classList).toContain('ox-threshold-bars-row-warn');
    expect(rows[0].querySelector('.ox-threshold-bars-level')?.textContent).toBe('High');
    expect(rows[1].classList).toContain('ox-threshold-bars-row-danger');
    expect(rows[1].querySelector('.ox-threshold-bars-level')?.textContent).toBe('Critical');
    expect(rows[1].querySelector('.ox-threshold-bars-icon')?.getAttribute('aria-hidden')).toBe('true');
    expect(rows[2].querySelector('.ox-threshold-bars-icon')).toBeNull();
  });

  it('shows the trend as a sparkline unless showTrend is off or there is none', () => {
    expect(render({ items: [CPU] }).host.querySelectorAll('ox-sparkline').length).toBe(1);
    const off = render({ items: [CPU], showTrend: false });
    expect(off.host.querySelector('ox-sparkline')).toBeNull();
    expect(off.host.classList).toContain('ox-threshold-bars-no-trend');
    expect(render({ items: [{ id: 'a', label: 'A', value: 1, max: 2 }] }).host.querySelector('ox-sparkline')).toBeNull();
  });

  it('formats with what it is given', () => {
    const { host } = render({
      items: [{ id: 'a', label: 'A', value: 1, max: 2, format: (v: number) => `${v} GB` }, { id: 'b', label: 'B', value: 1, max: 2, amount: '1 of 2 cores' }],
      formatter: (s: number) => `${Math.round(s * 100)} per cent`,
    });
    const values = host.querySelectorAll('.ox-threshold-bars-amount');
    expect(values[0].textContent).toBe('1 GB / 2 GB');
    expect(values[1].textContent).toBe('1 of 2 cores');
    expect(host.querySelector('.ox-threshold-bars-percent')?.textContent).toBe('50 per cent');
  });

  it("takes the level words from Optimus's translation, and follows a change", () => {
    const config = TestBed.inject(Optimus);
    config.setTranslation({ [THRESHOLD_BARS_TRANSLATION_KEYS.warn]: 'Hoog' } as never);
    const { fixture, host } = render({ items: [CPU] });
    expect(host.querySelector('.ox-threshold-bars-level')?.textContent).toBe('Hoog');
    config.setTranslation({ [THRESHOLD_BARS_TRANSLATION_KEYS.warn]: 'Elevated' } as never);
    fixture.detectChanges();
    expect(host.querySelector('.ox-threshold-bars-level')?.textContent).toBe('Elevated');
  });

  it('passes attributes through to an element with pt', () => {
    expect(render({ items: [CPU], pt: { track: { 'data-test': 'track' } } }).host.querySelector('.ox-threshold-bars-track')?.getAttribute('data-test')).toBe('track');
  });
});
