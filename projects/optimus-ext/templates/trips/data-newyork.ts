import type { Remark, Stop, Thing, Trip } from './model';
import { stopsOf, thingsOf } from './data-people';
import { NEWYORK_PLACES } from './places-newyork';

export const NEWYORK: Trip = {
  id: 'newyork', name: 'New York, some day', cities: ['newyork'], picture: ['skyline', 'dusk'], from: null, to: null, currency: 'USD', budget: 0, means: 'transit', open: false,
  members: [{ person: 'mila', right: 'owner' }, { person: 'yara', right: 'edit' }, { person: 'sem', right: 'edit' }],
  lists: [{ id: 'must', name: 'Must see' }, { id: 'food', name: 'Food' }, { id: 'maybe', name: 'Maybe' }],
  note: 'When Yara is forty, or before.', names: {}, begins: {},
};
const stays = Object.fromEntries(NEWYORK_PLACES.map(({ id, stay }) => [id, stay]));
export const NEWYORK_STOPS: readonly Stop[] = stopsOf('newyork', 'mila', {
  must: [['brooklynbridge', { votes: ['mila', 'yara', 'sem'], note: 'From Brooklyn, at the end of the day.' }], ['highline', { by: 'yara', votes: ['yara', 'mila'] }], ['met', { votes: ['yara'] }], ['centralpark', { by: 'sem', votes: ['sem', 'mila'] }], ['ferry', { by: 'sem', votes: ['sem', 'yara'] }]],
  food: [['slice', { by: 'sem', votes: ['sem', 'mila', 'yara'] }], ['bagels', { by: 'yara', votes: ['yara'] }], ['chelsea', {}], ['rooftop', { by: 'yara' }]],
  maybe: [['guggenheim', { by: 'yara' }], ['toprock', { by: 'sem', votes: ['sem'] }], ['coney', { by: 'mila', votes: ['mila'] }], ['tram', { by: 'sem' }], ['littleisland', { by: 'yara' }]],
}, stays);
const days = (many: number): string => new Date(Date.now() - many * 86_400_000).toISOString();
export const NEWYORK_REMARKS: readonly Omit<Remark, 'id'>[] = [
  { stop: 'newyork-coney', by: 'sem', at: days(12), text: 'In summer or not at all.' },
  { stop: 'newyork-ferry', by: 'yara', at: days(9), text: 'Free, and you see the statue. Then we do not need the other boat.' },
  { stop: 'newyork-toprock', by: 'mila', at: days(3), text: 'Forty dollars for a lift?' },
];
export const NEWYORK_THINGS: readonly Thing[] = thingsOf('newyork', 'do', [[null, 'Some day', 'Look what flights cost in spring', 'Ask how much leave everybody has']]);
