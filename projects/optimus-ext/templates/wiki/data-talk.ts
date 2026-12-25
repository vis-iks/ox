import { p, who } from './html';
import type { Event, Notice, Remark } from './model';
import { daysAgo } from './words';

const IDRIS = who('idris', 'Idris Haddad');
const said = (id: string, page: string, by: string, days: number, html: string, more: Partial<Remark> = {}): Remark => ({ id, page, by, html, at: daysAgo(days), under: null, quote: null, solved: null, reactions: [], ...more });

export const REMARKS: readonly Remark[] = [
  said('r-soak', 'rye', 'kofi', 2.4, p('Four hours is not enough for the sunflower seeds from the new sack. Shall we make it overnight, full stop?'), { quote: 'for at least four hours' }),
  said('r-soak-1', 'rye', 'sara', 2.2, p('I did overnight on Thursday and nobody lost a tooth.'), { under: 'r-soak', reactions: [{ emoji: '😄', count: 2, mine: true, people: ['Idris Haddad', 'Kofi Mensah'] }] }),
  said('r-rye-1', 'rye', 'joris', 9, p('Customers keep asking whether it can be sliced. Can it?')),
  said('r-rye-2', 'rye', 'idris', 8.8, p('From the second day, on the coarse setting. I will put it on the page.'), { under: 'r-rye-1', reactions: [{ emoji: '👍', count: 1, mine: false, people: ['Joris Dekker'] }] }),
  said('r-rum', 'stollen', 'marit', 1.6, p(`Four by now. But two others asked for more of it, ${IDRIS}. Perhaps just say on the label that there is rum in it?`), { quote: 'Less rum' }),
  said('r-stollen-1', 'stollen', 'femke', 1.1, p('1,200! Well done, all of you. The hospital was so happy last year.'), { reactions: [{ emoji: '🎉', count: 4, mine: true, people: ['Idris Haddad', 'Kofi Mensah', 'Marit Bakker', 'Sara Lind'] }] }),
  said('r-croissant', 'prices', 'joris', 4, p('€2.30 is more than the station asks. I would stop at €2.20.'), { quote: '€2.30' }),
  said('r-croissant-1', 'prices', 'marit', 3.5, p('The station does not use butter. But you see their faces, I do not. Femke?'), { under: 'r-croissant' }),
  said('r-result', 'plan-2027', 'marit', 6, p('With the shop closed for three weeks? I would say 3.'), { quote: '5%' }),
  said('r-first-1', 'first-week', 'sara', 26, p('This helped a lot. One thing: say that Wednesday starts at five, in the title. I came at eight.'), { reactions: [{ emoji: '😂', count: 3, mine: false, people: ['Marit Bakker', 'Kofi Mensah', 'Joris Dekker'] }] }),
  said('r-night-1', 'night', 'tomasz', 12, p('Deck 2 has to come on twenty minutes later than deck 1 for now. Can that go in the table?')),
];

export const EVENTS: readonly Event[] = [
  { id: 'e-1', at: daysAgo(0.4), by: 'kofi', page: 'stollen', kind: 'said', text: '' },
  { id: 'e-2', at: daysAgo(1.13), by: 'tomasz', page: 'oven-2', kind: 'changed', text: 'It tripped again' },
  { id: 'e-3', at: daysAgo(1.6), by: 'marit', page: 'stollen', kind: 'said', text: '' },
  { id: 'e-4', at: daysAgo(2.13), by: 'kofi', page: 'stollen', kind: 'changed', text: 'Batch 3 is baked' },
  { id: 'e-5', at: daysAgo(2.4), by: 'kofi', page: 'rye', kind: 'said', text: '' },
  { id: 'e-6', at: daysAgo(3.13), by: 'idris', page: 'rye', kind: 'changed', text: 'Soak longer, and what to do when it goes wrong' },
  { id: 'e-7', at: daysAgo(4), by: 'joris', page: 'prices', kind: 'said', text: '' },
  { id: 'e-8', at: daysAgo(4.13), by: 'idris', page: 'new-breads', kind: 'changed', text: '' },
  { id: 'e-9', at: daysAgo(5.13), by: 'marit', page: 'prices', kind: 'changed', text: 'After talking to Femke' },
  { id: 'e-10', at: daysAgo(6.13), by: 'priya', page: 'allergens', kind: 'checked', text: '' },
  { id: 'e-11', at: daysAgo(7.13), by: 'marit', page: 'zwolle', kind: 'changed', text: 'Three quotes for the building' },
  { id: 'e-12', at: daysAgo(8.13), by: 'femke', page: 'plan-2027', kind: 'changed', text: '' },
  { id: 'e-13', at: daysAgo(9), by: 'idris', page: 'new-breads', kind: 'made', text: '' },
  { id: 'e-14', at: daysAgo(9.13), by: 'tomasz', page: 'ovens', kind: 'changed', text: 'Dates of the next service' },
  { id: 'e-15', at: daysAgo(15.13), by: 'elin', page: 'outage', kind: 'changed', text: 'What we change' },
  { id: 'e-16', at: daysAgo(16), by: 'tomasz', page: 'oven-2', kind: 'made', text: '' },
];

const news = (id: string, to: string, days: number, icon: string, title: string, body: string, place: Notice['place'], read = false): Notice => ({ id, to, at: daysAgo(days), icon: `pi pi-${icon}`, title, body, place, read });
export const NOTICES: readonly Notice[] = [
  news('n-1', 'idris', 1.6, 'at', 'Marit named you', 'Four by now. But two others asked for more of it.', { route: 'page', page: 'stollen', remark: 'r-rum' }),
  news('n-2', 'idris', 2.4, 'comment', 'Kofi said something about your page', 'Four hours is not enough for the sunflower seeds.', { route: 'page', page: 'rye', remark: 'r-soak' }),
  news('n-3', 'idris', 12, 'clock', 'The night shift has to be checked', 'It counted until twelve days ago.', { route: 'page', page: 'night' }, true),
  news('n-4', 'femke', 3.5, 'at', 'Marit named you', 'The station does not use butter.', { route: 'page', page: 'prices', remark: 'r-croissant' }),
  news('n-5', 'femke', 6, 'comment', 'Marit said something about your page', 'With the shop closed for three weeks? I would say 3.', { route: 'page', page: 'plan-2027', remark: 'r-result' }),
  news('n-6', 'femke', 5, 'eye', 'Marit would like you to look at a page', 'Prices from January', { route: 'page', page: 'prices' }, true),
  news('n-7', 'sara', 2.1, 'thumbs-up', 'Kofi liked what you said', 'Nobody lost a tooth.', { route: 'page', page: 'rye', remark: 'r-soak' }),
  news('n-8', 'sara', 9, 'check-square', 'A task for you', 'Try the beer bread, in New breads for spring', { route: 'tasks' }),
];

/** Who follows which page: they hear when it changes. */
export const FOLLOWS: Readonly<Record<string, readonly string[]>> = { idris: ['rye', 'stollen', 'oven-2', 'prices', 'allergens'], femke: ['zwolle', 'prices', 'outage', 'stollen'], sara: ['new-breads', 'starter'] };
export const STARS: Readonly<Record<string, readonly string[]>> = { idris: ['night', 'rye', 'allergens'], femke: ['plan-2027', 'zwolle'], sara: ['first-week', 'croissants', 'starter'] };
export const OPENED: Readonly<Record<string, readonly string[]>> = { idris: ['stollen', 'rye', 'oven-2', 'prices', 'new-breads', 'starter'], femke: ['plan-2027', 'zwolle', 'prices', 'outage'], sara: ['starter', 'new-breads', 'croissants', 'first-week', 'shifts'] };

/** What people looked for in the last month, and how often. */
export const SEARCHES: readonly { readonly words: string; readonly times: number; readonly found: number; readonly days: number }[] = [
  { words: 'gluten free', times: 14, found: 0, days: 1 },
  { words: 'holiday pay', times: 9, found: 0, days: 3 },
  { words: 'croissant', times: 31, found: 6, days: 0 },
  { words: 'parking zwolle', times: 6, found: 0, days: 5 },
  { words: 'allergens', times: 44, found: 5, days: 0 },
  { words: 'wifi', times: 5, found: 0, days: 8 },
  { words: 'ill', times: 12, found: 4, days: 2 },
];
/** How often a page was read on each of the last thirty days; a few pages are read a lot, most now and then. */
export function readsOf(page: string): readonly number[] {
  const popular: Readonly<Record<string, number>> = { allergens: 26, night: 14, opening: 18, rye: 12, stollen: 21, croissants: 11, starter: 9, shifts: 8, ovens: 6, 'oven-2': 5, prices: 7, 'first-week': 4, 'bakery-home': 10, 'shops-home': 9, coffee: 0, cleaning: 2, easter: 0 };
  const usual = popular[page] ?? 3;
  let seed = [...page].reduce((all, letter) => (all * 31 + letter.charCodeAt(0)) % 9973, 7);
  return Array.from({ length: 30 }, (_, at) => {
    seed = (seed * 137 + 53) % 9973;
    const sunday = (at + 4) % 7 === 0;
    return Math.round(usual * (sunday ? 0.3 : 0.6 + (seed / 9973) * 0.8) * (page === 'stollen' ? 0.4 + at / 25 : 1));
  });
}
