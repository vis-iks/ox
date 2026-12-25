import { type Circle, type Invitation, ME, OWN, type Vault } from './model';
import { fromNow } from './words';

export const CIRCLES: readonly Circle[] = [
  {
    id: 'home', name: 'Verhoeven family', kind: 'family', groups: [],
    members: [
      { id: ME, name: 'Mila Verhoeven', email: 'mila.verhoeven@postduif.example', state: 'in', runs: true, groups: [], since: fromNow(-900), words: 'maple violin harbor candle' },
      { id: 'joris', name: 'Joris Verhoeven', email: 'joris@postduif.example', state: 'in', runs: true, groups: [], since: fromNow(-890), words: 'pebble tuba meadow lamp' },
      { id: 'fien', name: 'Fien Verhoeven', email: 'fien@schoolplein.example', state: 'in', runs: false, groups: [], since: fromNow(-410), words: 'waffle comet otter bridge' },
      { id: 'riet', name: 'Riet de Boer', email: 'riet.deboer@postduif.example', state: 'ready', runs: false, groups: [], since: fromNow(-0.2), words: 'orchid teapot gravel moon' },
    ],
  },
  {
    id: 'studio', name: 'Studio Lindhout', kind: 'company', groups: [{ id: 'design', name: 'Design' }, { id: 'office', name: 'Office' }, { id: 'freelance', name: 'Freelancers' }],
    members: [
      { id: 'sanne', name: 'Sanne Lindhout', email: 'sanne@studiolindhout.example', state: 'in', runs: true, groups: ['office'], since: fromNow(-1200), words: 'anchor velvet pigeon stove' },
      { id: ME, name: 'Mila Verhoeven', email: 'mila@studiolindhout.example', state: 'in', runs: true, groups: ['office'], since: fromNow(-700), words: 'maple violin harbor candle' },
      { id: 'bram', name: 'Bram Kuiper', email: 'bram@studiolindhout.example', state: 'in', runs: false, groups: ['design'], since: fromNow(-640), words: 'cactus ribbon whale desk' },
      { id: 'aisha', name: 'Aisha Benali', email: 'aisha@studiolindhout.example', state: 'in', runs: false, groups: ['design'], since: fromNow(-520), words: 'falcon mitten sugar gate' },
      { id: 'tobias', name: 'Tobias Meijer', email: 'tobias@studiolindhout.example', state: 'in', runs: false, groups: ['design', 'freelance'], since: fromNow(-95), words: 'pillow comet radish arch' },
      { id: 'yuna', name: 'Yuna Park', email: 'yuna@losseletters.example', state: 'in', runs: false, groups: ['freelance'], since: fromNow(-40), words: 'lantern goose puddle kite' },
      { id: 'pieter', name: 'Pieter van Loon', email: 'pieter@boekhoudhulp.example', state: 'invited', runs: false, groups: [], since: fromNow(-3), words: '' },
    ],
  },
];

export const VAULTS: readonly Vault[] = [
  { id: OWN, name: 'Only mine', icon: 'pi pi-lock', circle: null, people: { [ME]: 'manage' }, groups: {} },
  { id: 'family', name: 'Family', icon: 'pi pi-home', circle: 'home', people: { [ME]: 'manage', joris: 'manage', fien: 'see', riet: 'see' }, groups: {} },
  { id: 'watching', name: 'Films and games', icon: 'pi pi-video', circle: 'home', people: { [ME]: 'manage', joris: 'change', fien: 'fill' }, groups: {} },
  { id: 'office', name: 'Office', icon: 'pi pi-briefcase', circle: 'studio', people: { [ME]: 'manage', sanne: 'manage' }, groups: { office: 'change', design: 'see' } },
  { id: 'clients', name: 'Clients', icon: 'pi pi-users', circle: 'studio', people: { sanne: 'manage' }, groups: { office: 'change', design: 'change', freelance: 'fill' } },
  { id: 'money', name: 'Bank and tax', icon: 'pi pi-building-columns', circle: 'studio', people: { sanne: 'manage', [ME]: 'fill', pieter: 'see' }, groups: {} },
];

/** Somebody who wants to share something with you. */
export const INVITATIONS: readonly Invitation[] = [{ id: 'club', name: 'Football club De Meeuwen', from: 'Karim Haddad', text: 'For the canteen rota and the ticket system.' }];
