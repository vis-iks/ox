import type { Booking, Cost, JournalPage, Payment, Remark, Stop, Thing, Trip } from './model';
import { SCOTLAND_START, costsOf, stopsOf, thingsOf } from './data-people';
import { evenly } from './money';
import { SCOTLAND_PLACES } from './places-scotland';
import { addDays } from './words';

const day = (at: number): string => addDays(SCOTLAND_START, at);
const four = evenly('mila', 'sem', 'yara', 'tobias');

export const SCOTLAND: Trip = {
  id: 'scotland', name: 'Round Scotland', cities: ['edinburgh', 'highlands', 'skye', 'glasgow'], picture: ['hills', 'mist'], from: day(0), to: day(7), currency: 'GBP', budget: 4200, means: 'car', open: true,
  members: [{ person: 'yara', right: 'owner' }, { person: 'mila', right: 'edit' }, { person: 'sem', right: 'edit' }, { person: 'tobias', right: 'edit' }],
  lists: [{ id: 'next', name: 'Next time' }],
  note: '',
  names: { [day(0)]: 'Edinburgh', [day(1)]: 'Hills in the city', [day(2)]: 'North', [day(3)]: 'Two castles', [day(4)]: 'Around Trotternish', [day(5)]: 'Pools and a viaduct', [day(6)]: 'Glencoe', [day(7)]: 'Home' },
  begins: { [day(1)]: '10:00', [day(3)]: '09:30', [day(4)]: '08:30' },
};

export const SCOTLAND_BOOKINGS: readonly Booking[] = [
  { id: 'sc-out', trip: 'scotland', kind: 'plane', title: 'Flight SK 1277', by: 'Skylark Air, 4 people', state: 'booked', code: 'R9LM4C', takes: 95, note: '', from: { at: `${day(0)}T09:40`, place: 'schiphol', code: 'AMS' }, to: { at: `${day(0)}T10:15`, place: 'ediairport', code: 'EDI' }, facts: [], files: [] },
  { id: 'sc-rowan', trip: 'scotland', kind: 'hotel', title: 'Rowan House', by: 'Two rooms', state: 'booked', code: 'RH-118', from: { at: `${day(0)}T14:00`, place: 'thistle' }, to: { at: `${day(2)}T10:00`, place: 'thistle' }, facts: [], files: [], note: '' },
  { id: 'sc-car', trip: 'scotland', kind: 'car', title: 'A car for four', by: 'Heather Hire', state: 'booked', code: 'HH 20 771', from: { at: `${day(2)}T09:00`, place: 'waverley' }, to: { at: `${day(7)}T13:00`, place: 'glaairport' }, facts: [{ label: 'Drivers', value: 'Yara and Tobias' }], files: [], note: 'Drive on the left.' },
  { id: 'sc-ness', trip: 'scotland', kind: 'hotel', title: 'Ness Bank House', by: 'Two rooms', state: 'booked', code: 'NB-40', from: { at: `${day(2)}T15:00`, place: 'nessHouse' }, to: { at: `${day(3)}T10:00`, place: 'nessHouse' }, facts: [], files: [], note: '' },
  { id: 'sc-skye', trip: 'scotland', kind: 'hotel', title: 'The Harbour Inn', by: 'Two rooms above the pub', state: 'booked', code: 'HI 2281', from: { at: `${day(3)}T15:00`, place: 'skyeInn' }, to: { at: `${day(5)}T10:00`, place: 'skyeInn' }, facts: [], files: [], note: '' },
  { id: 'sc-glen', trip: 'scotland', kind: 'hotel', title: 'Glen Lodge', by: 'A room for four', state: 'booked', code: 'GL-9', from: { at: `${day(5)}T16:00`, place: 'glenLodge' }, to: { at: `${day(6)}T10:00`, place: 'glenLodge' }, facts: [], files: [], note: '' },
  { id: 'sc-kelvin', trip: 'scotland', kind: 'hotel', title: 'Kelvin Park Hotel', by: 'Two rooms', state: 'booked', code: 'KP-3127', from: { at: `${day(6)}T15:00`, place: 'kelvinHotel' }, to: { at: `${day(7)}T11:00`, place: 'kelvinHotel' }, facts: [], files: [], note: '' },
  { id: 'sc-home', trip: 'scotland', kind: 'plane', title: 'Flight SK 1296', by: 'Skylark Air, 4 people', state: 'booked', code: 'R9LM4C', takes: 100, note: '', from: { at: `${day(7)}T15:30`, place: 'glaairport', code: 'GLA' }, to: { at: `${day(7)}T18:10`, place: 'schiphol', code: 'AMS' }, facts: [], files: [] },
];

const stays = Object.fromEntries(SCOTLAND_PLACES.map(({ id, stay }) => [id, stay]));
export const SCOTLAND_STOPS: readonly Stop[] = stopsOf('scotland', 'yara', {
  [day(0)]: [['schiphol', { booking: 'sc-out', at: '09:40' }], ['thistle', { booking: 'sc-rowan', part: 'from', means: 'walk' }], ['edcastle', { votes: ['sem', 'mila'] }], ['stgiles', {}], ['royalmile', {}]],
  [day(1)]: [['nms', { by: 'tobias' }], ['calton', {}], ['dean', { by: 'mila' }], ['arthurs', { by: 'sem', votes: ['sem', 'yara'] }]],
  [day(2)]: [['waverley', { booking: 'sc-car', part: 'from', at: '09:00' }], ['queensferry', { by: 'tobias' }], ['pitlochry', {}], ['blair', { by: 'mila' }], ['nessHouse', { booking: 'sc-ness', part: 'from' }]],
  [day(3)]: [['urquhart', { votes: ['mila', 'tobias'] }], ['eilean', { votes: ['yara', 'mila', 'sem'] }], ['skyeInn', { booking: 'sc-skye', part: 'from' }], ['portree', { means: 'walk' }]],
  [day(4)]: [['storr', { votes: ['yara', 'sem'] }], ['quiraing', { votes: ['yara', 'tobias', 'mila'] }], ['neist', { by: 'sem' }]],
  [day(5)]: [['fairypools', { by: 'sem', votes: ['sem'] }], ['glenfinnan', { by: 'tobias', votes: ['tobias'] }], ['glenLodge', { booking: 'sc-glen', part: 'from' }]],
  [day(6)]: [['glencoe', { votes: ['yara', 'mila', 'sem', 'tobias'] }], ['luss', {}], ['kelvinHotel', { booking: 'sc-kelvin', part: 'from' }], ['kelvingrove', { by: 'mila' }]],
  [day(7)]: [['necropolis', { by: 'tobias' }], ['glaairport', { booking: 'sc-home', at: '15:30' }]],
  next: [['inverness', { by: 'yara', note: 'Closed for repairs when we were there.' }]],
}, stays);
export const SCOTLAND_REMARKS: readonly Omit<Remark, 'id'>[] = [{ stop: 'scotland-glenfinnan', by: 'tobias', at: `${day(5)}T18:20:00.000Z`, text: 'Two minutes late and the train still came. Best day.' }];

export const SCOTLAND_COSTS: readonly Cost[] = costsOf('scotland', 'GBP', [
  ['Flights', 'travel', 742, addDays(SCOTLAND_START, -60), 'yara', four, { currency: 'EUR', booking: 'sc-out' }],
  ['Rowan House', 'stay', 384, day(0), 'mila', four, { booking: 'sc-rowan' }],
  ['Edinburgh Castle', 'tickets', 86, day(0), 'sem', four],
  ['Dinner on the Grassmarket', 'food', 104.5, day(0), 'tobias', four],
  ['Haggis for the brave', 'food', 71.2, day(1), 'mila', four],
  ['The car', 'travel', 412, day(2), 'yara', four, { booking: 'sc-car' }],
  ['Blair Castle', 'tickets', 64, day(2), 'sem', four],
  ['Ness Bank House', 'stay', 190, day(2), 'tobias', four, { booking: 'sc-ness' }],
  ['Petrol', 'travel', 68.4, day(3), 'tobias', four],
  ['Two castles', 'tickets', 106, day(3), 'mila', four],
  ['The Harbour Inn', 'stay', 436, day(3), 'yara', four, { booking: 'sc-skye' }],
  ['Fish and chips on the pier', 'food', 46, day(3), 'sem', four],
  ['Dinner after the lighthouse', 'food', 92.8, day(4), 'sem', four],
  ['Wool jumpers', 'shopping', 178, day(5), 'mila', evenly('mila', 'yara')],
  ['Glen Lodge', 'stay', 168, day(5), 'sem', four, { booking: 'sc-glen' }],
  ['Petrol', 'travel', 74.1, day(6), 'yara', four],
  ['Kelvin Park Hotel', 'stay', 214, day(6), 'tobias', four, { booking: 'sc-kelvin' }],
  ['Last dinner in Glasgow', 'food', 138, day(6), 'yara', four],
]);
export const SCOTLAND_PAYMENTS: readonly Payment[] = [{ id: 'sc-pay-1', trip: 'scotland', from: 'tobias', to: 'yara', amount: 122.6, day: addDays(SCOTLAND_START, 12) }];

export const SCOTLAND_THINGS: readonly Thing[] = [
  ...thingsOf('scotland', 'pack', [[null, 'Together', '*Midge spray', '*Road map', '*Flask'], ['mila', 'Suitcase', '*Rain trousers', '*Boots'], ['sem', 'Suitcase', '*Boots', '*Camera'], ['yara', 'Suitcase', '*Driving licence', '*Boots'], ['tobias', 'Suitcase', '*Driving licence', '*Binoculars']]),
  ...thingsOf('scotland', 'do', [['yara', 'Afterwards', '*Return the car', 'Put the photos together']]),
];

export const SCOTLAND_PAGES: readonly JournalPage[] = [
  { trip: 'scotland', day: day(0), title: 'A gun at one o’clock', by: 'mila', weather: '14°, showers', text: '<p>We had been in the castle for five minutes when the gun went off, and Tobias dropped his ice cream over the wall. The rest of the day was stairs: every alley of the Royal Mile goes up or down, and we took most of them.</p><p>Breakfast in the Rowan House really does last until dinner.</p>', pictures: [{ id: 'a', src: ['castle', 'dusk'], caption: 'The castle from our window' }, { id: 'b', src: ['street', 'mist'], caption: 'Between two showers' }] },
  { trip: 'scotland', day: day(1), title: 'Up Arthur’s Seat', by: 'sem', weather: '16°, clouds', text: '<p>An hour up, half an hour of wind, forty minutes down. From the top you see the bridge we will drive past tomorrow. Yara found the <em>only</em> dry bench of the city.</p>', pictures: [{ id: 'a', src: ['hills', 'mist'], caption: 'The top' }, { id: 'b', src: ['hall', 'day'], caption: 'The birdcage hall' }, { id: 'c', src: ['river', 'mist'], caption: 'Dean Village' }] },
  { trip: 'scotland', day: day(2), title: 'On the left', by: 'yara', weather: '17°, sun', text: '<p>First day with the car. After two roundabouts everybody was quiet, and after ten it was normal. In Pitlochry we counted three salmon on the ladder in an hour, which is a lot, said the man who counts them for his work.</p>', pictures: [{ id: 'a', src: ['bridge', 'day'], caption: 'The red bridge' }, { id: 'b', src: ['road', 'day'], caption: 'Over the Drumochter pass' }] },
  { trip: 'scotland', day: day(3), title: 'No monster', by: 'tobias', weather: '13°, mist', text: '<p>We looked for an hour. What we did see: a heron, a man in a wetsuit and a castle on an island at exactly the right moment, when the mist went up.</p><ul><li>Urquhart: go early</li><li>Eilean Donan: go late</li></ul>', pictures: [{ id: 'a', src: ['castle', 'mist'], caption: 'Eilean Donan' }, { id: 'b', src: ['sea', 'day'], caption: 'Portree' }] },
  { trip: 'scotland', day: day(4), title: 'The day of the long legs', by: 'yara', weather: '15°, four seasons', text: '<p>The Old Man before breakfast, the Quiraing before lunch, and then an hour of single-track road to a lighthouse for the sunset. The most beautiful day of the trip, and nobody could walk down the stairs of the inn afterwards.</p>', pictures: [{ id: 'a', src: ['hills', 'gold'], caption: 'The Old Man of Storr' }, { id: 'b', src: ['road', 'mist'], caption: 'Quiraing' }, { id: 'c', src: ['sea', 'dusk'], caption: 'Neist Point, 21:14' }] },
  { trip: 'scotland', day: day(5), title: 'Eight degrees', by: 'sem', weather: '18°, sun', text: '<p>Sem swam. The others held the towel. Two hours later we ran up a hill in Glenfinnan because Tobias had heard a whistle.</p>', pictures: [{ id: 'a', src: ['river', 'day'], caption: 'Fairy Pools' }, { id: 'b', src: ['bridge', 'mist'], caption: 'There it is' }] },
  { trip: 'scotland', day: day(6), title: 'Three sisters', by: 'mila', weather: '12°, rain', text: '<p>It rained so hard in Glencoe that there were thirty waterfalls instead of three. In Glasgow the organ played a song from a film, and nobody could say which one.</p>', pictures: [{ id: 'a', src: ['road', 'gold'], caption: 'Dry for four minutes' }, { id: 'b', src: ['hall', 'gold'], caption: 'Kelvingrove' }] },
  { trip: 'scotland', day: day(7), title: '', by: 'mila', text: '', pictures: [] },
];
