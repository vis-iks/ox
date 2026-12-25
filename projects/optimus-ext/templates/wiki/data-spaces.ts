import type { Space } from './model';

export const SPACES: readonly Space[] = [
  { id: 'bakery', name: 'Bakery', icon: '🥖', text: 'Recipes, the night shift and the ovens', front: 'bakery-home', open: 'read', members: { idris: 'manage', kofi: 'write', tomasz: 'write', sara: 'read' } },
  { id: 'shops', name: 'Shops', icon: '🏪', text: 'Opening, closing, prices and customers', front: 'shops-home', open: 'read', members: { marit: 'manage', joris: 'write', idris: 'write' } },
  { id: 'safety', name: 'Food safety', icon: '🧼', text: 'Allergens, cleaning and what to write down', front: 'safety-home', open: 'read', members: { priya: 'manage', idris: 'write' } },
  { id: 'web', name: 'Website and app', icon: '💻', text: 'How ordering works, and how it stays up', front: 'web-home', open: 'write', members: { elin: 'manage' } },
  { id: 'people', name: 'Working here', icon: '👋', text: 'Your first week, shifts and being ill', front: 'people-home', open: 'read', members: { femke: 'manage', marit: 'write' } },
  { id: 'board', name: 'Direction', icon: '🧭', text: 'Plans and figures, for those who decide', front: 'board-home', open: null, members: { femke: 'manage', marit: 'read' } },
];
