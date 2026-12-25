import type { Booking, Cost, Remark, Stop, Thing, Trip } from './model';
import { JAPAN_START, costsOf, stopsOf, thingsOf, ticket } from './data-people';
import { evenly } from './money';
import { JAPAN_PLACES } from './places-japan';
import { addDays, today } from './words';

const day = (at: number): string => addDays(JAPAN_START, at);
const four = evenly('mila', 'sem', 'yara', 'tobias');

export const JAPAN: Trip = {
  id: 'japan', name: 'Tokyo and Kyoto', cities: ['tokyo', 'kyoto', 'nara'], picture: ['gate', 'gold'], from: day(0), to: day(10), currency: 'JPY', budget: 9500, means: 'transit', open: true,
  members: [{ person: 'mila', right: 'owner' }, { person: 'sem', right: 'edit' }, { person: 'yara', right: 'edit' }, { person: 'tobias', right: 'edit' }, { person: 'inez', right: 'look' }],
  lists: [{ id: 'maybe', name: 'Maybe' }, { id: 'eat', name: 'Places to eat' }],
  note: 'Five nights in Tokyo, five in Kyoto. We take it slowly: one thing before lunch, one after.',
  names: { [day(0)]: 'On our way', [day(1)]: 'Asakusa', [day(2)]: 'Ueno and Yanaka', [day(3)]: 'The bay', [day(4)]: 'Harajuku and Shibuya', [day(5)]: 'Train to Kyoto', [day(6)]: 'Higashiyama', [day(7)]: 'Arashiyama', [day(8)]: 'Nara', [day(9)]: 'The gates and the canal', [day(10)]: 'Home' },
  begins: { [day(3)]: '08:00', [day(4)]: '09:35', [day(5)]: '08:45', [day(6)]: '08:45', [day(7)]: '07:30', [day(9)]: '07:30' },
};

export const JAPAN_BOOKINGS: readonly Booking[] = [
  {
    id: 'jp-out', trip: 'japan', kind: 'plane', title: 'Flight SK 861', by: 'Skylark Air, 4 people', state: 'booked', code: 'K7QF2M', takes: 770, note: '',
    from: { at: `${day(0)}T13:15`, place: 'schiphol', code: 'AMS', detail: 'Be there at 11:15' }, to: { at: `${day(1)}T10:05`, place: 'haneda', code: 'HND', detail: 'Terminal 3' },
    facts: [{ label: 'Seats', value: '31A, 31B, 31C and 32C' }, { label: 'Bags', value: '4 of 23 kg' }],
    files: [ticket('Boarding passes.svg', 'SK 861', [['From', 'AMS 13:15'], ['To', 'HND 10:05 the next day'], ['Seats', '31A 31B 31C 32C']])],
  },
  { id: 'jp-kawabata', trip: 'japan', kind: 'hotel', title: 'Hotel Kawabata', by: 'Two rooms with breakfast', state: 'booked', code: '4471-902', from: { at: `${day(1)}T15:00`, place: 'hotelTokyo', detail: 'Bags can stay from 10:00' }, to: { at: `${day(5)}T11:00`, place: 'hotelTokyo' }, facts: [{ label: 'Rooms', value: '502 and 503' }], files: [], note: 'The bath on the roof is open until midnight.' },
  { id: 'jp-light', trip: 'japan', kind: 'ticket', title: 'Museum of Light', by: '4 tickets', state: 'booked', code: 'MOL-66120', from: { at: `${day(3)}T13:00`, place: 'museumoflight', detail: 'Shorts, or trousers you can roll up' }, to: null, facts: [], files: [ticket('Tickets.svg', 'Museum of Light', [['Time', '13:00 to 13:30'], ['Tickets', '4 adults'], ['Code', 'MOL-66120']])], note: '' },
  { id: 'jp-sushi', trip: 'japan', kind: 'table', title: 'Sushi Hachiro', by: 'A table for 4', state: 'booked', code: '', from: { at: `${day(3)}T19:00`, place: 'sushi', detail: 'Please no perfume' }, to: null, facts: [], files: [], note: '' },
  { id: 'jp-sky', trip: 'japan', kind: 'ticket', title: 'Shibuya Lookout', by: '4 tickets', state: 'booked', code: 'SKY-4410', from: { at: `${day(4)}T15:40`, place: 'shibuyalookout', detail: 'Bags go in a locker' }, to: null, facts: [], files: [ticket('Tickets.svg', 'Shibuya Lookout', [['Time', '15:40 to 16:00'], ['Tickets', '4 adults'], ['Code', 'SKY-4410']])], note: '' },
  {
    id: 'jp-train', trip: 'japan', kind: 'train', title: 'Shinkansen Hikari 507', by: '4 seats', state: 'booked', code: 'EX 2089 114', note: 'Mount Fuji is on the right after about 45 minutes: seats D and E.',
    from: { at: `${day(5)}T10:33`, place: 'tokyoStation', detail: 'Track 17, car 9' }, to: { at: `${day(5)}T13:11`, place: 'kyotoStation' }, facts: [{ label: 'Seats', value: '12D, 12E, 13D and 13E' }], files: [],
    past: [[139.7390, 35.6285], [139.6175, 35.5075], [139.1560, 35.2560], [138.6630, 35.1270], [138.3890, 34.9720], [137.7350, 34.7040], [137.3820, 34.7630], [136.8820, 35.1710], [136.6860, 35.3160], [136.2900, 35.3140], [135.9900, 35.0600]],
  },
  { id: 'jp-shirakumo', trip: 'japan', kind: 'hotel', title: 'Ryokan Shirakumo', by: 'Two rooms with straw mats', state: 'booked', code: 'R-0931', from: { at: `${day(5)}T15:00`, place: 'ryokan', detail: 'Reception until 21:00' }, to: { at: `${day(10)}T10:00`, place: 'ryokan' }, facts: [{ label: 'Rooms', value: 'Pine and Heron' }, { label: 'Dinner', value: 'On the first night' }], files: [], note: 'Shoes off at the door.' },
  { id: 'jp-aoyagi', trip: 'japan', kind: 'table', title: 'Kaiseki Aoyagi', by: 'A table for 4', state: 'held', until: addDays(JAPAN_START, -7), code: '', from: { at: `${day(6)}T18:30`, place: 'kaiseki', detail: 'Tobias does not eat shrimp' }, to: null, facts: [{ label: 'Menu', value: 'Winter, nine dishes' }], files: [], note: '' },
  {
    id: 'jp-home', trip: 'japan', kind: 'plane', title: 'Flight SK 868', by: 'Skylark Air, 4 people', state: 'booked', code: 'K7QF2M', takes: 850, note: '',
    from: { at: `${day(10)}T11:45`, place: 'kix', code: 'KIX', detail: 'Terminal 1' }, to: { at: `${day(10)}T17:55`, place: 'schiphol', code: 'AMS' }, facts: [{ label: 'Seats', value: '28D, 28E, 28F and 28G' }, { label: 'Bags', value: '4 of 23 kg' }], files: [],
  },
];

const stays = Object.fromEntries(JAPAN_PLACES.map(({ id, stay }) => [id, stay]));
export const JAPAN_STOPS: readonly Stop[] = stopsOf('japan', 'mila', {
  [day(0)]: [['schiphol', { booking: 'jp-out', part: 'from', at: '13:15', minutes: 0, note: 'We meet under the yellow sign in hall 2.' }]],
  [day(1)]: [['haneda', { booking: 'jp-out', part: 'to', at: '10:05', minutes: 60, note: 'Buy the cards for the metro here.' }], ['hotelTokyo', { booking: 'jp-kawabata', part: 'from', minutes: 25, note: 'Only the bags, the rooms are ready at three.' }], ['soba', {}], ['sensoji', { votes: ['mila', 'yara', 'sem'] }], ['nakamise', { by: 'yara' }], ['sumida', { by: 'sem', minutes: 40 }]],
  [day(2)]: [['kissa', { by: 'tobias' }], ['ueno', {}], ['tnm', { by: 'yara', votes: ['yara', 'mila'] }], ['ameyoko', { by: 'sem', note: 'Lunch from the stalls.' }], ['yanaka', { votes: ['mila'] }], ['akihabara', { by: 'tobias', votes: ['tobias', 'sem'] }]],
  [day(3)]: [['tsukiji', { votes: ['sem', 'tobias', 'mila', 'yara'], note: 'Breakfast. Bring cash.' }], ['hamarikyu', { by: 'yara' }], ['museumoflight', { booking: 'jp-light', at: '13:00', votes: ['yara', 'mila', 'sem'] }], ['ginza', { minutes: 90 }], ['sushi', { booking: 'jp-sushi', at: '19:00', votes: ['sem'] }]],
  [day(4)]: [['meiji', { votes: ['mila'] }], ['takeshita', { by: 'yara' }], ['shimokita', { by: 'tobias', minutes: 210, note: 'Lunch and records.' }], ['shibuyalookout', { booking: 'jp-sky', at: '15:40', votes: ['mila', 'yara', 'tobias'], note: 'The sun goes down at about five.' }], ['crossing', {}], ['izakaya', { by: 'sem', at: '19:00' }]],
  [day(5)]: [['hotelTokyo', { id: 'japan-breakfast', title: 'Breakfast and out', minutes: 35 }], ['tokyoStation', { booking: 'jp-train', at: '10:33', note: 'Buy lunch boxes on the platform.' }], ['ryokan', { booking: 'jp-shirakumo', part: 'from', minutes: 40 }], ['nishiki', { by: 'sem', votes: ['sem', 'yara'] }], ['pontocho', {}]],
  [day(6)]: [['kiyomizu', { votes: ['mila', 'tobias'], note: 'Early, before the buses.' }], ['sannenzaka', {}], ['kodaiji', { by: 'yara' }], ['yasaka', {}], ['gion', { by: 'mila' }], ['kaiseki', { booking: 'jp-aoyagi', at: '18:30', votes: ['mila', 'yara'] }]],
  [day(7)]: [['bamboo', { votes: ['yara', 'mila', 'sem', 'tobias'] }], ['togetsukyo', {}], ['tenryuji', {}], ['okochi', { by: 'yara' }], ['ryoanji', { by: 'tobias' }], ['kinkakuji', { votes: ['sem'] }]],
  [day(8)]: [['naraStation', {}], ['kofukuji', {}], ['todaiji', { votes: ['mila', 'tobias'] }], ['kasuga', { by: 'yara' }], ['narapark', { by: 'sem', votes: ['sem', 'yara', 'mila'], note: 'Do not let them see the crackers too early.' }]],
  [day(9)]: [['fushimi', { votes: ['mila', 'sem', 'yara'] }], ['ginkakuji', {}], ['nanzenji', { by: 'tobias' }], ['cafeKamo', { by: 'yara' }], ['philosopher', {}]],
  [day(10)]: [['kix', { booking: 'jp-home', at: '11:45', note: 'The train from Kyoto takes 75 minutes, the first one leaves at 05:45.' }]],
  maybe: [['kyotomuseum', { by: 'yara', votes: ['yara'] }], ['nijo', { by: 'tobias', votes: ['tobias', 'mila'] }], ['tower', { by: 'sem' }], ['skytree', { by: 'sem', votes: ['sem'] }], ['gyoen', { by: 'mila' }], ['tocho', { by: 'tobias', note: 'Free, so instead of the Skytree?' }]],
  eat: [['omoide', { by: 'sem', votes: ['sem', 'tobias'] }]],
}, stays);

export const JAPAN_REMARKS: readonly Omit<Remark, 'id'>[] = [
  { stop: 'japan-tnm', by: 'yara', at: ago(26), text: 'The swords are on the first floor, I want at least an hour there.' },
  { stop: 'japan-jp-sky', by: 'tobias', at: ago(50), text: 'Shimokitazawa and then this will be close. Can we have lunch earlier?' },
  { stop: 'japan-jp-sky', by: 'mila', at: ago(47), text: 'Or skip a record shop.' },
  { stop: 'japan-jp-aoyagi', by: 'yara', at: ago(5), text: 'It is a lot of money for one dinner, but it is the one I remember from last time.' },
  { stop: 'japan-skytree', by: 'inez', at: ago(70), text: 'I thought Shibuya Lookout was nicer, and it is outside.' },
  { stop: 'japan-bamboo', by: 'inez', at: ago(71), text: 'Really be there before eight. We were at ten and it was like a train station.' },
];
function ago(hours: number): string {
  return new Date(Date.now() - hours * 3_600_000).toISOString();
}

const before = (days: number): string => addDays(today(), -days);
export const JAPAN_COSTS: readonly Cost[] = costsOf('japan', 'EUR', [
  ['Flights', 'travel', 3248, before(61), 'mila', four, { booking: 'jp-out' }],
  ['Hotel Kawabata', 'stay', 171_200, before(54), 'sem', four, { currency: 'JPY', booking: 'jp-kawabata' }],
  ['Ryokan Shirakumo, down payment', 'stay', 96_000, before(53), 'yara', four, { currency: 'JPY', booking: 'jp-shirakumo' }],
  ['Train to Kyoto', 'travel', 55_280, before(20), 'mila', four, { currency: 'JPY', booking: 'jp-train' }],
  ['Museum of Light', 'tickets', 16_800, before(18), 'yara', four, { currency: 'JPY', booking: 'jp-light' }],
  ['Shibuya Lookout', 'tickets', 10_000, before(12), 'tobias', four, { currency: 'JPY', booking: 'jp-sky' }],
  ['Travel insurance', 'other', 118.4, before(9), 'mila', { way: 'amounts', parts: { mila: 39.2, sem: 39.6, yara: 39.6 } }],
  ['Guidebook and maps', 'shopping', 34.95, before(4), 'sem', evenly('sem', 'mila')],
]);

export const JAPAN_THINGS: readonly Thing[] = [
  ...thingsOf('japan', 'do', [
    ['mila', 'Before we go', '*Check that the passports are valid', '*Tell the bank we are in Japan', 'Confirm the table at Kaiseki Aoyagi', 'Check in online'],
    ['sem', 'Before we go', '*Buy the train tickets to Kyoto', 'Order yen', 'Load the metro card on every phone'],
    ['yara', 'Before we go', 'Reserve the pocket wifi', 'Learn ten sentences'],
    ['tobias', 'Before we go', 'Ask the pharmacy about the allergy pills', '*Send the ryokan what I do not eat'],
    [null, 'At home', '*Somebody for the cat', 'Stop the newspaper', 'Water the plants'],
  ], { 'Confirm the table at Kaiseki Aoyagi': addDays(JAPAN_START, -7), 'Check in online': addDays(JAPAN_START, -1), 'Order yen': addDays(JAPAN_START, -10), 'Reserve the pocket wifi': addDays(JAPAN_START, -5), 'Stop the newspaper': addDays(JAPAN_START, -3), 'Water the plants': addDays(JAPAN_START, -1) }),
  ...thingsOf('japan', 'pack', [
    [null, 'Together', '*Plug adapters, type A', 'First aid kit', 'Power bank', 'Picnic blanket'],
    ['mila', 'Clothes', 'Warm coat', 'Shoes that come off easily', 'Socks without holes'],
    ['mila', 'Hand luggage', 'Passport', 'Headphones', 'Book'],
    ['sem', 'Clothes', 'Warm coat', 'Swimming trunks'],
    ['sem', 'Hand luggage', 'Passport', 'Camera', '*Memory cards'],
    ['yara', 'Hand luggage', 'Passport', 'Sketchbook'],
    ['tobias', 'Hand luggage', 'Passport', 'Allergy pills'],
  ]),
];
