import { JAPAN, JAPAN_BOOKINGS, JAPAN_COSTS, JAPAN_REMARKS, JAPAN_STOPS, JAPAN_THINGS } from './data-japan';
import { NEWYORK, NEWYORK_REMARKS, NEWYORK_STOPS, NEWYORK_THINGS } from './data-newyork';
import { PORTUGAL, PORTUGAL_BOOKINGS, PORTUGAL_COSTS, PORTUGAL_PAGES, PORTUGAL_PAYMENTS, PORTUGAL_REMARKS, PORTUGAL_STOPS, PORTUGAL_THINGS } from './data-portugal';
import { SCOTLAND, SCOTLAND_BOOKINGS, SCOTLAND_COSTS, SCOTLAND_PAGES, SCOTLAND_PAYMENTS, SCOTLAND_REMARKS, SCOTLAND_STOPS, SCOTLAND_THINGS } from './data-scotland';
import type { Booking, Cost, JournalPage, Notice, Payment, Place, Remark, Stop, Thing, Trip } from './model';
import { JAPAN_PLACES } from './places-japan';
import { NEWYORK_PLACES } from './places-newyork';
import { PORTUGAL_PLACES } from './places-portugal';
import { SCOTLAND_PLACES } from './places-scotland';
import { addDays } from './words';

/** Everything the app begins with, put together. In your app all of this comes from your API. */
export const TRIPS: readonly Trip[] = [PORTUGAL, JAPAN, NEWYORK, SCOTLAND];
export const PLACES: readonly Place[] = [...JAPAN_PLACES, ...PORTUGAL_PLACES, ...SCOTLAND_PLACES, ...NEWYORK_PLACES];
export const STOPS: readonly Stop[] = [...JAPAN_STOPS, ...PORTUGAL_STOPS, ...SCOTLAND_STOPS, ...NEWYORK_STOPS];
export const BOOKINGS: readonly Booking[] = [...JAPAN_BOOKINGS, ...PORTUGAL_BOOKINGS, ...SCOTLAND_BOOKINGS];
export const COSTS: readonly Cost[] = [...JAPAN_COSTS, ...PORTUGAL_COSTS, ...SCOTLAND_COSTS];
export const PAYMENTS: readonly Payment[] = [...PORTUGAL_PAYMENTS, ...SCOTLAND_PAYMENTS];
export const THINGS: readonly Thing[] = [...JAPAN_THINGS, ...PORTUGAL_THINGS, ...SCOTLAND_THINGS, ...NEWYORK_THINGS];
export const REMARKS: readonly Remark[] = [...JAPAN_REMARKS, ...PORTUGAL_REMARKS, ...SCOTLAND_REMARKS, ...NEWYORK_REMARKS].map((own, at) => ({ ...own, id: `remark-${at + 1}` }));
export const PAGES: readonly JournalPage[] = [...PORTUGAL_PAGES, ...SCOTLAND_PAGES];

/** Who has the same trip on their screen now, and which day they look at. */
export const LOOKING: Readonly<Record<string, readonly { readonly person: string; readonly where: string }[]>> = {
  japan: [{ person: 'sem', where: addDays(JAPAN.from!, 3) }, { person: 'yara', where: addDays(JAPAN.from!, 6) }],
  portugal: [{ person: 'inez', where: addDays(PORTUGAL.from!, 3) }],
  scotland: [],
  newyork: [{ person: 'yara', where: 'food' }],
};

const ago = (hours: number): string => new Date(Date.now() - hours * 3_600_000).toISOString();
export const NOTICES: readonly Notice[] = [
  { id: 'n1', to: 'mila', by: 'yara', title: 'Yara wrote about Kaiseki Aoyagi', body: 'It is a lot of money for one dinner, but it is the one I remember from last time.', at: ago(5), read: false, icon: 'pi pi-comment', place: { page: 'trip', trip: 'japan', tab: 'plan' } },
  { id: 'n2', to: 'mila', by: 'inez', title: 'Inez wrote about Mercado da Ribeira', body: 'There is a stall with only sardines. I am ready.', at: ago(3), read: false, icon: 'pi pi-comment', place: { page: 'trip', trip: 'portugal', tab: 'today' } },
  { id: 'n3', to: 'mila', by: 'tobias', title: 'Tobias paid for Shibuya Lookout', body: '¥10,000 for the four of you', at: ago(288), read: true, icon: 'pi pi-receipt', place: { page: 'trip', trip: 'japan', tab: 'costs' } },
  { id: 'n4', to: 'sem', by: 'mila', title: 'Mila wrote about Pinhão', body: 'We still have nowhere to sleep this night.', at: ago(28), read: false, icon: 'pi pi-comment', place: { page: 'trip', trip: 'portugal', tab: 'plan' } },
  { id: 'n5', to: 'inez', by: 'mila', title: 'Mila shared Tokyo and Kyoto with you', body: 'You can look, vote and write.', at: ago(72), read: true, icon: 'pi pi-share-alt', place: { page: 'trip', trip: 'japan', tab: 'plan' } },
];
