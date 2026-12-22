import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { BULLET_METER_TRANSLATION_KEYS, OxBulletMeter } from './bullet-meter';

function render(inputs: Record<string, unknown>): { host: HTMLElement; meter: HTMLElement; fill: HTMLElement } {
  const fixture = TestBed.createComponent(OxBulletMeter);
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  return { host, meter: host.querySelector('[role="meter"]') as HTMLElement, fill: host.querySelector('.ox-bullet-meter-fill') as HTMLElement };
}

describe('OxBulletMeter', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('is a meter from 0 to the limit', () => {
    const { meter } = render({ value: 30, max: 78 });
    expect(meter.getAttribute('aria-valuemin')).toBe('0');
    expect(meter.getAttribute('aria-valuemax')).toBe('78');
    expect(meter.getAttribute('aria-valuenow')).toBe('30');
    expect(render({ value: null, max: 10 }).meter.getAttribute('aria-valuenow')).toBe('0');
  });

  it('sizes the fill and places the mark against the limit, clamped', () => {
    const { host, fill } = render({ value: 39, target: 65, max: 130 });
    expect(fill.style.width).toBe('30%');
    expect((host.querySelector('.ox-bullet-meter-mark') as HTMLElement).style.left).toBe('50%');
    expect(render({ value: 500, max: 100 }).fill.style.width).toBe('100%');
  });

  it('has no mark without a target', () => {
    expect(render({ value: 5, max: 10 }).host.querySelector('.ox-bullet-meter-mark')).toBeNull();
  });

  it('colours the fill by band, and a severity overrides it', () => {
    expect(render({ value: 60, target: 65, max: 78 }).fill.classList).toContain('ox-bullet-meter-fill-success');
    expect(render({ value: 72, target: 65, max: 78 }).fill.classList).toContain('ox-bullet-meter-fill-warn');
    expect(render({ value: 90, target: 65, max: 78 }).fill.classList).toContain('ox-bullet-meter-fill-danger');
    expect(render({ value: 5, max: 10 }).fill.classList).toContain('ox-bullet-meter-fill-success');
    expect(render({ value: 90, target: 65, max: 78, severity: 'primary' }).fill.classList).toContain('ox-bullet-meter-fill-primary');
  });

  it('uses the label and value text it is given, else defaults', () => {
    const given = render({ value: 72, max: 78, label: 'Asking price', valueText: '111 % of face value' });
    expect(given.meter.getAttribute('aria-label')).toBe('Asking price');
    expect(given.meter.getAttribute('aria-valuetext')).toBe('111 % of face value');
    const plain = render({ value: 1234.5, max: 2000, locale: 'en' });
    expect(plain.meter.getAttribute('aria-label')).toBe('Value against its limit');
    expect(plain.meter.getAttribute('aria-valuetext')).toBe('1,234.5 of 2,000');
    expect(render({ value: 3, max: 4, formatter: (n: number) => `${n} EUR` }).meter.getAttribute('aria-valuetext')).toBe('3 EUR of 4 EUR');
  });

  it('puts a class on the host and passes attributes through pt', () => {
    const { host, fill } = render({ value: 1, max: 2, pt: { root: { 'data-r': '1' }, fill: { 'data-f': '2' }, meter: { 'data-m': '3' } } });
    expect(host.classList).toContain('ox-bullet-meter');
    expect(host.getAttribute('data-r')).toBe('1');
    expect(fill.getAttribute('data-f')).toBe('2');
    expect(host.querySelector('[role="meter"]')?.getAttribute('data-m')).toBe('3');
  });

  it("takes its texts from Optimus's translation, and follows a change", () => {
    const config = TestBed.inject(Optimus);
    config.setTranslation({ aria: { [BULLET_METER_TRANSLATION_KEYS.label]: 'Waarde', [BULLET_METER_TRANSLATION_KEYS.value]: '{value} van {max}' } } as never);
    const fixture = TestBed.createComponent(OxBulletMeter);
    fixture.componentRef.setInput('value', 3);
    fixture.componentRef.setInput('max', 9);
    fixture.componentRef.setInput('locale', 'en');
    fixture.detectChanges();
    const meter = (fixture.nativeElement as HTMLElement).querySelector('[role="meter"]') as HTMLElement;
    expect(meter.getAttribute('aria-label')).toBe('Waarde');
    expect(meter.getAttribute('aria-valuetext')).toBe('3 van 9');
    config.setTranslation({ aria: { [BULLET_METER_TRANSLATION_KEYS.label]: 'Value', [BULLET_METER_TRANSLATION_KEYS.value]: '{value}/{max}' } } as never);
    fixture.detectChanges();
    expect(meter.getAttribute('aria-label')).toBe('Value');
    expect(meter.getAttribute('aria-valuetext')).toBe('3/9');
  });
});
