import type { LngLat } from 'optimus-ext/geo';

export type Status = 'driving' | 'idling' | 'parked' | 'offline';
export const STATUS: Readonly<Record<Status, { readonly label: string; readonly color: string }>> = {
  driving: { label: 'Driving', color: 'var(--p-green-500)' },
  idling: { label: 'Engine on', color: 'var(--p-amber-500)' },
  parked: { label: 'Parked', color: 'var(--p-sky-500)' },
  offline: { label: 'Offline', color: 'var(--p-surface-400)' },
};
export type Kind = 'van' | 'truck' | 'car' | 'bike';
export const KINDS: readonly { readonly value: Kind; readonly label: string; readonly icon: string }[] = [
  { value: 'van', label: 'Van', icon: 'pi-truck' }, { value: 'truck', label: 'Truck', icon: 'pi-box' }, { value: 'car', label: 'Car', icon: 'pi-car' }, { value: 'bike', label: 'Cargo bike', icon: 'pi-shopping-bag' },
];
export const iconOf = (kind: Kind): string => KINDS.find((own) => own.value === kind)!.icon;

export interface Vehicle {
  readonly id: string;
  readonly name: string;
  readonly plate: string;
  readonly kind: Kind;
  readonly group: string;
  /** A driver's id, or `null` when nobody has it. */
  readonly driver: string | null;
  readonly electric: boolean;
  /** Percent of the tank or battery. */
  readonly level: number;
  /** Litres or kWh for 100 km. */
  readonly uses: number;
  /** Kilometres. */
  readonly odometer: number;
  /** How it is in the example: on the road, standing or silent. */
  readonly state: Status;
  /** Minutes since it was heard, when it is not on the road. */
  readonly heard: number;
  /** Degrees in a cooled load space, or `null`. */
  readonly cooled: number | null;
  readonly note: string;
}
export interface Driver {
  readonly id: string;
  readonly name: string;
  readonly phone: string;
  /** The day the licence ends: `2027-04-01`. */
  readonly licence: string;
  readonly badge: string;
}
export interface Spot {
  readonly id: string;
  readonly name: string;
  readonly position: LngLat;
}

export const DEPOT: Spot = { id: 'depot', name: 'Depot', position: [4.9172, 52.3618] };
/** Where the vehicles go. */
export const SPOTS: readonly Spot[] = [
  DEPOT,
  { id: 'central', name: 'Central Station', position: [4.8996, 52.3782] },
  { id: 'museum', name: 'Museumplein', position: [4.8811, 52.3578] },
  { id: 'leidse', name: 'Leidseplein', position: [4.8829, 52.3641] },
  { id: 'market', name: 'Albert Cuyp market', position: [4.8928, 52.3558] },
  { id: 'west', name: 'Westerpark', position: [4.8776, 52.3862] },
  { id: 'east', name: 'East Hospital', position: [4.9163, 52.3585] },
  { id: 'ship', name: 'Maritime Museum', position: [4.9147, 52.3716] },
  { id: 'dam', name: 'Dam Square', position: [4.8932, 52.3731] },
  { id: 'kinker', name: 'Kinkerstraat shops', position: [4.8716, 52.3676] },
  { id: 'station', name: 'Weesperplein', position: [4.9075, 52.3614] },
  { id: 'jordaan', name: 'Jordaan clinic', position: [4.8815, 52.3748] },
];

const day = (days: number): string => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
export const DRIVERS: readonly Driver[] = [
  ['bo', 'Bo Janssen', '06 5550 1101', 420, 'B-01'], ['ada', 'Ada Vermeer', '06 5550 1102', 1130, 'B-02'], ['mei', 'Mei Tanaka', '06 5550 1103', 24, 'B-03'], ['tom', 'Tom Bakker', '06 5550 1104', 760, 'C-01'],
  ['kwame', 'Kwame Boateng', '06 5550 1105', 1500, 'C-02'], ['ines', 'Inés Duarte', '06 5550 1106', 210, 'B-04'], ['jules', 'Jules Moreau', '06 5550 1107', 980, 'B-05'], ['priya', 'Priya Nair', '06 5550 1108', 640, 'B-06'],
  ['lars', 'Lars Nygaard', '06 5550 1109', 88, 'C-03'], ['sana', 'Sana Rahimi', '06 5550 1110', 1320, 'B-07'], ['otto', 'Otto van der Meulen-Wijnaldum', '06 5550 1111', 530, 'B-08'],
].map(([id, name, phone, days, badge]) => ({ id: id as string, name: name as string, phone: phone as string, licence: day(days as number), badge: badge as string }));

const vehicle = (id: string, name: string, plate: string, kind: Kind, group: string, driver: string | null, state: Status, level: number, odometer: number, more: Partial<Vehicle> = {}): Vehicle => ({
  id, name, plate, kind, group, driver, state, level, odometer, electric: false, uses: { van: 9.4, truck: 24, car: 6.1, bike: 3 }[kind], heard: state === 'parked' ? 12 + (odometer % 240) : 0, cooled: null, note: '', ...more,
});
export const VEHICLES: readonly Vehicle[] = [
  vehicle('van-1', 'Van 1', 'OX-101-A', 'van', 'City', 'bo', 'driving', 72, 48_210),
  vehicle('van-2', 'Van 2', 'OX-102-B', 'van', 'City', 'ada', 'driving', 31, 61_904),
  vehicle('van-3', 'Van 3', 'OX-103-C', 'van', 'City', 'mei', 'parked', 88, 12_055),
  vehicle('van-4', 'Van 4', 'OX-104-D', 'van', 'City', 'ines', 'driving', 57, 39_480, { electric: true, uses: 21 }),
  vehicle('van-5', 'Van 5', 'OX-105-E', 'van', 'City', 'jules', 'idling', 12, 27_330, { electric: true, uses: 22, note: 'Charge before the afternoon round' }),
  vehicle('cool-1', 'Cool van 1', 'OX-201-F', 'van', 'Cooled', 'priya', 'driving', 64, 73_120, { cooled: 3.4, uses: 11.2 }),
  vehicle('cool-2', 'Cool van 2', 'OX-202-G', 'van', 'Cooled', 'sana', 'parked', 45, 80_640, { cooled: 7.9, uses: 11.4 }),
  vehicle('truck-1', 'Truck 1', 'OX-901-T', 'truck', 'Heavy', 'tom', 'driving', 54, 203_411),
  vehicle('truck-2', 'Truck 2', 'OX-902-U', 'truck', 'Heavy', 'kwame', 'parked', 91, 154_870),
  vehicle('truck-3', 'Truck 3, with the tail lift', 'OX-903-V', 'truck', 'Heavy', 'lars', 'offline', 38, 266_020, { heard: 190 }),
  vehicle('car-1', 'Service car 1', 'OX-301-H', 'car', 'Service', 'otto', 'driving', 80, 22_760, { electric: true, uses: 16 }),
  vehicle('car-2', 'Service car 2', 'OX-302-J', 'car', 'Service', null, 'parked', 66, 31_094),
  vehicle('bike-1', 'Cargo bike 1', 'Frame 7741', 'bike', 'Bikes', null, 'driving', 49, 4210, { electric: true }),
  vehicle('bike-2', 'Cargo bike 2', 'Frame 7742', 'bike', 'Bikes', null, 'parked', 97, 3988, { electric: true }),
];
