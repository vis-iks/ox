/** Somebody who posts here. */
export interface Person {
  readonly name: string;
  readonly about: string;
  /** Karma from before the posts on this page. */
  readonly karma: number;
  /** Days ago. */
  readonly joined: number;
}

/** You. */
export const ME = 'sam';
export const PEOPLE: readonly Person[] = [
  { name: ME, about: 'Plants on the sill, bike in the hall.', karma: 3120, joined: 812 },
  { name: 'lena', about: 'Rides until it gets dark, then a bit further.', karma: 18_400, joined: 1630 },
  { name: 'tom', about: 'Asks where the path is.', karma: 940, joined: 320 },
  { name: 'ravi', about: 'Two bikes, one chain that works.', karma: 5210, joined: 1100 },
  { name: 'ines', about: 'Killed three ferns. The fourth lives.', karma: 1480, joined: 260 },
  { name: 'joost', about: 'Botanist by day, gardener by weekend.', karma: 42_800, joined: 2410 },
  { name: 'noor', about: 'Old maps and older ink.', karma: 9730, joined: 1420 },
  { name: 'mees', about: 'Draws maps for a living.', karma: 6600, joined: 980 },
  { name: 'ada', about: 'Telescope on the balcony, neighbours are used to it.', karma: 12_050, joined: 1890 },
  { name: 'kofi', about: 'Birds before breakfast.', karma: 7420, joined: 745 },
  { name: 'yuki', about: 'Letters, spacing, and strong opinions about both.', karma: 15_300, joined: 1310 },
  { name: 'freya', about: 'Night trains and slow mornings.', karma: 8800, joined: 1215 },
  { name: 'olu', about: 'Cooks for eight, washes up for none.', karma: 21_600, joined: 1720 },
  { name: 'pim_van_der_heijden_maas', about: 'Long name, short answers.', karma: 310, joined: 96 },
];
export const personOf = (name: string): Person => PEOPLE.find((own) => own.name === name) ?? { name, about: '', karma: 1, joined: 1 };

export interface Award {
  readonly id: string;
  readonly name: string;
  readonly icon: string;
  readonly color: string;
}
export const AWARDS: readonly Award[] = [
  { id: 'helpful', name: 'Helpful', icon: 'pi pi-check-circle', color: 'var(--p-green-500)' },
  { id: 'lovely', name: 'Lovely', icon: 'pi pi-heart-fill', color: 'var(--p-pink-500)' },
  { id: 'clever', name: 'Clever', icon: 'pi pi-bolt', color: 'var(--p-amber-500)' },
  { id: 'beautiful', name: 'Beautiful', icon: 'pi pi-star-fill', color: 'var(--p-violet-500)' },
  { id: 'masterpiece', name: 'Masterpiece', icon: 'pi pi-trophy', color: 'var(--p-sky-500)' },
];
