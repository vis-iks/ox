import { ExplorePage } from '../templates/explore';
import { openState } from '../templates/explore/hours';
import { Places } from '../templates/explore/places';
import { findWays, turnsOf } from '../templates/explore/router';
import { Timeline } from '../templates/explore/timeline';
import { Trip } from '../templates/explore/trip';
import { openPage } from '../testing/page';

async function open() {
  const opened = await openPage(ExplorePage);
  const { injector } = opened.fixture.debugElement;
  return { ...opened, places: injector.get(Places), trip: injector.get(Trip), timeline: injector.get(Timeline) };
}

describe('the explore app', () => {
  afterEach(() => vi.useRealTimers());

  it('suggests while you type, then lists and filters what fits', async () => {
    const { fixture, places, host } = await open();
    const all = places.found().length;
    expect(places.matches('koff').map((own) => own.title)).toContain('Koffie aan de Kade');
    expect(places.matches('museu')[0]).toMatchObject({ id: 'kind:Museums' });
    expect(places.matches('52.37, 4.89')[0].id).toContain('at:');
    places.choose(places.matches('museu')[0]);
    expect(places.found().length).toBeLessThan(all);
    places.filters.update((filters) => ({ ...filters, prices: [0] }));
    expect(places.found().map((own) => own.title)).toEqual(['Stadsarchief']);
    places.search('nothing like this');
    await fixture.whenStable();
    expect(host.textContent).toContain('Nothing found');
    places.reset();
    expect(places.found()).toHaveLength(all);
  });

  it('opens a place, and keeps your review until you take it back', async () => {
    const { fixture, places, host } = await open();
    places.show('rijks');
    await fixture.whenStable();
    expect(host.querySelector('ox-explore-place h2')?.textContent).toContain('Rijksmuseum');
    const before = places.place()!.data.reviews.length;
    places.review('rijks', 5, ' Go early. ', []);
    places.review('rijks', 4, 'Go early.', []);
    expect(places.place()!.data.reviews).toHaveLength(before + 1);
    expect(places.own(places.place()!)).toMatchObject({ stars: 4, text: 'Go early.' });
    places.removeReview('rijks');
    expect(places.own(places.place()!)).toBeUndefined();
  });

  it('keeps a place in a list of your own', async () => {
    const { fixture, places, host, press } = await open();
    places.show('kaas');
    const id = places.addList('Lunch near work');
    places.keep('kaas', [id]);
    expect(places.kept()).toEqual([id]);
    await press('Saved');
    await fixture.whenStable();
    expect(host.textContent).toContain('Lunch near work');
    places.removeList(id);
    expect(places.lists().some((list) => list.id === id)).toBe(false);
  });

  it('adds a missing place that you see at once', async () => {
    const { places } = await open();
    places.edit(null, [4.89, 52.37]);
    places.propose({ ...places.draft()!, title: 'Soup on the corner', category: 'Restaurants' });
    expect(places.place()).toMatchObject({ title: 'Soup on the corner', category: 'Restaurants' });
    expect(places.draft()).toBeNull();
  });

  it('finds the way past your stops, and follows it', async () => {
    const { fixture, places, trip } = await open();
    trip.to('Rijksmuseum', places.spot('rijks')!.position);
    trip.via('Boekhandel Regen', places.spot('boek')!.position);
    expect(trip.stops().map((stop) => stop.name)).toEqual(['Home', 'Boekhandel Regen', 'Rijksmuseum']);
    await fixture.whenStable();
    await vi.waitFor(() => expect(trip.state()).toBe('ready'), 3000);
    expect(Object.keys(trip.times()).length).toBeGreaterThan(2);
    trip.start();
    expect([trip.following(), trip.next()?.index]).toEqual([true, 1]);
    trip.jump(2);
    expect(trip.along()).toBeGreaterThan(0);
    trip.stop();
    expect(trip.following()).toBe(false);
  });

  it('gives turns that add up to the way, and other ways than the quickest', () => {
    const [quick, other] = findWays([[4.8772, 52.3702], [4.9049, 52.3702]], 'car');
    const turns = turnsOf(quick, 'work');
    expect(turns.at(-1)?.text).toBe('You are at work');
    expect(turns.reduce((sum, turn) => sum + turn.metres, 0)).toBeCloseTo(quick.legs.reduce((sum, leg) => sum + leg.metres, 0), 0);
    expect(other.seconds).toBeGreaterThanOrEqual(quick.seconds);
  });

  it('changes a day in the timeline, and adds up the week', async () => {
    const { timeline, fixture, press } = await open();
    await press('Timeline');
    timeline.step(-1);
    const [first] = timeline.visits();
    const count = timeline.visits().length;
    const id = timeline.save({ ...first, id: undefined, name: 'Sarphatipark', from: 720, to: 750 });
    expect(timeline.visits().some((visit) => visit.id === id)).toBe(true);
    timeline.remove(id);
    expect(timeline.visits().length).toBeLessThanOrEqual(count + 1);
    timeline.period.set('week');
    await fixture.whenStable();
    expect(timeline.totals().modes.reduce((sum, own) => sum + own.metres, 0)).toBeCloseTo(timeline.totals().metres, 3);
    timeline.period.set('day');
    timeline.removeDay();
    expect(timeline.visits()).toEqual([]);
  });

  it('says when a place closes soon, and when it opens again', () => {
    const week = Array.from({ length: 7 }, (_, day) => (day === 1 ? [] : [[540, 1020] as const]));
    const at = (day: number, hour: number, minute = 0) => new Date(2026, 2, 1 + day, hour, minute);
    expect(openState(week, at(2, 12))).toMatchObject({ open: true, soon: false, detail: 'Closes at 17:00' });
    expect(openState(week, at(2, 16, 30))).toMatchObject({ open: true, text: 'Closes soon' });
    expect(openState(week, at(0, 20))).toMatchObject({ open: false, detail: 'Opens Tuesday at 09:00' });
  });
});
