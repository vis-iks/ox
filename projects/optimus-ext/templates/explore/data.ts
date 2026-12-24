import type { LngLat, MapPlace } from 'optimus-ext/geo';
import type { MapFilterCategory } from 'optimus-ext/map-filter';
import type { Week } from './hours';
import { type Scene, drawScene } from './pictures';

export interface Photo {
  readonly id: string;
  readonly src: string;
  readonly by: string;
  /** ISO. */
  readonly at: string;
}
export interface Review {
  readonly id: string;
  readonly author: string;
  readonly stars: number;
  readonly at: string;
  readonly text: string;
  readonly helpful: number;
  readonly photos?: readonly Photo[];
  /** What the owner says to it. */
  readonly reply?: string;
}
export interface About {
  /** What it is, in a few words. */
  readonly kind: string;
  /** From 1 to 4 euro signs, 0 for free. */
  readonly price: number;
  readonly hours: Week;
  /** The hour it is at its fullest. */
  readonly peak: number;
  readonly phone?: string;
  readonly website?: string;
  readonly text: string;
  readonly facilities: readonly string[];
  /** How many gave 5, 4, 3, 2 and 1 star before the reviews below. */
  readonly votes: readonly number[];
  readonly photos: readonly Photo[];
  readonly reviews: readonly Review[];
}
export type Spot = MapPlace<About> & { readonly data: About };

export const ME = 'You';
export const HOME: LngLat = [4.8772, 52.3702];
export const WORK: LngLat = [4.9049, 52.3702];

export const KINDS: readonly (MapFilterCategory & { readonly scenes: readonly Scene[] })[] = [
  { id: 'Restaurants', label: 'Restaurants', icon: 'pi pi-shop', color: 'var(--p-orange-500)', scenes: ['plate', 'street', 'plate', 'bar'] },
  { id: 'Coffee', label: 'Coffee', icon: 'pi pi-heart', color: 'var(--p-amber-600)', scenes: ['cup', 'street', 'cup', 'shelf'] },
  { id: 'Museums', label: 'Museums', icon: 'pi pi-building-columns', color: 'var(--p-violet-500)', scenes: ['hall', 'street', 'hall', 'hall'] },
  { id: 'Parks', label: 'Parks', icon: 'pi pi-sun', color: 'var(--p-green-600)', scenes: ['park', 'park', 'park', 'street'] },
  { id: 'Bars', label: 'Bars', icon: 'pi pi-headphones', color: 'var(--p-pink-500)', scenes: ['bar', 'street', 'bar', 'bar'] },
  { id: 'Shops', label: 'Shops', icon: 'pi pi-shopping-bag', color: 'var(--p-sky-600)', scenes: ['shelf', 'street', 'shelf', 'shelf'] },
  { id: 'Hotels', label: 'Hotels', icon: 'pi pi-moon', color: 'var(--p-indigo-500)', scenes: ['room', 'street', 'room', 'cup'] },
];

const every = (from: number, to: number, change: Readonly<Record<number, readonly [number, number] | null>> = {}): Week =>
  Array.from({ length: 7 }, (_, day) => (day in change ? (change[day] ? [[change[day][0] * 60, change[day][1] * 60]] : []) : [[from * 60, to * 60]]));
export const HOURS = {
  morning: every(7.5, 17, { 0: [9, 16] }),
  lunch: every(10, 22.5, { 5: [10, 24], 6: [10, 24] }),
  dinner: every(17.5, 23, { 1: null }),
  long: every(9, 23),
  bar: every(16, 25, { 5: [15, 27], 6: [14, 27] }),
  museum: every(9, 17),
  small: every(10, 17, { 1: null }),
  shop: every(9, 18, { 0: [12, 17], 4: [9, 21] }),
  grocer: every(8, 22),
  always: every(0, 24),
} as const satisfies Record<string, Week>;

type Row = readonly [id: string, title: string, category: string, kind: string, lng: number, lat: number, address: string, price: number, hours: keyof typeof HOURS, votes: number, score: number, text: string];
const ROWS: readonly Row[] = [
  ['markt', 'Eethuis de Markt', 'Restaurants', 'Dutch restaurant', 4.8952, 52.3702, 'Nes 41', 3, 'dinner', 384, 4.8, 'Four dishes on the menu, written on the wall every afternoon.'],
  ['zuid', 'Bar Zuid', 'Restaurants', 'Lunch and dinner', 4.8815, 52.3546, 'Roelof Hartplein 4', 2, 'lunch', 212, 4.1, 'A corner room with big windows. Soup at noon, small plates at night.'],
  ['noord', 'Noedels van Noor', 'Restaurants', 'Noodle bar', 4.8921, 52.3773, 'Haarlemmerstraat 60', 1, 'lunch', 921, 4.6, 'Broth from eight in the morning and a counter for twelve.'],
  ['oven', 'De Oude Oven', 'Restaurants', 'Pizzeria', 4.8729, 52.3672, 'Kinkerstraat 88', 2, 'dinner', 1204, 4.4, 'Wood oven, long tables, and a garden behind the kitchen.'],
  ['saffraan', 'Saffraan', 'Restaurants', 'Persian restaurant', 4.8998, 52.3589, 'Frederiksplein 19', 2, 'dinner', 467, 4.7, 'Stews that take a day, and rice with a crust you fight over.'],
  ['haring', 'Haring & Zo', 'Restaurants', 'Fish stand', 4.8893, 52.3688, 'Koningsplein 2', 1, 'morning', 733, 4.5, 'Herring over the counter, eaten standing up.'],
  ['groen', 'Groene Vork', 'Restaurants', 'Vegetarian restaurant', 4.9172, 52.3618, 'Linnaeusstraat 12', 2, 'lunch', 288, 4.3, 'Vegetables from three farms near the city, on six plates.'],
  ['taco', 'Taqueria Luna', 'Restaurants', 'Mexican restaurant', 4.8934, 52.3541, 'Ferdinand Bolstraat 120', 1, 'long', 645, 4.2, 'Tacos on corn from their own mill.'],
  ['kaptein', 'Het Kapiteinshuis van de Oostelijke Eilanden', 'Restaurants', 'Seafood restaurant', 4.9231, 52.3726, 'Kattenburgerstraat 5', 4, 'dinner', 158, 4.6, 'Six courses with a view over the docks.'],
  ['kade', 'Koffie aan de Kade', 'Coffee', 'Coffee bar', 4.8841, 52.3727, 'Keizersgracht 118', 1, 'morning', 322, 4.6, 'Filter coffee and a bench outside that gets the sun until noon.'],
  ['brand', 'Branderij Zes', 'Coffee', 'Coffee roaster', 4.8745, 52.3727, 'De Clercqstraat 34', 2, 'morning', 541, 4.7, 'They roast on Tuesday. You smell it two streets away.'],
  ['hoek', 'Het Hoekje', 'Coffee', 'Coffee and cake', 4.8917, 52.3621, 'Weteringschans 101', 1, 'morning', 176, 4.0, 'Apple pie, and chairs that do not match.'],
  ['pers', 'Pers & Filter', 'Coffee', 'Coffee bar', 4.9113, 52.3666, 'Plantage Middenlaan 14', 1, 'morning', 264, 4.5, 'Next to the gardens, with room for a laptop until twelve.'],
  ['station', 'Perron Koffie', 'Coffee', 'Coffee to go', 4.8996, 52.3782, 'Stationsplein 9', 1, 'grocer', 1310, 3.7, 'Quick, by the trains.'],
  ['rijks', 'Rijksmuseum', 'Museums', 'Art museum', 4.8852, 52.36, 'Museumstraat 1', 3, 'museum', 11021, 4.8, 'Eight centuries of Dutch art, with a passage for bikes under it.'],
  ['stadsarchief', 'Stadsarchief', 'Museums', 'City archive', 4.8927, 52.3649, 'Vijzelstraat 32', 0, 'small', 612, 4.4, 'Old maps and photos of every street, in a former bank.'],
  ['scheepvaart', 'Scheepvaartmuseum', 'Museums', 'Maritime museum', 4.9149, 52.3717, 'Kattenburgerplein 1', 3, 'museum', 4870, 4.5, 'A whole ship at the pier, and a hall full of sea charts.'],
  ['huis', 'Huis aan de Gracht', 'Museums', 'Historic house', 4.8884, 52.3665, 'Herengracht 386', 2, 'small', 398, 4.3, 'Five rooms as they were in 1690.'],
  ['foto', 'Fotokelder', 'Museums', 'Photo gallery', 4.8899, 52.3641, 'Keizersgracht 609', 2, 'small', 844, 4.4, 'Photographs in a cellar, a new show every eight weeks.'],
  ['vondel', 'Vondelpark', 'Parks', 'City park', 4.8685, 52.3579, 'Vondelpark', 0, 'always', 9331, 4.7, 'Lawns, ponds and a stage that is free in summer.'],
  ['wester', 'Westerpark', 'Parks', 'City park', 4.8746, 52.3868, 'Haarlemmerweg 8', 0, 'always', 4140, 4.6, 'A park along the railway with a gasworks full of places to eat.'],
  ['ooster', 'Oosterpark', 'Parks', 'City park', 4.9213, 52.3598, "'s-Gravesandestraat 1", 0, 'always', 3208, 4.5, 'Old trees, herons, and a playground at each end.'],
  ['sarphati', 'Sarphatipark', 'Parks', 'Neighbourhood park', 4.8963, 52.3546, 'Sarphatipark', 0, 'always', 1822, 4.5, 'A small green square between the market streets.'],
  ['hortus', 'Hortus Botanicus', 'Parks', 'Botanical garden', 4.9079, 52.3669, 'Plantage Middenlaan 2', 2, 'museum', 2710, 4.6, 'Palms, butterflies and a tree older than the city hall.'],
  ['nacht', 'Nachtboot', 'Bars', 'Live music', 4.9052, 52.3759, 'Oosterdokskade 10', 2, 'bar', 508, 4.3, 'Jazz below deck, four evenings a week.'],
  ['proef', 'Proeflokaal Anker', 'Bars', 'Tasting room', 4.8902, 52.3745, 'Spuistraat 12', 2, 'bar', 957, 4.6, 'Forty bottles and one table by the stove.'],
  ['dak', 'Dakterras Weesper', 'Bars', 'Rooftop bar', 4.9081, 52.3617, 'Weesperplein 4', 3, 'bar', 701, 4.0, 'The whole city, from the ninth floor.'],
  ['biljart', 'Biljartcafé Oost', 'Bars', 'Pool hall', 4.9262, 52.3611, 'Wijttenbachstraat 70', 1, 'bar', 143, 4.2, 'Six tables, and nobody in a hurry.'],
  ['boek', 'Boekhandel Regen', 'Shops', 'Bookshop', 4.8874, 52.3700, 'Singel 335', 2, 'shop', 366, 4.8, 'Three floors, and somebody on each who has read it.'],
  ['fiets', 'Fietsenmaker Spaak', 'Shops', 'Bike repair', 4.8687, 52.3655, 'Jan Pieter Heijestraat 90', 2, 'shop', 189, 4.7, 'A flat tyre while you wait.'],
  ['kaas', 'Kaashuis Boterberg', 'Shops', 'Cheese shop', 4.8839, 52.3766, 'Haarlemmerdijk 41', 2, 'shop', 422, 4.6, 'Taste before you buy, they insist.'],
  ['buurt', 'Buurtsuper Van Woustraat', 'Shops', 'Supermarket', 4.8995, 52.3551, 'Van Woustraat 80', 1, 'grocer', 274, 3.9, 'Everything for tonight, until ten.'],
  ['bloem', 'Bloemen op Maandag', 'Shops', 'Flower shop', 4.8803, 52.3642, 'Leidseplein 3', 1, 'shop', 97, 4.4, 'Bunches by the colour.'],
  ['gracht', 'Hotel Drie Grachten', 'Hotels', 'Hotel', 4.8967, 52.3664, 'Kloveniersburgwal 95', 3, 'always', 830, 4.5, 'Thirty rooms in four canal houses.'],
  ['tram', 'Hostel Tram 10', 'Hotels', 'Hostel', 4.8736, 52.3787, 'Van Hallstraat 50', 1, 'always', 1490, 4.2, 'Beds in a former tram depot, with a kitchen for all.'],
  ['ijzicht', 'IJzicht', 'Hotels', 'Hotel', 4.9132, 52.3772, 'Piet Heinkade 11', 4, 'always', 655, 4.4, 'Ships go past the window.'],
];

const PEOPLE = ['Lena Mulder', 'Tom Bakker', 'Ines Costa', 'Bo Janssen', 'Mei Tanaka', 'Samira Haddad', 'Noor de Vries', 'Jonas Weber', 'Ada Vermeer', 'Luca Ricci', 'Priya Nair', 'Sam Okafor', 'Eva Lindqvist', 'Daan Visser'];
/** Per kind of place: the words people come back to, and what they wrote. The number is the stars. */
const SAID: Readonly<Record<string, { readonly topics: readonly string[]; readonly texts: readonly (readonly [number, string])[] }>> = {
  Restaurants: { topics: ['soup', 'service', 'terrace', 'portions', 'price', 'table'], texts: [[5, 'Short menu, and everything on it is right. The soup alone is worth the trip.'], [4, 'Lovely food and quick service. Book a table, we waited half an hour.'], [5, 'We sat on the terrace until it was dark. Nobody rushed us.'], [3, 'Good taste, small portions for the price.'], [4, 'Friendly service and a dessert to come back for. A bit loud inside.'], [2, 'Our table was next to the door and the soup came lukewarm. They did take it off the bill.'], [5, 'Took my parents here. Three courses, honest portions, fair price.'], [4, 'Good for a quick lunch at the counter.'], [1, 'Closed for a private party, and it said so nowhere.']] },
  Coffee: { topics: ['coffee', 'terrace', 'laptop', 'cake', 'queue', 'staff'], texts: [[5, 'The best filter coffee in the area, and the staff remember what you had.'], [4, 'Good coffee, and the terrace gets the sun until noon.'], [4, 'Busy on Saturday, quiet the rest of the week. The queue moves fast.'], [3, 'Fine coffee, dry cake.'], [5, 'Worked here all morning, laptop welcome before twelve.'], [2, 'Waited in the queue for ten minutes and they were out of oat milk.'], [5, 'Come for the apple cake. Come early.']] },
  Museums: { topics: ['ticket', 'morning', 'children', 'audio tour', 'crowded', 'café'], texts: [[5, 'Go in the morning, the big hall is empty then.'], [5, 'The audio tour is worth it, we stayed for four hours.'], [4, 'Beautiful, but crowded after eleven. Buy your ticket online.'], [4, 'Good with children: there is a hunt with eight objects to find.'], [3, 'Half of the rooms were closed. Nice café, though.'], [5, 'I have lived here for years and saw something new.'], [2, 'My ticket said ten, we got in at ten to eleven.']] },
  Parks: { topics: ['dogs', 'playground', 'running', 'quiet', 'ducks', 'benches'], texts: [[5, 'Lovely in the rain, too.'], [5, 'My usual running loop, a bit over three kilometres.'], [4, 'Quiet on weekday mornings. Plenty of benches by the water.'], [4, 'Good playground, and dogs can be off the lead in the east part.'], [3, 'Full on the first warm Sunday. Bring a bag for your litter.'], [5, 'Sat an hour watching the ducks. Best hour of the week.']] },
  Bars: { topics: ['music', 'beer', 'view', 'staff', 'prices', 'seats'], texts: [[5, 'Great music, and you can still hear each other.'], [4, 'Good beer and kind staff who know it well.'], [3, 'The view is great, the prices are too.'], [4, 'Few seats, so come before nine.'], [2, 'Too full to reach the bar.'], [5, 'Stayed longer than planned, twice.']] },
  Shops: { topics: ['staff', 'advice', 'prices', 'opening hours', 'gift'], texts: [[5, 'The staff take their time. Left with the right thing for once.'], [4, 'Good advice and normal prices.'], [5, 'Found a gift in five minutes, wrapped and all.'], [3, 'Nice shop, but check the opening hours on Sunday.'], [2, 'The one thing I came for was sold out.']] },
  Hotels: { topics: ['breakfast', 'room', 'bed', 'noise', 'location', 'staff'], texts: [[5, 'Quiet room at the back, good bed, and breakfast until eleven.'], [4, 'You cannot beat the location. The stairs are steep.'], [3, 'Small room and some noise from the street.'], [4, 'Kind staff, they kept our bags until the evening.'], [2, 'Cold shower on the second day.']] },
};
const REPLIES = ['Thank you! See you next time.', 'We are sorry it went that way. Write to us, we would like to make it right.', 'Good to hear. We will tell the kitchen.', 'Thanks for telling us. We changed it this week.'];
const FACILITIES: Readonly<Record<string, readonly string[]>> = {
  Restaurants: ['Wheelchair access', 'Outdoor seating', 'Vegetarian dishes', 'Takes bookings', 'Card only', 'High chairs'],
  Coffee: ['Outdoor seating', 'Wifi', 'Takeaway', 'Dogs welcome', 'Card only'],
  Museums: ['Wheelchair access', 'Lockers', 'Café', 'Museum shop', 'Free for children'],
  Parks: ['Playground', 'Toilets', 'Dogs welcome', 'Drinking water', 'Bike paths'],
  Bars: ['Live music', 'Outdoor seating', 'Snacks', 'Card only'],
  Shops: ['Wheelchair access', 'Pick up in store', 'Gift wrapping', 'Card only'],
  Hotels: ['Wifi', 'Breakfast', 'Lift', 'Luggage storage', 'Bikes for rent', 'Pets welcome'],
};

const ago = (days: number): string => new Date(Date.now() - days * 86_400_000).toISOString();
export const topicsOf = (category?: string): readonly string[] => SAID[category ?? '']?.topics ?? [];

function spot([id, title, category, kind, lng, lat, address, price, hours, votes, score, text]: Row, seed: number): Spot {
  const look = KINDS.find((own) => own.id === category)!;
  const said = SAID[category].texts;
  const count = 3 + ((seed * 5) % (said.length - 2));
  const high = Math.max(0, Math.min(1, (score - 3.4) / 1.5));
  const parts = [0.18 + 0.68 * high, 0.42 - 0.3 * high, 0.22 - 0.17 * high, 0.1 - 0.08 * high, 0.08 - 0.07 * high];
  const photo = (index: number): Photo => ({ id: `${id}-${index}`, src: drawScene(look.scenes[index % look.scenes.length], seed * 37 + index * 23), by: PEOPLE[(seed + index * 3) % PEOPLE.length], at: ago(6 + index * 17 + seed) });
  return {
    id, title, category, address, position: [lng, lat], subtitle: kind, icon: look.icon, color: look.color,
    data: {
      kind, price, text, hours: HOURS[hours], peak: { Coffee: 11, Museums: 14, Bars: 22, Hotels: 17 }[category] ?? (hours === 'dinner' ? 20 : 15),
      phone: category === 'Parks' ? undefined : `020 555 ${String(1000 + seed * 137).slice(0, 4)}`,
      website: `${id}.example`,
      facilities: FACILITIES[category].filter((_, index) => (index + seed) % 4 !== 3),
      votes: parts.map((part) => Math.round(part * votes)),
      photos: Array.from({ length: 5 + (seed % 5) }, (_, index) => photo(index)),
      reviews: Array.from({ length: count }, (_, index): Review => {
        const [stars, words] = said[(seed + index) % said.length];
        return { id: `${id}-r${index}`, author: PEOPLE[(seed * 3 + index * 5) % PEOPLE.length], stars, text: words, at: ago(2 + index * (9 + (seed % 11))), helpful: (seed * 7 + index * 11) % 24, photos: index % 3 === 1 ? [photo(index + 1), photo(index + 2)] : undefined, reply: stars < 3 ? REPLIES[1] : (index + seed) % 4 === 0 ? REPLIES[(seed + index) % 2 ? 0 : 2] : undefined };
      }).sort((a, b) => b.at.localeCompare(a.at)),
    },
  };
}
export const SPOTS: readonly Spot[] = ROWS.map(spot);
