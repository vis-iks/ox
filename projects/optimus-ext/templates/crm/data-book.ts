import { daysAgo } from './data';
import type { Company, Contact, Deal, Line, Standing } from './model';
import { PRODUCTS } from './names';
import { dayFromNow } from './words';

const company = (id: string, name: string, domain: string, industry: string, size: number, city: string, owner: string | null, made: number): Company => ({ id, name, domain, industry, size, city, owner, made: daysAgo(made) });
export const COMPANIES: readonly Company[] = [
  company('c1', 'Nordfjord Ferries', 'nordfjord.example', 'Ferries', 240, 'Ålesund', 'robin', 130),
  company('c2', 'Veerhaven Harlingen', 'veerhaven.example', 'Harbours', 65, 'Harlingen', 'robin', 420),
  company('c3', 'Costa Verde Ferries', 'costaverde.example', 'Ferries', 410, 'Gijón', 'bo', 95),
  company('c4', 'Baltic Dredging', 'balticdredging.example', 'Dredging', 180, 'Gdańsk', 'bo', 60),
  company('c5', 'Scheepswerf De Hoop', 'dehoop.example', 'Shipyards', 90, 'Den Helder', 'ada', 300),
  company('c6', 'Island Hopper Tours', 'islandhopper.example', 'Tours', 22, 'Texel', 'ada', 48),
  company('c7', 'Port of Vlissingen', 'portvlissingen.example', 'Harbours', 130, 'Vlissingen', 'robin', 210),
  company('c8', 'Clyde Passenger Boats', 'clydeboats.example', 'Ferries', 75, 'Glasgow', 'bo', 33),
  company('c9', 'Port of Skagen', 'portskagen.example', 'Harbours', 58, 'Skagen', 'robin', 12),
  company('c10', 'Visserij Coöperatie Urk', 'visserijurk.example', 'Fishing', 140, 'Urk', 'ada', 500),
  company('c11', 'Lagoon Water Taxi', 'lagoontaxi.example', 'Tours', 48, 'Venice', 'bo', 82),
  company('c12', 'Wadden Tours', 'waddentours.example', 'Tours', 15, 'Lauwersoog', null, 1),
  company('c13', 'Oresund Shipyard', 'oresundyard.example', 'Shipyards', 320, 'Malmö', 'ada', 150),
  company('c14', 'Fährlinie Sylt', 'faehrliniesylt.example', 'Ferries', 110, 'List', 'mei', 610),
];

const person = (id: string, name: string, role: string, company: string, standing: Standing, owner: string | null, made: number, phone: string): Contact => ({
  id, name, role, company, standing, owner, phone, made: daysAgo(made),
  email: `${name.split(' ')[0].toLowerCase().normalize('NFD').replace(/[^a-z]/g, '')}@${COMPANIES.find((own) => own.id === company)!.domain}`,
});
export const CONTACTS: readonly Contact[] = [
  person('p1', 'Ingrid Dahl', 'Head of operations', 'c1', 'lead', 'robin', 128, '+47 555 0112'),
  person('p2', 'Erik Solberg', 'IT', 'c1', 'lead', 'robin', 90, '+47 555 0114'),
  person('p3', 'Tomás Rey', 'Director', 'c3', 'lead', 'bo', 95, '+34 555 0131'),
  person('p4', 'Lucía Fuentes', 'Planner', 'c3', 'lead', 'bo', 70, '+34 555 0132'),
  person('p5', 'Hanneke Postma', 'Harbour master', 'c2', 'customer', 'robin', 420, '+31 555 0101'),
  person('p6', 'Piotr Nowak', 'Fleet manager', 'c4', 'lead', 'bo', 58, '+48 555 0141'),
  person('p7', 'Wim Kooistra', 'Owner', 'c5', 'customer', 'ada', 300, '+31 555 0151'),
  person('p8', 'Sanne Bakker', 'Owner', 'c6', 'lead', 'ada', 48, '+31 555 0161'),
  person('p9', 'Joris Maes', 'Head of the quays', 'c7', 'lead', 'robin', 205, '+31 555 0171'),
  person('p10', 'Fiona Campbell', 'Operations', 'c8', 'lead', 'bo', 33, '+44 555 0181'),
  person('p11', 'Lars Holm', 'Harbour master', 'c9', 'lead', 'robin', 12, '+45 555 0191'),
  person('p12', 'Klaas Romkes', 'Chair', 'c10', 'customer', 'ada', 500, '+31 555 0110'),
  person('p13', 'Giulia Moretti', 'Planner', 'c11', 'lead', 'bo', 82, '+39 555 0121'),
  person('p14', 'Marit Huisman', 'Owner', 'c12', 'lead', null, 1, '+31 555 0122'),
  person('p15', 'Anders Lind', 'Purchasing', 'c13', 'lead', 'ada', 150, '+46 555 0123'),
  person('p16', 'Greta Petersen', 'Director', 'c14', 'customer', 'mei', 610, '+49 555 0124'),
  person('p17', 'Jens Petersen', 'Planner', 'c14', 'customer', 'mei', 400, '+49 555 0125'),
  // From a form on the website: the same person as Ingrid Dahl, which the page finds out by the number.
  { ...person('p18', 'I. Dahl', '', 'c1', 'lead', null, 20, '+47 555 0112'), email: 'dahl@nordfjord.example' },
];

const line = (product: string, count: number, off = 0): Line => ({ product, count, off });
export const total = (lines: readonly Line[]): number => Math.round(lines.reduce((all, { product, count, off }) => all + (PRODUCTS.find(({ id }) => id === product)?.price ?? 0) * count * (1 - off / 100), 0));
type Rest = Partial<Deal> & Pick<Deal, 'stage' | 'owner'>;
const deal = (id: string, title: string, company: string, people: readonly string[], made: number, days: number, { value = 0, lines = [], ...rest }: Rest): Deal => ({
  id, title, company, people, lines, value: lines.length ? total(lines) : value, reached: rest.stage, since: daysAgo(days), source: 'Website', closes: null, closed: null, reason: null, made: daysAgo(made), ...rest,
});
/** One that is over: won, or lost for a reason. */
const over = (id: string, title: string, company: string, owner: string, value: number, ago: number, took: number, reached: string, reason: string | null = null, source = 'Website'): Deal =>
  deal(id, title, company, [], ago + took, ago, { stage: reason ? 'lost' : 'won', reached, owner, value, reason, source, closed: daysAgo(ago), closes: dayFromNow(-ago) });

export const DEALS: readonly Deal[] = [
  deal('d1', 'Planning for 8 ferries', 'c1', ['p1', 'p2'], 75, 4, { stage: 'sign', owner: 'robin', lines: [line('plan', 8, 10), line('crew', 8), line('start', 1)], closes: dayFromNow(3), source: 'Trade fair' }),
  deal('d2', 'Berths for the outer harbour', 'c7', ['p9'], 48, 9, { stage: 'offer', owner: 'robin', lines: [line('berth', 6), line('screens', 4), line('start', 1)], closes: dayFromNow(18) }),
  deal('d3', 'The whole fleet', 'c3', ['p3', 'p4'], 62, 25, { stage: 'offer', owner: 'bo', lines: [line('plan', 14, 15), line('crew', 14, 15), line('start', 2)], closes: dayFromNow(26), source: 'We called them' }),
  deal('d4', 'Rosters for the dredgers', 'c4', ['p6'], 40, 11, { stage: 'demo', owner: 'bo', lines: [line('crew', 9)], closes: dayFromNow(40), source: 'Trade fair' }),
  deal('d5', 'Trips around the island', 'c6', ['p8'], 30, 19, { stage: 'demo', owner: 'ada', value: 7200, closes: dayFromNow(12), source: 'Someone told them' }),
  deal('d6', 'Two more quays', 'c2', ['p5'], 9, 3, { stage: 'offer', owner: 'robin', lines: [line('berth', 2)], closes: dayFromNow(8), source: 'Existing customer' }),
  deal('d7', 'Boats on the Clyde', 'c8', ['p10'], 28, 8, { stage: 'talk', owner: 'bo', value: 14_400, closes: dayFromNow(55), source: 'We called them' }),
  deal('d8', 'Planning for the harbour', 'c9', ['p11'], 11, 5, { stage: 'talk', owner: 'robin', value: 18_000, closes: dayFromNow(60), source: 'Someone told them' }),
  deal('d9', 'Taxis on the water', 'c11', ['p13'], 50, 22, { stage: 'talk', owner: 'bo', value: 21_600, closes: dayFromNow(34) }),
  deal('d10', 'Docks and slipways', 'c13', ['p15'], 21, 6, { stage: 'demo', owner: 'ada', value: 32_400, closes: dayFromNow(70), source: 'Trade fair' }),
  deal('d11', 'Rosters as well', 'c14', ['p16', 'p17'], 6, 6, { stage: 'new', owner: 'mei', lines: [line('crew', 6)], closes: dayFromNow(45), source: 'Existing customer' }),
  deal('d12', 'Asked for a demo', 'c12', ['p14'], 1, 1, { stage: 'new', owner: null, value: 4800, closes: dayFromNow(50) }),
  deal('d13', 'Screens for the fish auction', 'c10', ['p12'], 14, 10, { stage: 'new', owner: 'ada', lines: [line('screens', 5)], closes: dayFromNow(-4), source: 'Existing customer' }),
  over('d20', 'Berths, first year', 'c2', 'robin', 14_400, 8, 41, 'sign', null, 'Trade fair'),
  over('d21', 'Dock planning', 'c5', 'ada', 26_800, 14, 55, 'sign', null, 'Someone told them'),
  over('d22', 'Winter timetable', 'c14', 'mei', 12_600, 20, 25, 'offer', null, 'Existing customer'),
  over('d23', 'Tours in the bay', 'c11', 'bo', 9600, 17, 30, 'demo', 'Too expensive'),
  over('d24', 'Second yard', 'c5', 'ada', 21_000, 39, 60, 'sign', null, 'Existing customer'),
  over('d25', 'Fishing fleet', 'c10', 'ada', 33_600, 47, 72, 'sign'),
  over('d26', 'Ferry pilot', 'c1', 'robin', 11_000, 52, 33, 'offer', null, 'We called them'),
  over('d27', 'Rowing boats', 'c6', 'ada', 3000, 44, 12, 'talk', 'No time for it now'),
  over('d28', 'Planning, south coast', 'c3', 'bo', 28_800, 71, 48, 'offer', 'Went to somebody else', 'We called them'),
  over('d29', 'Summer timetable', 'c14', 'mei', 18_200, 78, 36, 'sign', null, 'Existing customer'),
  over('d30', 'Quay screens', 'c7', 'robin', 8100, 83, 28, 'sign'),
  over('d31', 'Pilot boats', 'c8', 'bo', 16_800, 88, 51, 'offer', null, 'Trade fair'),
  over('d32', 'Dredging in the north', 'c4', 'bo', 24_000, 104, 40, 'demo', 'Something is missing', 'Trade fair'),
  over('d33', 'Yard in Malmö', 'c13', 'ada', 38_400, 112, 90, 'sign', null, 'Someone told them'),
  over('d34', 'Boat trips', 'c12', 'robin', 4800, 118, 22, 'talk', 'Does not answer any more'),
  over('d35', 'First season', 'c14', 'mei', 15_000, 140, 30, 'sign', null, 'Existing customer'),
  over('d36', 'Harbour rosters', 'c2', 'robin', 19_200, 146, 44, 'sign'),
  over('d37', 'Crew planning', 'c10', 'ada', 22_800, 151, 38, 'offer', 'Too expensive'),
];
