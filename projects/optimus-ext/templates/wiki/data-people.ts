import type { Person } from './model';

/** The example company: Morgenrood, a bakery in Deventer with three shops. Your people come from your sign-in. */
export const PEOPLE: readonly Person[] = [
  { id: 'idris', name: 'Idris Haddad', role: 'Head baker' },
  { id: 'femke', name: 'Femke de Wit', role: 'Runs the company', keeper: true },
  { id: 'priya', name: 'Priya Nair', role: 'Food safety' },
  { id: 'marit', name: 'Marit Bakker', role: 'Looks after the shops' },
  { id: 'kofi', name: 'Kofi Mensah', role: 'Night baker' },
  { id: 'elin', name: 'Elin Berg', role: 'Website and app' },
  { id: 'tomasz', name: 'Tomasz Nowak', role: 'Machines and buildings' },
  { id: 'joris', name: 'Joris Dekker', role: 'Shop in Zutphen' },
  { id: 'sara', name: 'Sara Lind', role: 'Learning to bake' },
];
/** You can look through the eyes of these: one writes, one manages everything, one reads. */
export const VIEWERS: readonly { readonly id: string; readonly short: string }[] = [
  { id: 'idris', short: 'Writes' },
  { id: 'femke', short: 'Manages' },
  { id: 'sara', short: 'Reads' },
];
