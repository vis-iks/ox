import type { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { OxTransitLine, OxTransitPlatform, OxTransitTime } from './transit-line';
import { TRANSIT_GLYPHS, TRANSIT_MODES, delayText, durationText, isTransitMode, trackChanged, transitColor, transitInk } from './transit-line-model';
import { transitLineTokens, transitModeTokens } from './transit-line-tokens';

function render<T>(type: Type<T>, inputs: Record<string, unknown>): HTMLElement {
  const fixture = TestBed.createComponent(type);
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}
const words = (host: HTMLElement): string => (host.textContent ?? '').replace(/\s+/g, ' ').trim();

describe('transit model', () => {
  it('writes a delay with its sign, and nothing when on time or unknown', () => {
    expect([3, -1, 0, null, undefined].map(delayText)).toEqual(['+3', '−1', '', '', '']);
  });

  it('sees a changed platform only when both are known', () => {
    expect(trackChanged('12', '11')).toBe(true);
    expect(trackChanged('12', '12')).toBe(false);
    expect(trackChanged('12', null)).toBe(false);
    expect(trackChanged(null, '12')).toBe(false);
  });

  it('writes a duration in minutes, and in hours from an hour on', () => {
    const texts = { minutes: '{minutes} min', hours: '{hours} h {minutes} min' };
    expect([5, 60, 67].map((minutes) => durationText(minutes, texts))).toEqual(['5 min', '1 h 0 min', '1 h 7 min']);
  });

  it('takes the colours of a feed and finds the text that reads on them', () => {
    expect(transitColor('1C9AD6')).toBe('#1C9AD6');
    expect(transitColor('var(--x)')).toBe('var(--x)');
    expect(transitInk('FFD400')).toBe('#000000');
    expect(transitInk('#003a78')).toBe('#ffffff');
    expect(transitInk('rebeccapurple')).toBe('#ffffff');
  });

  it('has an icon and colours in both schemes for every mode', () => {
    for (const mode of TRANSIT_MODES) {
      expect(TRANSIT_GLYPHS[mode].fill, mode).toMatch(/^M/);
      expect(transitModeTokens.light[mode], mode).toBeTruthy();
      expect(transitLineTokens.colorScheme.dark[mode], mode).toEqual(transitModeTokens.dark[mode]);
    }
    expect(isTransitMode('tram')).toBe(true);
    expect(isTransitMode('SUBWAY')).toBe(false);
  });
});

describe('OxTransitLine', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('says the vehicle before its line, and the vehicle alone without one', () => {
    expect(words(render(OxTransitLine, { mode: 'tram', line: '2' }))).toBe('Tram 2');
    expect(words(render(OxTransitLine, { mode: 'tram' }))).toBe('Tram');
  });

  it('still says the vehicle when only the icon is shown', () => {
    const host = render(OxTransitLine, { mode: 'bus', iconOnly: true });
    expect(host.querySelector('.ox-transitline-name')).toBeNull();
    expect(host.querySelector('.p-hidden-accessible')?.textContent).toBe('Bus');
  });

  it("wears the line's own colour, but not when cancelled", () => {
    const host = render(OxTransitLine, { mode: 'metro', line: 'B', color: 'FFD400' });
    expect(host.style.background).toContain('rgb(255, 212, 0)');
    expect(host.style.color).toBe('rgb(0, 0, 0)');
    const off = render(OxTransitLine, { mode: 'metro', line: 'B', color: 'FFD400', cancelled: true });
    expect(off.style.background).toBe('');
    expect(words(off)).toBe('Metro B cancelled');
  });

  it('follows the language', () => {
    const fixture = TestBed.createComponent(OxTransitLine);
    fixture.componentRef.setInput('mode', 'train');
    fixture.detectChanges();
    TestBed.inject(Optimus).setTranslation({ oxTransitTrain: 'Trein' } as never);
    fixture.detectChanges();
    expect(words(fixture.nativeElement as HTMLElement)).toBe('Trein');
  });
});

describe('OxTransitTime and OxTransitPlatform', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('shows the delay and reads it in words', () => {
    const host = render(OxTransitTime, { time: { planned: '08:18', delay: 4 } });
    expect(host.querySelector('[aria-hidden]')?.textContent).toBe('+4');
    expect(host.querySelector('.p-hidden-accessible')?.textContent).toBe('4 minutes late');
    expect(words(render(OxTransitTime, { time: { planned: '08:18', delay: -2 } }))).toContain('2 minutes early');
    expect(words(render(OxTransitTime, { time: { planned: '08:18' } }))).toBe('08:18');
  });

  it('shows no delay on a cancelled time', () => {
    expect(words(render(OxTransitTime, { time: { planned: '08:18', delay: 4 }, cancelled: true }))).toBe('08:18 cancelled');
  });

  it('strikes the planned platform through when it is another one', () => {
    const host = render(OxTransitPlatform, { platform: '12', planned: '11' });
    expect(host.querySelector('.ox-transitplatform-was')?.textContent).toBe('11');
    expect([...host.querySelectorAll('.p-hidden-accessible')].map((part) => part.textContent)).toEqual(['Platform', 'was 11']);
    expect(words(render(OxTransitPlatform, { platform: '12', planned: '12', showLabel: true }))).toBe('Platform 12');
  });
});
