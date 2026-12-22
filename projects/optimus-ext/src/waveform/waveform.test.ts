import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { OxWaveform, WAVEFORM_TRANSLATION_KEYS, formatWaveformTime, waveformKey } from './waveform';

function render(inputs: Record<string, unknown>): { fixture: ReturnType<typeof TestBed.createComponent<OxWaveform>>; host: HTMLElement; slider: HTMLElement } {
  const fixture = TestBed.createComponent(OxWaveform);
  const all = { peaks: [0.2, 0.8, 0.5, 1], duration: 100, ...inputs };
  for (const [name, value] of Object.entries(all)) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  return { fixture, host, slider: host.querySelector('[role=slider]') as HTMLElement };
}

function press(slider: HTMLElement, key: string, shiftKey = false): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true });
  slider.dispatchEvent(event);
  return event;
}

describe('OxWaveform', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('is a focusable slider with a range, a value and a spoken position', () => {
    const { slider } = render({ position: 65 });
    expect(slider.getAttribute('tabindex')).toBe('0');
    expect(slider.getAttribute('aria-valuemin')).toBe('0');
    expect(slider.getAttribute('aria-valuemax')).toBe('100');
    expect(slider.getAttribute('aria-valuenow')).toBe('65');
    expect(slider.getAttribute('aria-valuetext')).toBe('1:05 of 1:40');
    expect(slider.getAttribute('aria-label')).toBe('Waveform and position');
  });

  it('prefers the ariaLabel and the formatter it is given', () => {
    const { slider } = render({ position: 5, ariaLabel: 'Track', formatter: (s: number) => `${s}s` });
    expect(slider.getAttribute('aria-label')).toBe('Track');
    expect(slider.getAttribute('aria-valuetext')).toBe('5s of 100s');
  });

  it('draws one bar per peak, twice (all and played)', () => {
    const { host } = render({});
    expect(host.querySelectorAll('.ox-waveform-bars')).toHaveLength(2);
    expect(host.querySelectorAll('.ox-waveform-bar')).toHaveLength(8);
    expect(host.querySelector('.ox-waveform-played')).not.toBeNull();
  });

  it('seeks with the keys and says what a key does', () => {
    const { fixture, slider } = render({ position: 50 });
    const seeks: number[] = [];
    fixture.componentInstance.seek.subscribe((s) => seeks.push(s));
    expect(press(slider, 'ArrowRight').defaultPrevented).toBe(true);
    press(slider, 'ArrowLeft', true);
    press(slider, 'PageUp');
    press(slider, 'Home');
    press(slider, 'End');
    expect(press(slider, 'q').defaultPrevented).toBe(false);
    expect(seeks).toEqual([55, 35, 80, 0, 100]);
    expect(waveformKey('PageUp', 90, 100)).toBe(100);
    expect(waveformKey('x', 1, 100)).toBeNull();
  });

  it('seeks to where a click lands, and ignores it when disabled', () => {
    const { fixture, slider } = render({});
    const seeks: number[] = [];
    fixture.componentInstance.seek.subscribe((s) => seeks.push(s));
    const rect = { left: 10, width: 200 } as DOMRect;
    vi.spyOn(slider, 'getBoundingClientRect').mockReturnValue(rect);
    slider.dispatchEvent(new PointerEvent('pointerdown', { clientX: 110, button: 0, bubbles: true }));
    slider.dispatchEvent(new PointerEvent('pointermove', { clientX: 210, bubbles: true }));
    slider.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    slider.dispatchEvent(new PointerEvent('pointermove', { clientX: 60, bubbles: true }));
    expect(seeks).toEqual([50, 100]);

    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();
    slider.dispatchEvent(new PointerEvent('pointerdown', { clientX: 60, button: 0, bubbles: true }));
    press(slider, 'Home');
    expect(seeks).toEqual([50, 100]);
    expect(slider.getAttribute('aria-disabled')).toBe('true');
    expect((fixture.nativeElement as HTMLElement).classList).toContain('ox-waveform-disabled');
  });

  it('shades regions and draws markers at their place, with labels', () => {
    const { host } = render({ regions: [{ start: 20, end: 60, label: 'Chorus' }], markers: [{ time: 75, label: 'Bridge' }] });
    const region = host.querySelector('.ox-waveform-region') as HTMLElement;
    expect(region.style.left).toBe('20%');
    expect(region.style.width).toBe('40%');
    expect(region.textContent).toContain('Chorus');
    const marker = host.querySelector('.ox-waveform-marker') as HTMLElement;
    expect(marker.style.left).toBe('75%');
    expect(marker.textContent).toContain('Bridge');
  });

  it('moves the playhead and clips the played bars to the position', () => {
    const { host } = render({ position: 25 });
    expect((host.querySelector('.ox-waveform-playhead') as HTMLElement).style.left).toBe('25%');
    expect(host.querySelector('clipPath rect')?.getAttribute('width')).toBe('3');
  });

  it('carries its classes on the host', () => {
    const { host } = render({});
    expect(host.classList).toContain('ox-waveform');
    expect(host.classList).not.toContain('ox-waveform-disabled');
  });

  it('passes attributes through to an element with pt', () => {
    const { host, slider } = render({ pt: { surface: { 'data-test': 'wave' }, playhead: { 'data-head': '1' } } });
    expect(slider.getAttribute('data-test')).toBe('wave');
    expect(host.querySelector('.ox-waveform-playhead')?.getAttribute('data-head')).toBe('1');
  });

  it("takes its texts from Optimus's translation, and follows a change", () => {
    const config = TestBed.inject(Optimus);
    config.setTranslation({
      aria: { [WAVEFORM_TRANSLATION_KEYS.label]: 'Golfvorm en positie', [WAVEFORM_TRANSLATION_KEYS.valueText]: '{position} van {duration}' },
    } as never);
    const { fixture, slider } = render({ position: 5 });
    expect(slider.getAttribute('aria-label')).toBe('Golfvorm en positie');
    expect(slider.getAttribute('aria-valuetext')).toBe('0:05 van 1:40');

    config.setTranslation({ aria: { [WAVEFORM_TRANSLATION_KEYS.valueText]: '{position} / {duration}' } } as never);
    fixture.detectChanges();
    expect(slider.getAttribute('aria-valuetext')).toBe('0:05 / 1:40');
    expect(formatWaveformTime(3725)).toBe('62:05');
  });
});
