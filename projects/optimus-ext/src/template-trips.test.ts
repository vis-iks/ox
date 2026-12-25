import { By } from '@angular/platform-browser';
import { OxItinerary } from 'optimus-ext/itinerary';
import { OxMap } from 'optimus-ext/map';
import { TripsPage } from '../templates/trips';
import { Atlas } from '../templates/trips/atlas';
import { Bookings } from '../templates/trips/bookings';
import { Costs } from '../templates/trips/costs';
import { toCsv } from '../templates/trips/csv';
import { type Spot, dayTotals, momentOf, planDay } from '../templates/trips/day';
import { Desk } from '../templates/trips/desk';
import { Journal } from '../templates/trips/journal';
import type { Place, Stop, Whereabouts } from '../templates/trips/model';
import { RATES, balancesOf, evenly, money, partsOf } from '../templates/trips/money';
import { shortestOrder } from '../templates/trips/order';
import { Plan } from '../templates/trips/plan';
import { wayBetween } from '../templates/trips/routes';
import { Talk } from '../templates/trips/talk';
import { Things } from '../templates/trips/things';
import { Trips } from '../templates/trips/trips';
import { Whole } from '../templates/trips/whole';
import { nightsWithoutBed, warningsOf } from '../templates/trips/warnings';
import { addDays, away, daysBetween, distance, isDay, lasting, listed, span, today } from '../templates/trips/words';
import { openPage } from '../testing/page';

type Viewer = 'mila' | 'sem' | 'inez';

async function open(place: Whereabouts = { page: 'trip', trip: 'japan', tab: 'plan' }, viewer: Viewer = 'mila') {
  const own = await openPage(TripsPage);
  const { injector } = own.fixture.debugElement;
  const [desk, trips, plan] = [injector.get(Desk), injector.get(Trips), injector.get(Plan)];
  const stable = () => own.fixture.whenStable();
  const go = async (next: Whereabouts) => { desk.place.set(next); await stable(); };
  /** The text of a part of the page, on one line. */
  const text = (selector: string) => own.host.querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  const undo = async () => { await stable(); expect(desk.message()?.action?.label).toBe('Undo'); await own.press('Undo'); };
  const type = async (selector: string, words: string) => {
    const field = document.querySelector<HTMLInputElement>(selector)!;
    field.value = words;
    field.dispatchEvent(new Event('input'));
    await stable();
  };
  const key = async (name: string, on: HTMLElement = document.body) => { on.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true })); await stable(); };
  /** A button of the dialog that is open. */
  const answer = async (words: string) => { [...document.querySelectorAll<HTMLElement>('[role=dialog] button')].find((button) => button.textContent!.trim() === words)!.click(); await stable(); };
  const japan = () => trips.get('japan')!;
  /** The days of the trip on the screen count from 0. */
  const day = (at: number, trip = 'japan') => addDays(trips.get(trip)!.from!, at);
  const titles = (where: string, trip = 'japan') => plan.of(trip).filter((stop) => stop.where === where).map((stop) => plan.titleOf(stop));
  const stop = (title: string, trip = 'japan') => plan.of(trip).find((one) => plan.titleOf(one) === title)!;
  desk.become(viewer);
  await go(place);
  return { ...own, atlas: injector.get(Atlas), bookings: injector.get(Bookings), costs: injector.get(Costs), desk, journal: injector.get(Journal), plan, talk: injector.get(Talk), things: injector.get(Things), trips, whole: injector.get(Whole), stable, go, text, undo, type, key, answer, japan, day, titles, stop };
}

const HOURS = [{ days: [2, 3, 4, 5, 6, 0], from: '09:30', to: '17:00' }];
const spot = (id: string, at: readonly [number, number] | null, more: Partial<Spot> = {}, place: Partial<Place> = {}): Spot => ({
  stop: { id, means: null } as Stop, title: id, place: at ? ({ id, name: id, at, ...place } as Place) : null, booking: null, enter: at, exit: at, fixed: null, early: 0, minutes: 60, ...more,
});

describe('TripsPage', () => {
  describe('the plan', () => {
    it('opens on the trip that comes, with every day and what will not work', async () => {
      const { host, text, plan, day } = await open();
      expect(text('ox-trips-plan-panel h2')).toBe('Tokyo and Kyoto');
      expect(plan.days()).toHaveLength(11);
      expect(host.querySelectorAll('ox-trips-day')).toHaveLength(13);
      expect(plan.warnings().map(({ kind, day: own }) => [kind, daysBetween(day(0), own)])).toEqual([['closed', 2], ['late', 4], ['hold', 6]]);
    });

    it('adds a place that you search, at the end of the day', async () => {
      const { atlas, plan, japan, day, titles } = await open();
      const [found] = atlas.find('meiji', japan().cities);
      expect(found.name).toMatch(/^Meiji/);
      const made = plan.add(japan(), day(3), found);
      expect(titles(day(3)).at(-1)).toBe(found.name);
      expect(made).toMatchObject({ by: 'mila', minutes: found.stay, at: null });
    });

    it('finds places without their accents, the cities of the trip first', async () => {
      const { atlas } = await open();
      expect(atlas.find('sao jorge', ['lisbon'])[0].name).toBe('Castelo de São Jorge');
      expect(atlas.find('sao jorge', ['tokyo'])).toEqual([]);
      expect(atlas.find('zzz')).toEqual([]);
    });

    it('moves a stop within a day, and to another day with a way back', async () => {
      const { fixture, plan, stop, titles, day, undo, stable } = await open();
      const lists = fixture.debugElement.queryAll(By.directive(OxItinerary));
      const from = lists.find((own) => (own.componentInstance as OxItinerary).listId() === day(2))!;
      const { id } = stop('Ueno Park');
      from.triggerEventHandler('onMove', { id, from: day(2), to: day(2), fromIndex: 1, toIndex: 0 });
      expect(titles(day(2))[0]).toBe('Ueno Park');
      const before = titles(day(3));
      from.triggerEventHandler('onMove', { id, from: day(2), to: day(3), fromIndex: 0, toIndex: 1 });
      await stable();
      expect(titles(day(3))[1]).toBe('Ueno Park');
      expect(plan.get(id)!.where).toBe(day(3));
      await undo();
      expect(titles(day(3))).toEqual(before);
      expect(titles(day(2))[0]).toBe('Ueno Park');
    });

    it('goes over the edge of a day with the keyboard', async () => {
      const { plan, titles, day } = await open();
      const [first] = plan.byWhere().get(day(3))!;
      plan.step({ id: first.stop.id, from: day(3), past: 'start' });
      expect(titles(day(2)).at(-1)).toBe(first.title);
    });

    it('takes a stop out and puts it back in its place', async () => {
      const { plan, stop, titles, day, undo } = await open();
      const before = titles(day(2));
      plan.remove(stop('Ameyoko').id);
      expect(titles(day(2))).not.toContain('Ameyoko');
      await undo();
      expect(titles(day(2))).toEqual(before);
    });

    it('sorts a day into the shortest way, and leaves what is agreed', async () => {
      const { plan, japan, day, titles, undo } = await open();
      const mixed = ['Akihabara', 'Kissa Hoshino', 'Yanaka Ginza', 'Ueno Park', 'Ameyoko', 'Tokyo National Museum'];
      plan.stops.update((all) => [...all.filter(({ trip, where }) => trip !== 'japan' || where !== day(2)), ...mixed.map((title) => all.find((own) => own.trip === 'japan' && plan.titleOf(own) === title)!)]);
      const { before, after } = plan.shortest(japan(), day(2));
      expect(after.minutes).toBeLessThan(before.minutes);
      plan.sort(japan(), day(2));
      expect(titles(day(2))).not.toEqual(mixed);
      expect([...titles(day(2))].sort()).toEqual([...mixed].sort());
      await undo();
      expect(titles(day(2))).toEqual(mixed);
    });

    it('knows better days for a museum that is closed', async () => {
      const { plan, japan, stop, day } = await open();
      const better = plan.betterDays(japan(), stop('Tokyo National Museum'));
      expect(better).toContain(day(3));
      expect(better).not.toContain(day(2));
      expect(better).not.toContain(day(8));
    });

    it('puts a day back in a list, without what is booked', async () => {
      const { plan, japan, day, titles, undo } = await open();
      plan.clear(japan(), day(3));
      expect(titles(day(3))).toEqual(['Museum of Light', 'Sushi Hachiro']);
      expect(titles('maybe')).toEqual(expect.arrayContaining(['Tsukiji Outer Market', 'Ginza']));
      await undo();
      expect(titles(day(3))).toHaveLength(5);
    });

    it('marks the same stop in the plan and on the map', async () => {
      const { atlas, stop, stable, host } = await open();
      atlas.hovered.set(stop('Senso-ji').id);
      await stable();
      expect(host.querySelector('.ox-itinerary-active')?.textContent).toContain('Senso-ji');
      expect(host.querySelector('.ox-itinerary-active [data-itinerary-marker]')?.getAttribute('data-itinerary-marker')).toBe(atlas.hovered());
    });

    it('puts another stop first on the map of a day', async () => {
      const { atlas, plan, day, stop, stable, host } = await open();
      atlas.focus.set(day(3));
      const pins = () => [...host.querySelectorAll('ox-trips-map .maplibregl-marker .pin')].map((pin) => pin.getAttribute('aria-label')!).sort();
      await vi.waitFor(() => expect(pins().length).toBeGreaterThan(1), { timeout: 8000 });
      const before = pins().length;
      const { id, where } = stop('Senso-ji');
      plan.move({ id, from: where, to: day(3), fromIndex: 0, toIndex: 0 });
      await stable();
      await vi.waitFor(() => expect(pins()).toHaveLength(before + 1), { timeout: 4000 });
      expect(pins()[0]).toBe('1, Senso-ji');
    });

    it('leaves the map where it is when only the name of the trip changes', async () => {
      const { fixture, trips, stable } = await open();
      const map = fixture.debugElement.query(By.directive(OxMap)).componentInstance as OxMap;
      // The map starts at a city, at 11, and then the whole trip comes into sight.
      await vi.waitFor(() => expect(map.camera()?.zoom).toBeLessThan(11), { timeout: 5000 });
      map.camera.set({ center: [135.77, 35], zoom: 14 });
      trips.update('japan', { name: 'Something else' });
      await stable();
      expect(map.camera()).toEqual({ center: [135.77, 35], zoom: 14 });
    });

    it('opens the card of a stop and closes it with Escape', async () => {
      const { atlas, stop, stable, host, key } = await open();
      atlas.selected.set(stop('Senso-ji').id);
      await stable();
      expect(host.querySelector('ox-side-sheet:has(ox-trips-place-card)')?.textContent).toContain('Senso-ji');
      await key('Escape');
      expect(atlas.selected()).toBeNull();
    });
  });

  describe('bookings', () => {
    it('stand on the right days, with the bed of every night', async () => {
      const { bookings, titles, day } = await open({ page: 'trip', trip: 'japan', tab: 'bookings' });
      expect(bookings.current()).toHaveLength(9);
      expect(titles(day(1))[0]).toBe('Flight SK 861');
      expect(bookings.bed('japan', day(2))?.title).toBe('Hotel Kawabata');
      expect(bookings.bed('japan', day(5))?.title).toBe('Ryokan Shirakumo');
      expect(bookings.bed('japan', day(10))).toBeNull();
    });

    it('take their stops along when they move, and when they go', async () => {
      const { bookings, plan, titles, day, undo } = await open();
      const table = bookings.get('jp-sushi')!;
      plan.follow(bookings.save({ ...table, from: { ...table.from, at: `${day(4)}T20:00` } }));
      expect(titles(day(3))).not.toContain('Sushi Hachiro');
      expect(titles(day(4))).toContain('Sushi Hachiro');
      expect(plan.of('japan').find(({ booking }) => booking === 'jp-sushi')!.at).toBe('20:00');
      plan.removeBooking(bookings.get('jp-sushi')!);
      expect(titles(day(4))).not.toContain('Sushi Hachiro');
      await undo();
      expect(titles(day(4))).toContain('Sushi Hachiro');
      expect(bookings.get('jp-sushi')).not.toBeNull();
    });

    it('stop warning once they are confirmed', async () => {
      const { bookings, plan } = await open();
      expect(plan.warnings().some(({ kind }) => kind === 'hold')).toBe(true);
      bookings.confirm(bookings.get('jp-aoyagi')!);
      expect(plan.warnings().some(({ kind }) => kind === 'hold')).toBe(false);
    });
  });

  describe('costs', () => {
    it('say who owes whom, and it adds up', async () => {
      const { costs } = await open({ page: 'trip', trip: 'japan', tab: 'costs' });
      const own = Object.values(costs.balances());
      expect(own.reduce((all, { open: left }) => all + left, 0)).toBeCloseTo(0, 1);
      expect(own.reduce((all, { paid }) => all + paid, 0)).toBeCloseTo(costs.total(), 1);
      expect(costs.debts().every(({ to }) => to === 'mila')).toBe(true);
      expect(costs.debts()).toHaveLength(3);
    });

    it('are settled by paying back, until that is undone', async () => {
      const { costs, japan, undo } = await open({ page: 'trip', trip: 'japan', tab: 'costs' });
      const [debt] = costs.debts();
      costs.pay(japan(), debt.from, debt.to, debt.amount);
      expect(costs.debts()).toHaveLength(2);
      await undo();
      expect(costs.debts()).toHaveLength(3);
    });

    it('come back after they are removed', async () => {
      const { costs, undo } = await open({ page: 'trip', trip: 'japan', tab: 'costs' });
      const before = costs.total();
      costs.remove(costs.current()[0]);
      expect(costs.total()).toBeLessThan(before);
      await undo();
      expect(costs.total()).toBeCloseTo(before);
    });
  });

  describe('who may what', () => {
    it('shows somebody who only looks no way to change the plan', async () => {
      const { host, trips, plan, stop, titles, day } = await open(undefined, 'inez');
      expect(trips.mayEdit()).toBe(false);
      expect(host.querySelector('ox-trips-place-field')).toBeNull();
      const before = titles(day(2));
      plan.remove(stop('Ameyoko').id);
      plan.moveTo(stop('Ameyoko').id, day(3));
      expect(titles(day(2))).toEqual(before);
    });

    it('lets everybody vote and write', async () => {
      const { plan, talk, stop, desk } = await open(undefined, 'inez');
      const { id } = stop('Senso-ji');
      const votes = plan.get(id)!.votes.length;
      plan.vote(id);
      expect(plan.get(id)!.votes).toHaveLength(votes + 1);
      plan.vote(id);
      expect(plan.get(id)!.votes).toHaveLength(votes);
      talk.say(plan.get(id)!, 'Go before eight.');
      expect(talk.of(id).at(-1)).toMatchObject({ by: 'inez', text: 'Go before eight.' });
      desk.become('mila');
      expect(desk.news()[0].title).toContain('Inez');
    });

    it('hides trips from who is not in them', async () => {
      const { trips, go, text } = await open(undefined, 'inez');
      expect(trips.all().map(({ id }) => id)).not.toContain('scotland');
      await go({ page: 'trip', trip: 'scotland', tab: 'plan' });
      expect(text('ox-trips-home h2')).toBe('Now');
    });

    it('invites by address, changes a right and takes somebody out', async () => {
      const { trips, japan, desk, undo } = await open();
      expect(trips.invite(japan(), 'noor.jansen@post.example', 'look')).toBe('Noor Jansen');
      const { person } = japan().members.at(-1)!;
      expect(trips.travellers(japan())).not.toContain(person);
      trips.setRight(japan(), person, 'edit');
      expect(trips.travellers(japan())).toContain(person);
      trips.invite(japan(), 'noor.jansen@post.example', 'edit');
      expect(japan().members.filter((own) => own.person === person)).toHaveLength(1);
      trips.leave(japan(), person);
      expect(japan().members.some((own) => own.person === person)).toBe(false);
      await undo();
      expect(japan().members.some((own) => own.person === person)).toBe(true);
      expect(desk.person(person).email).toBe('noor.jansen@post.example');
    });
  });

  describe('trips', () => {
    it('stand on the first page by when they are', async () => {
      const { trips, host } = await open({ page: 'home' });
      expect([trips.in('now'), trips.in('coming'), trips.in('idea'), trips.in('past')].map((own) => own.map(({ id }) => id))).toEqual([['portugal'], ['japan'], ['newyork'], ['scotland']]);
      expect(host.querySelectorAll('ox-trips-card')).toHaveLength(4);
    });

    it('are made in three steps, with a guide', async () => {
      const { desk, trips, answer, plan, stable } = await open({ page: 'guides', guide: 'lisbon-hills' });
      desk.trip.set({ city: 'lisbon', guide: 'lisbon-hills' });
      await stable();
      expect(document.querySelector<HTMLInputElement>('#trips-new-name')!.value).toBe('Lisbon');
      await answer('Next');
      [...document.querySelectorAll<HTMLElement>('[role=dialog] p-selectbutton button, [role=dialog] p-togglebutton')].find((own) => own.textContent!.trim() === 'Not yet')!.click();
      await stable();
      await answer('Next');
      await answer('Make the trip');
      expect(desk.place()).toMatchObject({ page: 'trip', tab: 'plan' });
      const made = trips.current()!;
      expect(made).toMatchObject({ name: 'Lisbon', from: null, cities: ['lisbon'] });
      expect(plan.of(made.id)).toHaveLength(7);
      expect(plan.of(made.id)[0].note).not.toBe('');
    });

    it('say what is missing before the next step', async () => {
      const { desk, stable } = await open({ page: 'home' });
      desk.trip.set({});
      await stable();
      const next = [...document.querySelectorAll<HTMLButtonElement>('[role=dialog] button')].find((button) => button.textContent!.trim() === 'Next')!;
      expect(next.disabled).toBe(true);
      expect(document.querySelector('[role=dialog]')!.textContent).toContain('Where do you go?');
    });

    it('move with their first day, and leave what is booked', async () => {
      const { whole, japan, titles, day, bookings, undo } = await open();
      const [from, to, museumDay] = [day(0), day(10), day(2)];
      whole.setDays(japan(), addDays(from, 1), addDays(to, 1));
      expect(titles(addDays(museumDay, 1))).toEqual(expect.arrayContaining(['Tokyo National Museum', 'Museum of Light']));
      expect(bookings.get('jp-light')!.from.at.slice(0, 10)).toBe(addDays(museumDay, 1));
      expect(japan().names[addDays(museumDay, 1)]).toBe('Ueno and Yanaka');
      await undo();
      expect(japan().from).toBe(from);
      expect(titles(museumDay)).toContain('Tokyo National Museum');
    });

    it('keep the places of days that are gone in a list', async () => {
      const { whole, japan, titles, day } = await open();
      const lost = titles(day(9)).filter((title) => title === 'Fushimi Inari Taisha');
      whole.setDays(japan(), day(0), day(8));
      expect(lost).toHaveLength(1);
      expect(titles('maybe')).toContain('Fushimi Inari Taisha');
    });

    it('are copied without what was yours alone to know', async () => {
      const { whole, trips, bookings, costs, plan, things } = await open();
      const made = whole.copy(trips.get('scotland')!, 'Scotland, again', addDays(today(), 60), true);
      expect(made.members).toEqual([{ person: 'mila', right: 'owner' }]);
      expect([bookings.of(made.id), costs.of(made.id)]).toEqual([[], []]);
      expect(plan.of(made.id).length).toBeGreaterThan(15);
      expect(plan.of(made.id).every(({ votes, at, booking }) => !votes.length && at === null && !booking)).toBe(true);
      expect(things.all().filter((own) => own.trip === made.id).every(({ done, list }) => !done && list === 'pack')).toBe(true);
      expect(daysBetween(made.from!, made.to!)).toBe(7);
    });

    it('come back whole when removing them is undone', async () => {
      const { whole, trips, japan, desk, plan, bookings, costs, undo } = await open();
      const before = [plan.of('japan').length, bookings.of('japan').length, costs.of('japan').length];
      whole.remove(japan());
      expect(trips.get('japan')).toBeNull();
      expect(plan.of('japan')).toEqual([]);
      expect(desk.place().page).toBe('home');
      await undo();
      expect([plan.of('japan').length, bookings.of('japan').length, costs.of('japan').length]).toEqual(before);
      expect(desk.place()).toMatchObject({ page: 'trip', trip: 'japan' });
    });

    it('take a part of a guide from a day on, without what they have already', async () => {
      const { whole, trips, plan } = await open();
      const own = () => trips.get('newyork')!;
      const before = plan.of('newyork').length;
      const added = whole.useGuide(own(), 'newyork-free', 'maybe');
      expect(plan.of('newyork')).toHaveLength(before + added);
      expect(whole.useGuide(own(), 'newyork-free', 'maybe')).toBe(0);
      expect(whole.useGuide(trips.get('scotland')!, 'nothing')).toBe(0);
    });
  });

  describe('the other pages', () => {
    it('show what is next while the trip goes on', async () => {
      const { text, desk, plan, fixture, stable } = await open({ page: 'trip', trip: 'portugal', tab: 'today' });
      const at = new Date();
      at.setHours(10, 0, 0, 0);
      desk.now.set(at);
      fixture.changeDetectorRef.markForCheck();
      await stable();
      const slots = plan.days().find(({ day }) => day === desk.today())!.slots;
      expect(momentOf(slots, 600).current?.title).toBe('Castelo de São Jorge');
      expect(text('ox-trips-now-card')).toContain('Miradouro da Graça');
    });

    it('write a page of the journal', async () => {
      const { journal, type, press, host } = await open({ page: 'trip', trip: 'scotland', tab: 'journal' });
      const [first] = journal.pages();
      journal.writing.set(first.day);
      await new Promise((done) => setTimeout(done));
      await type(`[id="trips-page-title-${first.day}"]`, 'Rain, and a castle');
      await press('Save');
      expect(journal.of('scotland', first.day).title).toBe('Rain, and a castle');
      expect(journal.writing()).toBeNull();
      expect(host.querySelector('ox-trips-journal-page')!.textContent).toContain('Rain, and a castle');
    });

    it('keep packing lists by person and offer what is not on them', async () => {
      const { things, undo } = await open({ page: 'trip', trip: 'japan', tab: 'lists' });
      const [first] = things.suggest('japan', 'mila', false);
      things.add({ trip: 'japan', list: 'pack', who: 'mila', group: 'Clothes', text: first });
      expect(things.suggest('japan', 'mila', false)).not.toContain(first);
      const { id } = things.current().at(-1)!;
      things.remove(id);
      expect(things.current().some((own) => own.id === id)).toBe(false);
      await undo();
      expect(things.current().some((own) => own.id === id)).toBe(true);
    });

    it('put the trip on paper, with only what you want on it', async () => {
      const { host, press, go } = await open({ page: 'trip', trip: 'japan', tab: 'paper' });
      const paper = () => host.querySelector('ox-trips-paper article')!.textContent!;
      expect(paper()).toContain('K7QF2M');
      expect(paper()).toContain('+31 6 555 01');
      expect(paper()).not.toContain('To pack');
      await press('Back to the plan');
      expect(host.querySelector('ox-trips-plan-panel')).not.toBeNull();
      await go({ page: 'trip', trip: 'newyork', tab: 'paper' });
      expect(paper()).toContain('Brooklyn Bridge');
    });

    it('open with a letter, but not while you type or a dialog is open', async () => {
      const { desk, key, stable } = await open();
      await Promise.all([key('g'), key('c')]);
      expect(desk.tab()).toBe('costs');
      desk.cost.set({});
      await stable();
      await Promise.all([key('g'), key('p')]);
      expect(desk.tab()).toBe('costs');
    });
  });
});

describe('the sums behind the plan', () => {
  it('put one stop after the other, and wait for an agreed time', () => {
    const slots = planDay([spot('a', [4.9, 52.37]), spot('b', [4.91, 52.37], { fixed: 13 * 60 }), spot('c', [4.91, 52.37], { fixed: 13 * 60 + 30 })], '09:00', 'transit');
    expect(slots[0]).toMatchObject({ start: 540, end: 600, wait: 0 });
    expect(slots[1].start).toBe(780);
    expect(slots[1].wait).toBeCloseTo(780 - 600 - slots[0].way!.minutes);
    expect(slots[2].late).toBeCloseTo(30 + (slots[1].way?.minutes ?? 0));
    expect(dayTotals(slots)).toMatchObject({ end: 870 });
    expect(dayTotals([])).toEqual({ metres: 0, walked: 0, minutes: 0, end: null });
  });

  it('say where you are and when to leave', () => {
    const slots = planDay([spot('a', [4.9, 52.37]), spot('b', [4.95, 52.37], { fixed: 720 })], '09:00', 'transit');
    expect(momentOf(slots, 550)).toMatchObject({ current: { title: 'a' }, next: { title: 'b' } });
    expect(momentOf(slots, 640)).toMatchObject({ current: null, next: { title: 'b' }, leave: 720 - Math.ceil(slots[0].way!.minutes) });
    expect(momentOf(slots, 1200)).toMatchObject({ current: null, next: null, leave: null });
  });

  it('warn about a closed door, too early, too late and too little time', () => {
    const monday = '2026-05-04';
    const kinds = (day: string, ...spots: Spot[]) => warningsOf(day, planDay(spots, '08:00', 'transit')).map(({ kind }) => kind);
    const museum = (more: Partial<Spot> = {}) => spot('m', [4.9, 52.37], more, { hours: HOURS as Place['hours'] });
    expect(kinds(monday, museum())).toEqual(['closed']);
    expect(kinds('2026-05-05', museum())).toEqual(['early']);
    expect(kinds('2026-05-05', museum({ fixed: 11 * 60 }))).toEqual([]);
    expect(kinds('2026-05-05', museum({ fixed: 16 * 60 + 30 }))).toEqual(['shuts']);
    expect(kinds('2026-05-05', spot('a', [4.9, 52.37], { minutes: 200 }), museum({ fixed: 11 * 60 }))).toEqual(['late']);
  });

  it('find the nights without a bed', () => {
    const [from, to] = ['2026-05-01', '2026-05-04'];
    const hotel = { kind: 'hotel', from: { at: '2026-05-01T15:00' }, to: { at: '2026-05-03T11:00' } };
    expect(nightsWithoutBed({ from, to }, [hotel] as never)).toEqual(['2026-05-03']);
    expect(nightsWithoutBed({ from, to: from }, [])).toEqual([]);
  });

  it('find the shortest order', () => {
    const line = [0, 0.015, 0.005, 0.01].map((east, at) => spot(`s${at}`, [4.9 + east, 52.37]));
    const { ids, before, after } = shortestOrder('2026-05-05', line, '09:00', 'transit', { from: [4.89, 52.37] });
    expect(ids).toEqual(['s0', 's2', 's3', 's1']);
    expect(after.metres).toBeLessThan(before.metres);
  });

  it('know a way by street between known places, and guess one elsewhere', () => {
    const way = wayBetween([4.9, 52.37], [4.92, 52.37], 'walk');
    expect(way.metres).toBeGreaterThan(1300);
    expect(way.minutes).toBeGreaterThan(wayBetween([4.9, 52.37], [4.92, 52.37], 'bike').minutes);
    expect(way.path.length).toBeGreaterThan(1);
  });

  it('split money without losing a cent, in every currency', () => {
    expect(Object.values(partsOf({ amount: 100, currency: 'EUR', split: evenly('a', 'b', 'c') })).reduce((all, one) => all + one, 0)).toBeCloseTo(100);
    const yen = Object.values(partsOf({ amount: 1000, currency: 'JPY', split: evenly('a', 'b', 'c') })).map((euro) => euro * RATES.JPY);
    expect(yen.map((part) => Math.round(part)).sort()).toEqual([333, 333, 334]);
    const cost = { id: '1', trip: 't', what: 'Lunch', kind: 'food', amount: 30, currency: 'EUR', day: today(), by: 'a', split: evenly('a', 'b', 'c') } as const;
    expect(balancesOf(['a', 'b', 'c'], [cost], [{ id: 'p', trip: 't', from: 'b', to: 'a', amount: 10, day: today() }])).toMatchObject({ a: { open: 10 }, b: { open: 0 }, c: { open: -10 } });
    expect(money(1234, 'JPY')).toBe('¥1,234');
  });

  it('find words for days, times and distances', () => {
    expect([lasting(45), lasting(90), lasting(120)]).toEqual(['45 min', '1 h 30', '2 h']);
    expect([distance(462), distance(2640), distance(26_300)]).toEqual(['460 m', '2.6 km', '26 km']);
    expect([span('2026-05-01', '2026-05-04'), span('2026-04-28', '2026-05-04')]).toEqual(['1 – 4 May', '28 Apr – 4 May']);
    expect(away(addDays('2026-05-01', 12), '2026-05-01')).toBe('in 12 days');
    expect(listed(['a', 'b', 'c'])).toBe('a, b and c');
    expect([isDay('2026-05-01'), isDay('maybe')]).toEqual([true, false]);
    expect(toCsv([['a "b"', 1, null]])).toContain('"a ""b"""');
  });
});
