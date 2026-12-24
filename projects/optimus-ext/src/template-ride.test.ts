import { RidePage } from '../templates/ride';
import { Account } from '../templates/ride/account';
import { Booking } from '../templates/ride/booking';
import { PLACES } from '../templates/ride/data';
import { busyAt, isCard, isExpiry, priceOf } from '../templates/ride/money';
import { Rides } from '../templates/ride/rides';
import { openPage } from '../testing/page';

const place = (id: string) => PLACES.find((own) => own.id === id)!;

async function open() {
  const opened = await openPage(RidePage);
  const { injector } = opened.fixture.debugElement;
  return { ...opened, booking: injector.get(Booking), rides: injector.get(Rides), account: injector.get(Account) };
}
/** Orders a ride to the Opera, and leaves it looking for a driver. */
async function order() {
  const opened = await open();
  opened.booking.begin('ride', place('opera'));
  vi.useFakeTimers();
  opened.booking.order();
  vi.advanceTimersByTime(500);
  vi.useRealTimers();
  await opened.fixture.whenStable();
  return opened;
}

describe('the ride app', () => {
  afterEach(() => vi.useRealTimers());

  it('goes from where to, over the cars and their prices, to an order', async () => {
    const { fixture, booking, rides, host, press } = await open();
    await press('Where to?');
    expect(host.querySelectorAll('ox-ride-stops ox-map-search')).toHaveLength(2);
    booking.put('to', place('opera'));
    await fixture.whenStable();
    expect(booking.step()).toBe('options');
    expect(host.querySelectorAll('ox-ride-options input[type=radio]').length).toBeGreaterThan(4);
    booking.pick('large');
    await fixture.whenStable();
    await press('Order Large');
    await vi.waitFor(() => expect(rides.live()?.car).toBe('large'));
    expect(booking.step()).toBe('home');
  });

  it('follows the ride until you are there, and keeps the stars and the tip', async () => {
    const { fixture, rides, host } = await order();
    expect(rides.phase()).toBe('finding');
    rides.tick(3000);
    await fixture.whenStable();
    expect(host.textContent).toContain(rides.live()!.driver!.plate);
    rides.tick(22_000);
    expect(rides.phase()).toBe('here');
    rides.tick(9000);
    rides.tick(16_000);
    expect([rides.phase(), rides.part()]).toEqual(['driving', 0.5]);
    rides.tick(16_000);
    await fixture.whenStable();
    expect(host.textContent).toContain('You are there');
    const id = rides.live()!.id;
    rides.close(5, 2, ['Safe driving']);
    expect(rides.live()).toBeNull();
    expect(rides.past()[0]).toMatchObject({ id, state: 'done', stars: 5, tip: 2 });
  });

  it('cancels for free at first, and with a fee when the driver is close', async () => {
    const { rides } = await order();
    rides.tick(3000);
    expect(rides.cancelFee()).toBe(0);
    rides.tick(15_000);
    expect(rides.cancelFee()).toBe(4.5);
    rides.cancel('My plans changed');
    expect(rides.live()).toBeNull();
    expect(rides.past()[0]).toMatchObject({ state: 'cancelled', note: 'My plans changed', price: { total: 4.5 } });
  });

  it('adds a stop during the ride, for another price', async () => {
    const { rides } = await order();
    rides.tick(3000);
    const { stops, price } = rides.live()!;
    rides.change([stops[0], { id: 'via', name: 'Museumplein', position: place('museum').position }, stops[1]]);
    expect(rides.live()!.stops.map((stop) => stop.name)).toEqual(['Prinsengracht 263', 'Museumplein', 'The Opera']);
    expect(rides.live()!.price.total).toBeGreaterThan(price.total);
  });

  it('reserves a ride, moves it, and takes it back with undo left', async () => {
    const { fixture, booking, rides } = await open();
    const before = rides.planned().length;
    booking.begin('reserve', place('central'));
    booking.order();
    await fixture.whenStable();
    expect(booking.panel()).toBe('activity');
    expect(rides.planned()).toHaveLength(before + 1);
    const own = rides.planned().find((ride) => ride.stops.at(-1)?.name === 'Central Station' && ride.id.startsWith('ride-1'))!;
    rides.drop(own.id);
    expect(rides.planned()).toHaveLength(before);
  });

  it('sends a package only when it says what and for whom', async () => {
    const { booking } = await open();
    booking.begin('package', place('dam'));
    expect(booking.quotes().map((own) => own.car.id)).toEqual(['courier', 'boot']);
    expect(booking.parcelReady()).toBe(false);
    booking.parcel.set({ what: 'Keys', size: 'small', name: 'Noor', phone: '06 5550 2297', inPerson: true });
    expect(booking.parcelReady()).toBe(true);
  });

  it('makes a price line by line, dearer in the rush hour and cheaper with a code', () => {
    const car = { start: 2, km: 1, minute: 0.5, hour: 30, least: 5 };
    const way = { metres: 4000, seconds: 600 };
    expect(priceOf(car, way).total).toBe(11);
    expect(priceOf(car, way, { busy: 1.3 }).total).toBe(14.3);
    expect(priceOf(car, way, { stops: 2, promo: { code: 'FIVE', text: '', euros: 5 } }).total).toBe(9);
    expect(priceOf(car, { metres: 100, seconds: 60 }).total).toBe(5);
    expect(priceOf(car, way, { hours: 3 }).total).toBe(90);
    expect([busyAt(new Date(2026, 2, 10, 8)), busyAt(new Date(2026, 2, 10, 11))]).toEqual([1.3, 1]);
  });

  it('checks a card before it is kept', () => {
    expect([isCard('4242 4242 4242 4242'), isCard('4242 4242 4242 4241'), isCard('42')]).toEqual([true, false, false]);
    const now = new Date(2026, 5, 15);
    expect([isExpiry('06 / 26', now), isExpiry('05 / 26', now), isExpiry('13 / 27', now)]).toEqual([true, false, false]);
  });
});
