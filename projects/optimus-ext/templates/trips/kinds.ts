import type { OpeningSpan } from 'optimus-ext/opening-hours';
import type { City, CityId, CostKind, Currency, PlaceKind, Trip } from './model';

/** The same hours every day, but for the days it is closed (0 is Sunday). */
export const daily = (from: string, to: string, closed: readonly number[] = []): readonly OpeningSpan[] => [{ days: [0, 1, 2, 3, 4, 5, 6].filter((day) => !closed.includes(day)), from, to }];

export const PLACE_KINDS: readonly { readonly id: PlaceKind; readonly name: string; readonly more: string; readonly icon: string }[] = [
  { id: 'sight', name: 'Sight', more: 'Sights', icon: 'pi pi-camera' },
  { id: 'museum', name: 'Museum', more: 'Museums', icon: 'pi pi-building-columns' },
  { id: 'temple', name: 'Temple or church', more: 'Temples and churches', icon: 'pi pi-bell' },
  { id: 'castle', name: 'Castle or palace', more: 'Castles and palaces', icon: 'pi pi-crown' },
  { id: 'park', name: 'Park or garden', more: 'Parks and gardens', icon: 'pi pi-sun' },
  { id: 'view', name: 'Viewpoint', more: 'Viewpoints', icon: 'pi pi-eye' },
  { id: 'walk', name: 'Neighbourhood', more: 'Neighbourhoods', icon: 'pi pi-compass' },
  { id: 'food', name: 'Restaurant', more: 'Restaurants', icon: 'pi pi-shop' },
  { id: 'cafe', name: 'Café', more: 'Cafés', icon: 'pi pi-shop' },
  { id: 'bar', name: 'Bar', more: 'Bars', icon: 'pi pi-shop' },
  { id: 'market', name: 'Market', more: 'Markets', icon: 'pi pi-shopping-bag' },
  { id: 'station', name: 'Station', more: 'Stations', icon: 'pi pi-directions' },
  { id: 'airport', name: 'Airport', more: 'Airports', icon: 'pi pi-send' },
  { id: 'hotel', name: 'Hotel', more: 'Hotels', icon: 'pi pi-moon' },
];
export const placeKind = (id: PlaceKind) => PLACE_KINDS.find((own) => own.id === id)!;

export const CITIES: Readonly<Record<CityId, City>> = {
  amsterdam: { id: 'amsterdam', name: 'Amsterdam', country: 'Netherlands', at: [4.7639, 52.3086] },
  tokyo: { id: 'tokyo', name: 'Tokyo', country: 'Japan', at: [139.755, 35.685] },
  kyoto: { id: 'kyoto', name: 'Kyoto', country: 'Japan', at: [135.768, 35.005] },
  nara: { id: 'nara', name: 'Nara', country: 'Japan', at: [135.838, 34.685] },
  osaka: { id: 'osaka', name: 'Osaka', country: 'Japan', at: [135.244, 34.4363] },
  lisbon: { id: 'lisbon', name: 'Lisbon', country: 'Portugal', at: [-9.139, 38.713] },
  sintra: { id: 'sintra', name: 'Sintra', country: 'Portugal', at: [-9.388, 38.793] },
  porto: { id: 'porto', name: 'Porto', country: 'Portugal', at: [-8.612, 41.145] },
  douro: { id: 'douro', name: 'Douro valley', country: 'Portugal', at: [-7.68, 41.18] },
  edinburgh: { id: 'edinburgh', name: 'Edinburgh', country: 'Scotland', at: [-3.19, 55.95] },
  highlands: { id: 'highlands', name: 'Highlands', country: 'Scotland', at: [-4.7, 57.1] },
  skye: { id: 'skye', name: 'Skye', country: 'Scotland', at: [-6.25, 57.42] },
  glasgow: { id: 'glasgow', name: 'Glasgow', country: 'Scotland', at: [-4.27, 55.866] },
  newyork: { id: 'newyork', name: 'New York', country: 'United States', at: [-73.985, 40.745] },
};
/** Where a trip can go: the cities with places in them. */
export const DESTINATIONS: readonly CityId[] = ['tokyo', 'kyoto', 'nara', 'lisbon', 'porto', 'douro', 'edinburgh', 'highlands', 'skye', 'glasgow', 'newyork'];
export const CURRENCY_OF: Readonly<Record<string, Currency>> = { Netherlands: 'EUR', Japan: 'JPY', Portugal: 'EUR', Scotland: 'GBP', 'United States': 'USD' };

export const COST_KINDS: readonly { readonly id: CostKind; readonly name: string; readonly icon: string; readonly hue: string }[] = [
  { id: 'travel', name: 'Getting around', icon: 'pi pi-directions', hue: 'sky' },
  { id: 'stay', name: 'Places to sleep', icon: 'pi pi-moon', hue: 'indigo' },
  { id: 'food', name: 'Food and drink', icon: 'pi pi-shop', hue: 'orange' },
  { id: 'tickets', name: 'Tickets', icon: 'pi pi-ticket', hue: 'pink' },
  { id: 'shopping', name: 'Shopping', icon: 'pi pi-shopping-bag', hue: 'teal' },
  { id: 'other', name: 'Other', icon: 'pi pi-receipt', hue: 'slate' },
];
export const costKind = (id: CostKind) => COST_KINDS.find((own) => own.id === id)!;

/** A colour for each day, that white can be read on. They come back after eleven days. */
const HUES = ['sky-600', 'orange-600', 'emerald-600', 'violet-600', 'rose-600', 'cyan-700', 'amber-700', 'fuchsia-600', 'lime-700', 'indigo-600', 'red-700'];
/** The colour of a day of the trip; a list has none. */
export const dayColor = (trip: Pick<Trip, 'from'>, day: string): string => (trip.from ? `var(--p-${HUES[Math.max(0, Math.round((Date.parse(day) - Date.parse(trip.from)) / 86_400_000)) % HUES.length]})` : LIST_COLOR);
export const LIST_COLOR = 'var(--p-slate-500)';
