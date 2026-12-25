import { TestBed } from '@angular/core/testing';
import { OxOpeningHours } from './opening-hours';
import { type OpeningSpan, isOpenDuring, openingSpansOn, openingStateAt } from './opening-hours-model';

/** A museum that is closed on Monday and open late on Friday. */
const MUSEUM: readonly OpeningSpan[] = [{ days: [2, 3, 4, 6, 7], from: '10:00', to: '18:00' }, { days: [5], from: '10:00', to: '21:00' }];
/** A bar that goes on after midnight. */
const BAR: readonly OpeningSpan[] = [{ days: [4, 5, 6], from: '18:00', to: '02:00' }];
/** Monday 5 to Sunday 11 October 2026. */
const at = (day: number, hour: number, minute = 0): Date => new Date(2026, 9, 4 + day, hour, minute);

async function render(inputs: Record<string, unknown>) {
  const fixture = TestBed.createComponent(OxOpeningHours);
  for (const [name, value] of Object.entries({ locale: 'en-GB', ...inputs })) fixture.componentRef.setInput(name, value);
  await fixture.whenStable();
  const host = fixture.nativeElement as HTMLElement;
  return { fixture, host, text: () => (host.textContent ?? '').replace(/\s+/g, ' ').trim() };
}

describe('opening hours', () => {
  it('knows when it closes, and when it opens again', () => {
    expect(openingStateAt(MUSEUM, at(2, 12))).toEqual({ open: true, changes: at(2, 18), soon: false });
    expect(openingStateAt(MUSEUM, at(2, 17, 15))).toEqual({ open: true, changes: at(2, 18), soon: true });
    expect(openingStateAt(MUSEUM, at(7, 19))).toEqual({ open: false, changes: at(9, 10), soon: false });
    expect(openingStateAt(MUSEUM, at(2, 9, 30)).soon).toBe(true);
  });

  it('goes on after midnight', () => {
    expect(openingStateAt(BAR, at(6, 1))).toEqual({ open: true, changes: at(6, 2), soon: true });
    expect(openingStateAt(BAR, at(4, 1)).open).toBe(false);
    expect(openingSpansOn(BAR, at(4, 0))).toEqual([{ from: 1080, to: 1560 }]);
  });

  it('never closes when it is open all day, every day', () => {
    expect(openingStateAt([{ days: [0, 1, 2, 3, 4, 5, 6], from: '00:00', to: '24:00' }], at(3, 23, 30))).toEqual({ open: true, changes: null, soon: false });
    expect(openingStateAt([], at(3, 12))).toEqual({ open: false, changes: null, soon: false });
  });

  it('takes a holiday before the day of the week', () => {
    const exceptions = [{ date: '2026-10-06', name: 'Holiday' }, { date: '2026-10-05', spans: [{ from: '12:00', to: '16:00' }] }];
    expect(openingStateAt(MUSEUM, at(2, 12), exceptions).open).toBe(false);
    expect(openingStateAt(MUSEUM, at(1, 12), exceptions)).toMatchObject({ open: true, changes: at(1, 16) });
  });

  it('says whether it is open during a whole visit', () => {
    expect(isOpenDuring(MUSEUM, at(2, 16), at(2, 18))).toBe(true);
    expect(isOpenDuring(MUSEUM, at(2, 17), at(2, 19))).toBe(false);
    expect(isOpenDuring(MUSEUM, at(1, 12), at(1, 13))).toBe(false);
  });
});

describe('OxOpeningHours', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('says it on one line, and shows the week when it is pressed', async () => {
    const { fixture, host, text } = await render({ hours: MUSEUM, now: at(5, 12) });
    const button = host.querySelector('button')!;
    expect(text()).toBe('Open until 21:00');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    button.click();
    await fixture.whenStable();
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect([...host.querySelectorAll('dt')].map((day) => day.textContent)).toEqual(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']);
    expect(host.querySelector('dd')!.textContent).toBe('Closed');
    expect(host.querySelector('dt.ox-opening-hours-today')!.textContent).toBe('Friday');
  });

  it('names the day when it does not open today', async () => {
    expect((await render({ hours: MUSEUM, now: at(1, 12) })).text()).toBe('Closed opens Tuesday at 10:00');
    expect((await render({ hours: MUSEUM, now: at(2, 8) })).text()).toBe('Closed opens at 10:00');
  });

  it('is plain text without collapsible, and begins the week on Sunday when asked', async () => {
    const { host } = await render({ hours: MUSEUM, now: at(2, 12), collapsible: false, expanded: true, firstDay: 0 });
    expect(host.querySelector('button')).toBeNull();
    expect(host.querySelector('dt')!.textContent).toBe('Sunday');
  });
});
