import type { Booking, Cost, JournalPage, Payment, Remark, Stop, Thing, Trip } from './model';
import { PORTUGAL_START, costsOf, stopsOf, thingsOf, ticket } from './data-people';
import { evenly } from './money';
import { PORTUGAL_PLACES } from './places-portugal';
import { addDays } from './words';

const day = (at: number): string => addDays(PORTUGAL_START, at);
const three = evenly('mila', 'sem', 'inez');

export const PORTUGAL: Trip = {
  id: 'portugal', name: 'Lisbon and Porto', cities: ['lisbon', 'sintra', 'porto', 'douro'], picture: ['bridge', 'gold'], from: day(0), to: day(7), currency: 'EUR', budget: 2700, means: 'transit', open: false,
  members: [{ person: 'sem', right: 'owner' }, { person: 'mila', right: 'edit' }, { person: 'inez', right: 'edit' }],
  lists: [{ id: 'maybe', name: 'If there is time' }],
  note: '',
  names: { [day(0)]: 'Down in the lower town', [day(1)]: 'Belém', [day(2)]: 'Sintra', [day(3)]: 'Up to the castle', [day(4)]: 'Train to Porto', [day(5)]: 'Across the bridge', [day(6)]: 'Douro valley', [day(7)]: 'The sea, and home' },
  begins: { [day(1)]: '09:30', [day(2)]: '08:30', [day(3)]: '09:30' },
};

export const PORTUGAL_BOOKINGS: readonly Booking[] = [
  { id: 'pt-out', trip: 'portugal', kind: 'plane', title: 'Flight SK 1693', by: 'Skylark Air, 3 people', state: 'booked', code: 'P2WX8A', takes: 180, note: '', from: { at: `${day(0)}T08:05`, place: 'schiphol', code: 'AMS' }, to: { at: `${day(0)}T10:05`, place: 'lisairport', code: 'LIS' }, facts: [{ label: 'Seats', value: '14D, 14E and 14F' }], files: [] },
  { id: 'pt-miradouro', trip: 'portugal', kind: 'hotel', title: 'Casa do Miradouro', by: 'An apartment for 3', state: 'booked', code: 'CM-2207', from: { at: `${day(0)}T14:00`, place: 'hotelLisbon', detail: 'The key is in the box at the door: 4417' }, to: { at: `${day(4)}T11:00`, place: 'hotelLisbon' }, facts: [], files: [], note: '' },
  { id: 'pt-fado', trip: 'portugal', kind: 'table', title: 'Casa Saudade', by: 'A table for 3, with fado', state: 'booked', code: '', from: { at: `${day(0)}T20:00`, place: 'fado' }, to: null, facts: [], files: [], note: '' },
  { id: 'pt-pena', trip: 'portugal', kind: 'ticket', title: 'Palácio da Pena', by: '3 tickets', state: 'booked', code: 'PNA 10 446', from: { at: `${day(2)}T10:30`, place: 'pena', detail: 'Half an hour from the gate to the door' }, to: null, facts: [], files: [ticket('Tickets.svg', 'Palácio da Pena', [['Time', '10:30'], ['Tickets', '3 adults'], ['Code', 'PNA 10 446']])], note: '' },
  { id: 'pt-cerveja', trip: 'portugal', kind: 'table', title: 'Cervejaria Estrela Azul', by: 'A table for 3', state: 'booked', code: '', from: { at: `${day(3)}T20:00`, place: 'cervejaria' }, to: null, facts: [], files: [], note: '' },
  {
    id: 'pt-train', trip: 'portugal', kind: 'train', title: 'Alfa Pendular 125', by: '3 seats', state: 'booked', code: 'AP-77812', note: 'Sit on the left for the sea after Aveiro.', from: { at: `${day(4)}T11:09`, place: 'apolonia', detail: 'Carriage 4' }, to: { at: `${day(4)}T14:06`, place: 'campanha' },
    facts: [{ label: 'Seats', value: '61, 62 and 64' }], files: [ticket('Train tickets.svg', 'Alfa Pendular 125', [['From', 'Santa Apolónia 11:09'], ['To', 'Campanhã 14:06'], ['Seats', 'Carriage 4: 61, 62, 64']])],
    past: [[-9.0990, 38.7680], [-8.9780, 38.9550], [-8.6760, 39.2370], [-8.4750, 39.4620], [-8.6260, 39.9100], [-8.4360, 40.2250], [-8.6420, 40.6440], [-8.6130, 40.9950], [-8.5980, 41.1280]],
  },
  { id: 'pt-ribeira', trip: 'portugal', kind: 'hotel', title: 'Pensão Ribeira Nova', by: 'A double and a single room', state: 'booked', code: 'RN 5530', from: { at: `${day(4)}T15:00`, place: 'hotelPorto', detail: 'Four floors up, no lift' }, to: { at: `${day(6)}T11:00`, place: 'hotelPorto' }, facts: [], files: [], note: '' },
  { id: 'pt-caves', trip: 'portugal', kind: 'ticket', title: 'Caves Almeida Reis', by: 'Tour and tasting for 3', state: 'booked', code: 'AR-0318', from: { at: `${day(5)}T11:30`, place: 'caves', detail: 'In English' }, to: null, facts: [], files: [], note: '' },
  { id: 'pt-car', trip: 'portugal', kind: 'car', title: 'A small car', by: 'Rota Rentals', state: 'booked', code: '88-ZT-104', from: { at: `${day(6)}T09:30`, place: 'campanha', detail: 'Behind the station' }, to: { at: `${day(7)}T17:00`, place: 'portoairport', detail: 'With a full tank' }, facts: [{ label: 'Drivers', value: 'Sem and Inez' }], files: [], note: '' },
  { id: 'pt-home', trip: 'portugal', kind: 'plane', title: 'Flight SK 1712', by: 'Skylark Air, 3 people', state: 'booked', code: 'P2WX8A', takes: 165, note: '', from: { at: `${day(7)}T19:20`, place: 'portoairport', code: 'OPO' }, to: { at: `${day(7)}T23:05`, place: 'schiphol', code: 'AMS' }, facts: [{ label: 'Seats', value: '9A, 9B and 9C' }], files: [] },
];

const stays = Object.fromEntries(PORTUGAL_PLACES.map(({ id, stay }) => [id, stay]));
export const PORTUGAL_STOPS: readonly Stop[] = stopsOf('portugal', 'sem', {
  [day(0)]: [['schiphol', { booking: 'pt-out', at: '08:05' }], ['hotelLisbon', { booking: 'pt-miradouro', part: 'from', minutes: 30 }], ['cafeAzulejo', { by: 'mila', votes: ['mila', 'inez'] }], ['arco', {}], ['comercio', {}], ['santaluzia', { by: 'inez' }], ['fado', { booking: 'pt-fado', at: '20:00', votes: ['sem', 'mila', 'inez'] }]],
  [day(1)]: [['jeronimos', { votes: ['mila'] }], ['padrao', {}], ['belem', {}], ['lxfactory', { by: 'inez', votes: ['inez'] }]],
  [day(2)]: [['sintraStation', {}], ['pena', { booking: 'pt-pena', at: '10:30', votes: ['sem', 'inez'] }], ['gulbenkian', { by: 'mila' }], ['alcantara', {}]],
  [day(3)]: [['castelo', { votes: ['sem', 'mila'] }], ['graca', { by: 'inez' }], ['se', {}], ['ribeira', { by: 'sem', votes: ['sem', 'inez'], note: 'Lunch. Find the long table at the back.' }], ['bica', { by: 'mila' }], ['carmo', { by: 'mila', votes: ['mila'] }], ['rossio', {}], ['cervejaria', { booking: 'pt-cerveja', at: '20:00' }]],
  [day(4)]: [['apolonia', { booking: 'pt-train', at: '11:09' }], ['hotelPorto', { booking: 'pt-ribeira', part: 'from', minutes: 30 }], ['saobento', {}], ['clerigos', { by: 'inez' }], ['cais', { votes: ['mila'] }], ['adega', { by: 'sem', at: '20:00' }]],
  [day(5)]: [['luis', {}], ['caves', { booking: 'pt-caves', at: '11:30', votes: ['sem', 'inez'] }], ['gaia', {}], ['bolsa', { by: 'mila' }], ['bolhao', { by: 'sem' }], ['lello', { by: 'mila', votes: ['mila'] }], ['morro', { by: 'inez', at: '17:30', note: 'For the sunset.' }]],
  [day(6)]: [['campanha', { booking: 'pt-car', part: 'from', minutes: 30, at: '09:30', means: 'car' }], ['regua', { means: 'car' }], ['galafura', { by: 'inez', means: 'car' }], ['pinhao', { minutes: 120, votes: ['sem', 'mila'] }]],
  [day(7)]: [['mateus', { by: 'mila', means: 'car' }], ['serralves', { by: 'inez', votes: ['inez'], means: 'car' }], ['portoairport', { booking: 'pt-home', at: '19:20' }]],
  maybe: [['azulejo', { by: 'mila', votes: ['mila', 'inez'] }], ['oceanario', { by: 'inez' }], ['musica', { by: 'inez' }], ['foz', { by: 'sem' }], ['peixe', { by: 'sem', votes: ['sem'] }], ['cristal', {}]],
}, stays);

const hours = (many: number): string => new Date(Date.now() - many * 3_600_000).toISOString();
export const PORTUGAL_REMARKS: readonly Omit<Remark, 'id'>[] = [
  { stop: 'portugal-ribeira', by: 'inez', at: hours(3), text: 'There is a stall with only sardines. I am ready.' },
  { stop: 'portugal-carmo', by: 'sem', at: hours(20), text: 'Is that the church without a roof? Then yes.' },
  { stop: 'portugal-pinhao', by: 'mila', at: hours(28), text: 'We still have nowhere to sleep this night.' },
];

export const PORTUGAL_COSTS: readonly Cost[] = costsOf('portugal', 'EUR', [
  ['Flights', 'travel', 612, addDays(PORTUGAL_START, -48), 'sem', three, { booking: 'pt-out' }],
  ['Casa do Miradouro', 'stay', 496, addDays(PORTUGAL_START, -40), 'mila', three, { booking: 'pt-miradouro' }],
  ['Pensão Ribeira Nova', 'stay', 248, addDays(PORTUGAL_START, -38), 'mila', { way: 'shares', parts: { mila: 1, sem: 1, inez: 2 } }, { booking: 'pt-ribeira' }],
  ['Train to Porto', 'travel', 76.5, addDays(PORTUGAL_START, -21), 'inez', three, { booking: 'pt-train' }],
  ['Custard tarts and coffee', 'food', 14.2, day(0), 'inez', three],
  ['Metro cards', 'travel', 31.5, day(0), 'sem', three],
  ['Casa Saudade', 'food', 118, day(0), 'mila', three, { booking: 'pt-fado' }],
  ['Mosteiro dos Jerónimos', 'tickets', 54, day(1), 'mila', three],
  ['Lunch in Belém', 'food', 47.6, day(1), 'inez', three],
  ['A book about tiles', 'shopping', 38, day(1), 'sem', evenly('mila')],
  ['Palácio da Pena', 'tickets', 60, day(2), 'sem', three, { booking: 'pt-pena' }],
  ['Taxi up the hill', 'travel', 13, day(2), 'inez', three],
  ['Dinner in the Bairro Alto', 'food', 83.4, day(2), 'sem', { way: 'amounts', parts: { mila: 24.4, sem: 35.5, inez: 23.5 } }],
  ['Castelo de São Jorge', 'tickets', 45, day(3), 'inez', three],
]);
export const PORTUGAL_PAYMENTS: readonly Payment[] = [{ id: 'pt-pay-1', trip: 'portugal', from: 'inez', to: 'mila', amount: 150, day: addDays(PORTUGAL_START, -30) }];

export const PORTUGAL_THINGS: readonly Thing[] = [
  ...thingsOf('portugal', 'do', [
    ['sem', 'On the way', '*Print the tickets for the palace', 'Find a bed in the Douro valley', 'Driving licence for the car'],
    ['mila', 'On the way', 'Write to the cellar that we come with three', '*Send the address to our parents'],
    ['inez', 'On the way', 'Check in for the flight home'],
  ], { 'Find a bed in the Douro valley': day(4), 'Check in for the flight home': day(6), 'Driving licence for the car': day(6) }),
  ...thingsOf('portugal', 'pack', [[null, 'Together', '*First aid kit', '*Charger for the car'], ['mila', 'Suitcase', '*Swimsuit', '*Walking shoes', '*Sun cream'], ['sem', 'Suitcase', '*Camera', '*Raincoat'], ['inez', 'Suitcase', '*Hat', '*Power bank']]),
];

export const PORTUGAL_PAGES: readonly JournalPage[] = [
  { trip: 'portugal', day: day(0), title: 'Fado until midnight', by: 'mila', weather: '19°, clear', text: '<p>The apartment is at the top of 112 steps, and Sem counted them twice. In the evening the whole cellar was silent for a woman of eighty with the voice of somebody who has seen all of it.</p>', pictures: [{ id: 'a', src: ['street', 'gold'], caption: 'Our street' }, { id: 'b', src: ['table', 'night'], caption: 'Casa Saudade' }] },
  { trip: 'portugal', day: day(1), title: 'Where the ships left', by: 'inez', weather: '21°, windy', text: '<p>We stood in line for the monastery for forty minutes, and it was worth every one of them. <strong>Do not</strong> take the first place with tarts you see.</p>', pictures: [{ id: 'a', src: ['castle', 'mist'], caption: 'The cloister' }, { id: 'b', src: ['sea', 'gold'], caption: 'The tower at low tide' }, { id: 'c', src: ['bridge', 'dusk'], caption: 'From LX Factory' }] },
];
