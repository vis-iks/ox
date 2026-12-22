import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { OxTimeRange, timeRangePresetKey } from './time-range';
import { presetRange, type TimeRange } from './time-range-model';

const AMS = 'Europe/Amsterdam';
/** 2026-10-10 09:42 in Amsterdam (CEST, UTC+2). */
const NOW = Date.UTC(2026, 9, 10, 7, 42);

function render(inputs: Record<string, unknown> = {}) {
  TestBed.resetTestingModule();
  const fixture = TestBed.createComponent(OxTimeRange);
  const base = { value: presetRange('1h', AMS), now: NOW, locale: 'en-GB' };
  for (const [name, value] of Object.entries({ ...base, ...inputs })) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  return { fixture, host: fixture.nativeElement as HTMLElement };
}

describe('OxTimeRange', () => {
  it('names the preset, the 24-hour range and the zone on its button', () => {
    const { host } = render();
    const button = host.querySelector('button') as HTMLButtonElement;
    expect(button.textContent).toContain('Last hour · 10 Oct 08:42 – 09:42');
    expect(button.getAttribute('aria-label')).toBe('Time range: Last hour · 10 Oct 08:42 – 09:42, Europe/Amsterdam (UTC+02:00)');
    expect(host.querySelector('.ox-time-range-zone')?.textContent).toBe('Europe/Amsterdam (UTC+02:00)');
  });

  it('hides the zone beside the button when asked, and shows an absolute range as its dates', () => {
    expect(render({ showZone: false }).host.querySelector('.ox-time-range-zone')).toBeNull();
    const custom: TimeRange = { from: '2026-10-09T21:00:00.000Z', to: '2026-10-09T23:00:00.000Z', timezone: AMS };
    expect(render({ value: custom }).host.querySelector('button')?.textContent).toContain('9 Oct 23:00 – 10 Oct 01:00');
  });

  it('opens the panel, marks the current preset and emits the preset picked', () => {
    const { fixture, host } = render();
    const emitted: TimeRange[] = [];
    fixture.componentInstance.onChange.subscribe((range) => emitted.push(range));
    (host.querySelector('button') as HTMLButtonElement).click();
    fixture.detectChanges();
    const panel = document.body.querySelector('.ox-time-range-panel') as HTMLElement;
    expect(panel).not.toBeNull();
    const buttons = Array.from(panel.querySelectorAll('.ox-time-range-presets button')) as HTMLButtonElement[];
    expect(buttons).toHaveLength(6);
    expect(buttons[1].getAttribute('aria-label')).toBe('Last hour ✓');
    buttons[4].click();
    expect(emitted).toEqual([presetRange('7d', AMS)]);
  });

  it('starts the custom fields from the range on screen and applies two fixed instants', async () => {
    const { fixture, host } = render();
    const emitted: TimeRange[] = [];
    fixture.componentInstance.onChange.subscribe((range) => emitted.push(range));
    (host.querySelector('button') as HTMLButtonElement).click();
    fixture.detectChanges();
    const form = document.body.querySelector('.ox-time-range-custom') as HTMLFormElement;
    await fixture.whenStable();
    fixture.detectChanges();
    const inputs = Array.from(form.querySelectorAll('input')) as HTMLInputElement[];
    expect(inputs.map((input) => input.value)).toEqual(['10/10/2026', '08:42', '10/10/2026', '09:42']);
    form.dispatchEvent(new Event('submit'));
    expect(emitted).toHaveLength(1);
    expect(emitted[0]).toEqual({ from: '2026-10-10T06:42:00.000Z', to: '2026-10-10T07:42:00.000Z', timezone: AMS });
  });

  it('takes its texts from Optimus translation', () => {
    TestBed.resetTestingModule();
    TestBed.inject(Optimus).setTranslation({ [timeRangePresetKey('1h')]: 'Laatste uur' } as never);
    const fixture = TestBed.createComponent(OxTimeRange);
    fixture.componentRef.setInput('value', presetRange('1h', AMS));
    fixture.componentRef.setInput('now', NOW);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('button')?.textContent).toContain('Laatste uur');
  });

  it('passes attributes through to an element with pt', () => {
    expect(render({ pt: { zone: { 'data-test': 'z' } } }).host.querySelector('.ox-time-range-zone')?.getAttribute('data-test')).toBe('z');
  });
});
