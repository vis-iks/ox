import { TestBed } from '@angular/core/testing';
import { type JourneyCardData, OxJourneyCard } from './journey-card';

const JOURNEY: JourneyCardData = {
  departure: { planned: '08:18', delay: 4 },
  arrival: { planned: '09:21', delay: 0 },
  durationMin: 63,
  transfers: 1,
  legs: [{ mode: 'metro', line: 'E' }, { mode: 'train', line: 'Sprinter' }],
  platform: 'D',
  plannedPlatform: 'C',
  crowding: 1,
  fare: '€ 10.40',
};
function render(inputs: Record<string, unknown>) {
  const fixture = TestBed.createComponent(OxJourneyCard);
  for (const [name, value] of Object.entries({ journey: JOURNEY, ...inputs })) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  return { fixture, host, text: (host.textContent ?? '').replace(/\s+/g, ' ') };
}

describe('OxJourneyCard', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('says when, how long, with what, from where and for how much', () => {
    const { host, text } = render({});
    expect(host.querySelectorAll('ox-transit-line')).toHaveLength(2);
    for (const part of ['08:18', '4 minutes late', '09:21', '1 h 3 min', 'Metro', 'Sprinter', '1 transfer', 'was C', 'Quiet', '€ 10.40']) expect(text).toContain(part);
  });

  it('counts the transfers in words', () => {
    expect(render({ journey: { ...JOURNEY, transfers: 0 } }).text).toContain('Direct');
    expect(render({ journey: { ...JOURNEY, transfers: 3 } }).text).toContain('3 transfers');
  });

  it('is a plain box, a button or a link', () => {
    expect(render({}).host.querySelector('button, a')).toBeNull();
    const { fixture, host } = render({ selectable: true, selected: true });
    const button = host.querySelector('button') as HTMLButtonElement;
    expect(button.getAttribute('aria-pressed')).toBe('true');
    let pressed = 0;
    fixture.componentInstance.onSelect.subscribe(() => (pressed += 1));
    button.click();
    expect(pressed).toBe(1);
    expect(render({ href: '/trip/1' }).host.querySelector('a')?.getAttribute('href')).toBe('/trip/1');
  });

  it('says so when it is cancelled, without a delay or a platform', () => {
    const { host, text } = render({ journey: { ...JOURNEY, cancelled: true, notice: 'Take the bus' } });
    expect(text).toContain('Cancelled');
    expect(text).toContain('Take the bus');
    expect(text).not.toContain('+4');
    expect(host.querySelector('ox-transit-platform')).toBeNull();
  });
});
