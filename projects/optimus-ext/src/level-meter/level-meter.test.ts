import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { LEVEL_METER_TRANSLATION_KEYS, OxLevelMeter } from './level-meter';

function render(inputs: Record<string, unknown>): { host: HTMLElement; meter: HTMLElement } {
  const fixture = TestBed.createComponent(OxLevelMeter);
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  return { host, meter: host.querySelector('[role="meter"]') as HTMLElement };
}

describe('OxLevelMeter', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('is a meter with the level in per cent, clamped', () => {
    const { meter } = render({ level: 0.456 });
    expect(meter.getAttribute('aria-valuemin')).toBe('0');
    expect(meter.getAttribute('aria-valuemax')).toBe('100');
    expect(meter.getAttribute('aria-valuenow')).toBe('46');
    expect(meter.getAttribute('aria-valuetext')).toBe('46 %');
    expect(render({ level: 3 }).meter.getAttribute('aria-valuenow')).toBe('100');
    expect(render({ level: null }).meter.getAttribute('aria-valuenow')).toBe('0');
  });

  it('lights as many segments as the level asks, and the segment count is an input', () => {
    const { host } = render({ level: 0.5, segments: 10 });
    expect(host.querySelectorAll('.ox-level-meter-segment')).toHaveLength(10);
    expect(host.querySelectorAll('.ox-level-meter-segment-lit')).toHaveLength(5);
  });

  it('draws three dots for the dots variant, and a class on the host', () => {
    const { host } = render({ variant: 'dots', level: 1 });
    expect(host.classList).toContain('ox-level-meter-dots');
    expect(host.querySelectorAll('.ox-level-meter-dot')).toHaveLength(3);
    expect(host.querySelector('.ox-level-meter-segment')).toBeNull();
    expect((host.querySelectorAll('.ox-level-meter-dot')[1] as HTMLElement).style.height).toBe('100%');
  });

  it('shows it flat and says Muted when muted', () => {
    const { host, meter } = render({ level: 0.8, muted: true });
    expect(host.classList).toContain('ox-level-meter-muted');
    expect(host.querySelectorAll('.ox-level-meter-segment-lit')).toHaveLength(0);
    expect(meter.getAttribute('aria-valuenow')).toBe('0');
    expect(meter.getAttribute('aria-valuetext')).toBe('Muted');
  });

  it('uses the label it is given, else a default', () => {
    expect(render({ level: 0.1, label: 'Speaker' }).meter.getAttribute('aria-label')).toBe('Speaker');
    expect(render({ level: 0.1 }).meter.getAttribute('aria-label')).toBe('Level');
  });

  it("takes its texts from Optimus's translation, and follows a change", () => {
    const config = TestBed.inject(Optimus);
    config.setTranslation({ aria: { [LEVEL_METER_TRANSLATION_KEYS.label]: 'Microfoonniveau', [LEVEL_METER_TRANSLATION_KEYS.muted]: 'Gedempt' } } as never);
    const fixture = TestBed.createComponent(OxLevelMeter);
    fixture.componentRef.setInput('muted', true);
    fixture.detectChanges();
    const meter = (fixture.nativeElement as HTMLElement).querySelector('[role="meter"]') as HTMLElement;
    expect(meter.getAttribute('aria-label')).toBe('Microfoonniveau');
    expect(meter.getAttribute('aria-valuetext')).toBe('Gedempt');

    config.setTranslation({ aria: { [LEVEL_METER_TRANSLATION_KEYS.label]: 'Mic level', [LEVEL_METER_TRANSLATION_KEYS.muted]: 'Off' } } as never);
    fixture.detectChanges();
    expect(meter.getAttribute('aria-label')).toBe('Mic level');
    expect(meter.getAttribute('aria-valuetext')).toBe('Off');
  });

  it('stops its transitions under prefers-reduced-motion', () => {
    const { host } = render({ level: 0.5 });
    const css = Array.from(document.querySelectorAll('style')).map((s) => s.textContent ?? '').join('');
    expect(css).toMatch(/prefers-reduced-motion:\s*reduce/);
    expect(host.querySelector('.ox-level-meter-segment')).not.toBeNull();
  });

  it('passes attributes through to an element with pt', () => {
    const { meter, host } = render({ level: 0.5, pt: { meter: { 'data-test': 'm' }, segment: { 'data-seg': '1' } } });
    expect(meter.getAttribute('data-test')).toBe('m');
    expect(host.querySelector('.ox-level-meter-segment')?.getAttribute('data-seg')).toBe('1');
  });
});
