import { TestBed } from '@angular/core/testing';
import { OxBookingCard } from './booking-card';
import { type BookingCardData, bookingDays } from './booking-card-model';

const FLIGHT: BookingCardData = {
  kind: 'plane',
  title: 'KL 861',
  by: 'Skylark',
  from: { at: '2026-05-02T12:05', code: 'AMS', place: 'Amsterdam', detail: 'Gate E9' },
  to: { at: '2026-05-03T08:45', code: 'HND', place: 'Tokyo Haneda' },
  duration: '11 h 40 min',
  state: 'booked',
  code: 'K7QF2M',
  facts: [{ label: 'Seats', value: '21A, 21C' }],
  price: '€ 812',
  files: [{ name: 'boarding-pass.pdf', href: 'data:application/pdf,' }],
};
const HOTEL: BookingCardData = { kind: 'hotel', title: 'Hotel Kawabata', from: { at: '2026-05-03T15:00' }, to: { at: '2026-05-07' }, duration: '4 nights' };

function render(booking: BookingCardData, inputs: Record<string, unknown> = {}) {
  const fixture = TestBed.createComponent(OxBookingCard);
  for (const [name, value] of Object.entries({ booking, locale: 'en', ...inputs })) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  const ends = [...host.querySelectorAll('.ox-booking-card-end')].map((end) => end.textContent!.replace(/\s+/g, ' ').trim());
  return { fixture, host, ends, text: host.textContent!.replace(/\s+/g, ' ') };
}

describe('OxBookingCard', () => {
  beforeEach(() => TestBed.resetTestingModule());
  afterEach(() => vi.restoreAllMocks());

  it('shows a flight by its times, and says that it lands a day later', () => {
    const { ends, text, host } = render(FLIGHT);
    expect(ends[0]).toBe('12:05AMS AmsterdamSat, May 2Gate E9');
    expect(ends[1]).toContain('08:45+1');
    expect(ends[1]).toContain('1 days later');
    expect(text).toContain('11 h 40 min');
    expect(host.getAttribute('aria-label')).toBe('KL 861');
  });

  it('shows a room by its days, with the time under it', () => {
    const { ends } = render(HOTEL);
    expect(ends).toEqual(['Check inSun, May 315:00', 'Check outThu, May 7']);
    expect(bookingDays(HOTEL)).toBe(4);
  });

  it('is one moment without an end, and has no foot without anything in it', () => {
    const { ends, host } = render({ kind: 'table', title: 'Soba Minamoto', from: { at: '2026-05-04T19:30', place: 'Asakusa' } });
    expect(ends).toHaveLength(1);
    expect(ends[0]).toContain('19:30');
    expect(host.querySelector('.ox-booking-card-foot')).toBeNull();
    expect(host.querySelector('.ox-booking-card-way')).toBeNull();
  });

  it('says only what needs attention, unless it is asked to say all', () => {
    expect(render(FLIGHT).text).not.toContain('Booked');
    expect(render(FLIGHT, { showBooked: true }).text).toContain('Booked');
    expect(render({ ...FLIGHT, state: 'held' }).text).toContain('On hold');
    expect(render({ ...FLIGHT, state: 'cancelled' }).host.classList).toContain('ox-booking-card-cancelled');
  });

  it('copies the code, and says so', async () => {
    const write = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    const { fixture, host } = render(FLIGHT);
    const button = host.querySelector<HTMLButtonElement>('.ox-booking-card-code button')!;
    expect(button.getAttribute('aria-label')).toBe('Copy the booking code K7QF2M');
    button.click();
    await vi.waitFor(() => { fixture.detectChanges(); expect(button.getAttribute('aria-label')).toBe('Copied'); });
    expect(write).toHaveBeenCalledWith('K7QF2M');
  });

  it('opens from its title, and gives its files', () => {
    const { fixture, host } = render(FLIGHT, { openable: true });
    let opened = 0;
    fixture.componentInstance.onOpen.subscribe(() => (opened += 1));
    host.querySelector<HTMLButtonElement>('button.ox-booking-card-title')!.click();
    expect(opened).toBe(1);
    expect(host.querySelector('.ox-booking-card-files a')!.getAttribute('download')).toBe('boarding-pass.pdf');
  });
});
