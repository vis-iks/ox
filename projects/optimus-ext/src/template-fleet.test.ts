import { FleetPage } from '../templates/fleet';
import { Alarms } from '../templates/fleet/alarms';
import { Areas, circleOf, isInside } from '../templates/fleet/areas';
import { Care, dueOf } from '../templates/fleet/care';
import { csvOf, gpxOf } from '../templates/fleet/export';
import { Fleet } from '../templates/fleet/fleet-store';
import { type Trip, clock, daysBack, placeAt, span, stopsOf, tripsOf } from '../templates/fleet/history';
import { Playback } from '../templates/fleet/playback';
import { Report } from '../templates/fleet/report';
import { openPage } from '../testing/page';

async function open() {
  const opened = await openPage(FleetPage);
  const { injector } = opened.fixture.debugElement;
  return { ...opened, fleet: injector.get(Fleet), alarms: injector.get(Alarms), areas: injector.get(Areas), care: injector.get(Care), playback: injector.get(Playback), report: injector.get(Report) };
}
/** The last day before today on which a vehicle drove. */
const busyDay = (id: string): string => [1, 2, 3, 4, 5, 6].map(daysBack).find((day) => tripsOf({ id, kind: 'van', uses: 9, state: 'parked' }, day).length > 1)!;

describe('the fleet app', () => {
  afterEach(() => vi.useRealTimers());

  it('finds a vehicle by its driver, and opens it', async () => {
    const { fixture, fleet, host, press } = await open();
    fleet.search.set('mei');
    await fixture.whenStable();
    expect(host.querySelectorAll('ox-fleet-live .row')).toHaveLength(1);
    await press('Van 3');
    expect(host.querySelector('ox-fleet-vehicle h2')?.textContent).toBe('Van 3');
    fleet.back();
    fleet.search.set('');
    fleet.status.set('offline');
    expect(fleet.found().map((it) => it.id)).toEqual(['truck-3']);
  });

  it('stops an engine when the vehicle answers, and allows it again', async () => {
    const { fleet } = await open();
    vi.useFakeTimers();
    fleet.send('van-1', 'stop');
    expect([fleet.commands()[0].state, fleet.halted().has('van-1')]).toEqual(['sent', false]);
    vi.advanceTimersByTime(1600);
    expect([fleet.commands()[0].state, fleet.lives().get('van-1')?.status]).toEqual(['done', 'parked']);
    fleet.send('van-1', 'start');
    vi.advanceTimersByTime(1600);
    expect(fleet.halted().size).toBe(0);
  });

  it('gives somebody one vehicle at a time', async () => {
    const { fleet } = await open();
    fleet.assign('car-2', 'bo');
    expect(fleet.vehicles().filter((it) => it.driver === 'bo').map((it) => it.id)).toEqual(['car-2']);
    fleet.removeDriver('bo');
    expect(fleet.vehicles().find((it) => it.id === 'car-2')?.driver).toBeNull();
  });

  it('draws an area, and raises an alarm when a vehicle goes in', async () => {
    const { fixture, fleet, areas, alarms } = await open();
    const at = fleet.lives().get('van-1')!.position;
    areas.begin();
    areas.save();
    expect(areas.draft()).not.toBeNull();
    areas.patch({ name: 'Bakery', vehicles: ['van-1'] });
    areas.drawn(circleOf([at[0] + 0.05, at[1]], 200));
    areas.save();
    const area = areas.all().at(-1)!;
    expect([area.name, isInside(area, at)]).toEqual(['Bakery', false]);
    fleet.clock.update((now) => now + 1);
    await fixture.whenStable();
    areas.all.update((all) => all.map((own) => (own.id === area.id ? { ...own, shape: circleOf(at, 2000) } : own)));
    fleet.clock.update((now) => now + 1);
    await fixture.whenStable();
    expect(alarms.all()[0]).toMatchObject({ kind: 'area', vehicle: 'van-1', text: 'Into Bakery', seen: false });
  });

  it('looks at an alarm, deals with it, and plays back the moment', async () => {
    const { fixture, alarms, playback, host, press } = await open();
    const unseen = alarms.unseen();
    await press('Alarms');
    await press('47 km/h where 30 is allowed');
    expect(alarms.unseen()).toBe(unseen - 1);
    await press('Play back the moment');
    expect(playback.vehicle().id).toBe('van-2');
    await press('Alarms');
    alarms.finish([alarms.openId()!], 'Talked about it');
    await fixture.whenStable();
    expect(host.querySelector('ox-fleet-alarms')?.textContent).not.toContain('47 km/h');
    expect(alarms.all().find((own) => own.text.startsWith('47'))).toMatchObject({ done: true, note: 'Talked about it' });
  });

  it('plays a day back', async () => {
    const { fixture, playback, press } = await open();
    playback.show('van-1', busyDay('van-1'));
    await fixture.whenStable();
    const start = playback.minute();
    expect(start).toBe(playback.trips()[0].start);
    await press('The next trip');
    expect(playback.minute()).toBe(playback.trips()[1].start);
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    await press('Play');
    vi.advanceTimersByTime(1000);
    expect(playback.minute()).toBeGreaterThan(playback.trips()[1].start + 3);
    vi.useRealTimers();
    await press('Pause');
    expect(playback.playing()).toBe(false);
  });

  it('says where a vehicle was at a minute, and where it stood', () => {
    const trip = (id: string, start: number, end: number): Trip => ({ id, from: 'A', to: 'B', start, end, path: [[4.9, 52.37], [4.92, 52.37]], metres: 1360, top: 50, used: 1 });
    const trips = [trip('one', 480, 490), trip('two', 520, 530)];
    expect(placeAt(trips, 485)).toMatchObject({ part: 0.5, driving: true });
    expect(placeAt(trips, 500)).toMatchObject({ part: 1, driving: false, speed: 0 });
    expect(placeAt([], 500)).toBeNull();
    expect(stopsOf(trips)).toMatchObject([{ start: 490, end: 520 }]);
    expect([clock(485), span(45), span(125)]).toEqual(['08:05', '45 min', '2 h 05']);
  });

  it('reports over the days and vehicles you choose', async () => {
    const { fixture, report, host, press } = await open();
    await press('Reports');
    expect(host.querySelectorAll('ox-fleet-report tbody tr')).toHaveLength(14);
    report.chosen.set(['van-1']);
    report.kind.set('trips');
    await fixture.whenStable();
    const km = report.rows().reduce((sum, row) => sum + (row['km'] as number), 0);
    report.kind.set('summary');
    expect(report.rows()).toHaveLength(1);
    expect(report.rows()[0]['km']).toBeCloseTo(km, 6);
  });

  it('writes files that other programs read', () => {
    expect(csvOf(['Name', 'Km'], [['Truck 3, with the tail lift', 4], ['The "old" van', 2]])).toBe('Name,Km\n"Truck 3, with the tail lift",4\n"The ""old"" van",2');
    const day = busyDay('van-1');
    const gpx = new DOMParser().parseFromString(gpxOf('Van <1>', day, tripsOf({ id: 'van-1', kind: 'van', uses: 9, state: 'parked' }, day)), 'text/xml');
    expect(gpx.querySelector('name')?.textContent).toBe('Van <1>');
    expect(gpx.querySelectorAll('trkpt time').length).toBeGreaterThan(5);
  });

  it('counts service by kilometres or by date, what comes first', async () => {
    const { care } = await open();
    const job = { id: 'x', vehicle: 'van-1', what: 'Oil', everyKm: 10_000, everyMonths: 12, lastKm: 40_000, lastDay: '2026-01-10', history: [] };
    const now = new Date(2026, 5, 10, 12);
    expect(dueOf(job, 49_500, now)).toMatchObject({ state: 'soon', text: 'in 500 km' });
    expect(dueOf(job, 50_200, now)).toMatchObject({ state: 'late', text: '200 km too late' });
    expect(dueOf(job, 40_500, now)).toMatchObject({ state: 'fine' });
    const late = care.late();
    care.done('j1', 240);
    expect(care.late()).toBe(late - 1);
    expect(care.jobs().find((own) => own.id === 'j1')?.history[0].cost).toBe(240);
  });
});
