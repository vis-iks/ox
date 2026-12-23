import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TRANSIT_MODES, transitModeTokens } from 'optimus-ext/transit-line';
import { OxJourneyTimeline, OxJourneyTimelineDetails } from './journey-timeline';
import { type JourneyLeg, type JourneyStop, journeyMinutes, legEnds } from './journey-timeline-model';
import { journeyTimelineTokens } from './journey-timeline-tokens';

const stop = (name: string, planned: string, more: Partial<JourneyStop> = {}): JourneyStop => ({ name, time: { planned }, ...more });
const LEGS: readonly JourneyLeg[] = [
  { mode: 'walk', from: stop('Home', '08:00'), to: stop('A', '08:06'), durationMin: 6, distance: 480 },
  { mode: 'metro', line: 'E', from: stop('A', '08:08'), to: stop('B', '08:20'), durationMin: 12, stops: [stop('A1', '08:12'), stop('A2', '08:16', { live: 'next' })] },
  { mode: 'train', line: 'IC', headsign: 'Z', from: stop('B', '08:22', { platform: '4', plannedPlatform: '5' }), to: stop('C', '08:50'), durationMin: 28, transferMin: 2, alerts: ['Short train'] },
];
function render(inputs: Record<string, unknown> = {}) {
  const fixture = TestBed.createComponent(OxJourneyTimeline);
  for (const [name, value] of Object.entries({ legs: LEGS, locale: 'en', ...inputs })) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  return { fixture, host, names: () => [...host.querySelectorAll('.ox-journeytimeline-name')].map((name) => name.textContent), text: () => (host.textContent ?? '').replace(/\s+/g, ' ') };
}

describe('OxJourneyTimeline', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('shows the ends of a walk only where the journey starts or ends', () => {
    expect(LEGS.map((_, index) => legEnds(LEGS, index))).toEqual([{ from: true, to: false }, { from: true, to: true }, { from: true, to: true }]);
    expect(legEnds([{ mode: 'train' }, { mode: 'walk' }], 1)).toEqual({ from: false, to: true });
    expect(render().names()).toEqual(['Home', 'A', 'B', 'B', 'C']);
  });

  it('says how long the walk, the ride and the transfer are', () => {
    const { host, text } = render();
    for (const part of ['6 min Walk 480 m', '12 min', '2 min Short time to change', 'towards Z', 'Short train', 'was 5']) expect(text()).toContain(part);
    expect(host.querySelector('.ox-journeytimeline-tight')).toBeTruthy();
    expect(render({ tightBelow: 1 }).host.querySelector('.ox-journeytimeline-tight')).toBeNull();
  });

  it('folds the stops in between out, and keeps them out when only the times change', () => {
    const { fixture, host, names } = render();
    expect(host.querySelector('.ox-journeytimeline-stops')?.textContent).toBe('2 stops');
    const button = host.querySelector('button') as HTMLButtonElement;
    expect(button.getAttribute('aria-label')).toBe('Details of E');
    button.click();
    fixture.detectChanges();
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(names()).toContain('A1');
    fixture.componentRef.setInput('legs', LEGS.map((leg) => ({ ...leg, to: { ...leg.to, time: { ...leg.to.time, delay: 3 } } })));
    fixture.detectChanges();
    expect(names()).toContain('A1');
    fixture.componentRef.setInput('legs', LEGS.slice(1));
    fixture.detectChanges();
    expect(names()).not.toContain('A1');
  });

  it('says how you change and how long you wait, and counts the wait as time to change', () => {
    const legs = [LEGS[1], { ...LEGS[2], transferMin: 2, waitMin: 5, transferNote: 'Same platform' }];
    const { host, text } = render({ legs });
    expect(text()).toContain('2 min Same platform');
    expect(text()).toContain('5 min Wait');
    expect(host.querySelector('.ox-journeytimeline-tight')).toBeNull();
  });

  it('folds out to the facts and what is on board, and has no button when there is nothing more', () => {
    const { fixture, host, text } = render({ legs: [{ ...LEGS[2], crowding: 1, facts: [{ label: 'Seats', value: '215' }], amenities: [{ label: 'Toilet', short: 'WC' }] }] });
    expect(text()).not.toContain('Seats');
    (host.querySelector('button') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(host.querySelector('dl')?.textContent).toBe('Seats215');
    expect(host.querySelector('.ox-journeytimeline-amenity .p-hidden-accessible')?.textContent).toBe('Toilet');
    expect(render({ legs: [LEGS[2]] }).host.querySelector('button')).toBeNull();
  });

  it('puts your own details under the leg that asks for them', () => {
    @Component({
      imports: [OxJourneyTimeline, OxJourneyTimelineDetails],
      template: `<ox-journey-timeline [legs]="legs" stopsOpen><ng-template oxJourneyTimelineDetails let-leg><b>{{ leg.distance }}</b></ng-template></ox-journey-timeline>`,
    })
    class Host {
      readonly legs = [{ ...LEGS[0], details: true, waitMin: 2 }, LEGS[2]];
    }
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const own = (fixture.nativeElement as HTMLElement).querySelectorAll('b');
    expect([...own].map((each) => each.textContent)).toEqual(['480']);
    // Under the walk, before the wait.
    expect(own[0].closest('.ox-journeytimeline-row')?.nextElementSibling?.textContent).toContain('Wait');
  });

  it('sums the journey up when asked to', () => {
    expect(render().host.querySelector('.ox-journeytimeline-summary')).toBeNull();
    const summary = render({ showSummary: true }).host.querySelector('.ox-journeytimeline-summary')?.textContent?.replace(/\s+/g, ' ');
    for (const part of ['Departure 08:00', 'Arrival 08:50', '50 min', '1 transfer']) expect(summary).toContain(part);
    expect(journeyMinutes([{ ...LEGS[2], from: stop('X', '23:50'), to: stop('Y', '00:20', { time: { planned: '00:20', delay: 5 } }) }])).toBe(35);
    expect(journeyMinutes([{ ...LEGS[2], from: stop('X', '8:22 AM'), to: stop('Y', '8:50 AM') }])).toBe(30);
    expect(journeyMinutes([])).toBe(0);
  });

  it('marks the next stop of a trip under way', () => {
    const { host } = render({ stopsOpen: true });
    expect(host.querySelector('[aria-current="location"] .ox-journeytimeline-name')?.textContent).toBe('A2');
  });

  it("draws a ride in its line's own colour", () => {
    const { host } = render({ legs: [{ ...LEGS[1], color: '1C9AD6' }] });
    const leg = host.querySelector('.ox-journeytimeline-colored') as HTMLElement;
    expect(leg.style.getPropertyValue('--ox-journeytimeline-color')).toBe('#1C9AD6');
  });

  it('has the grounds of the modes that ox-transit-line has', () => {
    for (const scheme of ['light', 'dark'] as const) for (const mode of TRANSIT_MODES) expect(journeyTimelineTokens.colorScheme[scheme][mode].background).toBe(transitModeTokens[scheme][mode].background);
  });
});
