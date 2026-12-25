import { DOSSIERS } from './data-dossier';
import { SCHOOLS, SIZES } from './data-more';
import type { Event, Person, Request } from './model';
import { addDays, dayFromNow, today } from './words';

const WEEK = [1, 2, 3, 4, 5];
const [year, month, date] = [Number(today().slice(0, 4)), today().slice(5, 7), today().slice(8, 10)];
/** A birthday or a first day, so many years ago and so many days from now, so there is always something coming up. */
const yearsAgo = (years: number, days = 0): string => addDays(`${year - years}-${month}-${date === '29' && month === '02' ? '28' : date}`, days);
const mail = (name: string): string => `${name.split(' ')[0].toLowerCase()}@zonnekade.example`;

type Rest = Partial<Person>;
const person = (id: string, name: string, role: string, team: string, lead: string | null, started: string, born: string, pay: number, rest: Rest = {}): Person => ({
  id, name, role, team, lead, started, born, pay,
  picture: null, parts: [{ team, share: 100, as: role }], groups: [], where: {}, privateEmail: '', privatePhone: '', spot: null, speaks: ['Dutch', 'English'], vehicle: null, allergies: [], shares: false, sizes: SIZES[id] ?? null, before: [], schools: SCHOOLS[id] ?? [], skills: {}, growth: null, aims: [],
  email: mail(name), phone: `+31 6 555 01${String(10 + (born.charCodeAt(9) * 7 + born.charCodeAt(6) * 3 + id.length) % 89)}`, left: null, contract: 'permanent', until: null, trial: null, hours: 40, days: WEEK,
  address: '', bank: '', emergency: '', about: '', ...DOSSIERS[id], ...rest,
});

/** Somebody made up a company that puts solar panels on roofs. Everybody in it is made up too. */
export const PEOPLE: readonly Person[] = [
  person('mira', 'Mira Jansen', 'Director', 'office', null, yearsAgo(11, 40), yearsAgo(49, 61), 8400, { about: 'Began the company with two ladders and a van.' }),
  person('noor', 'Noor Bakker', 'People and office', 'office', 'mira', yearsAgo(6, -90), yearsAgo(38, 12), 5100, { about: 'Ask me about contracts, leave and everything that does not fit in a form.' }),
  person('daan', 'Daan Visser', 'Head of installation', 'install', 'mira', yearsAgo(8, 3), yearsAgo(44, 130), 5600, { about: 'On a roof before eight, at a desk after three.' }),
  person('eva', 'Eva Smit', 'Head of engineering', 'design', 'mira', yearsAgo(7, 170), yearsAgo(41, -45), 6100),
  person('tom', 'Tom Brandt', 'Head of sales', 'sales', 'mira', yearsAgo(4, 25), yearsAgo(36, 2), 5700),
  person('iris', 'Iris Claassen', 'Head of customer care', 'care', 'mira', yearsAgo(5, -200), yearsAgo(39, 88), 4900),
  person('lena', 'Lena Hoek', 'Installer', 'install', 'daan', yearsAgo(3, -64), yearsAgo(29, 19), 3450, { about: 'Climbs for fun as well.' }),
  person('yusuf', 'Yusuf Demir', 'Installer', 'install', 'daan', yearsAgo(5, 9), yearsAgo(34, -30), 3700),
  person('pavel', 'Pavel Novak', 'Electrician', 'install', 'daan', yearsAgo(2, 77), yearsAgo(46, 45), 4050),
  person('sanne', 'Sanne Vos', 'Planner', 'install', 'daan', yearsAgo(4, -110), yearsAgo(33, 6), 3600, { hours: 32, days: [1, 2, 4, 5] }),
  person('koen', 'Koen Peters', 'Installer', 'install', 'daan', dayFromNow(-325), yearsAgo(26, 140), 3200, { contract: 'temporary', until: dayFromNow(40) }),
  person('ruben', 'Ruben de Wit', 'Apprentice', 'install', 'daan', dayFromNow(-22), yearsAgo(19, 33), 1950, { contract: 'learning', until: dayFromNow(343), trial: dayFromNow(8), hours: 32, days: [1, 2, 3, 4] }),
  person('fatima', 'Fatima El Amrani', 'Electrician', 'install', 'daan', yearsAgo(1, 48), yearsAgo(31, -12), 3950),
  person('jonas', 'Jonas Weber', 'Engineer', 'design', 'eva', yearsAgo(3, 5), yearsAgo(35, 70), 4600),
  person('amara', 'Amara Okafor', 'Engineer', 'design', 'eva', yearsAgo(2, -20), yearsAgo(32, 4), 4550),
  person('luca', 'Luca Ricci', 'Draughtsperson', 'design', 'eva', yearsAgo(6, 100), yearsAgo(52, -80), 3900, { hours: 24, days: [2, 3, 4] }),
  person('nina', 'Nina Kowalski', 'Adviser', 'sales', 'tom', dayFromNow(-48), yearsAgo(28, 55), 3500, { contract: 'temporary', until: dayFromNow(317), trial: dayFromNow(12) }),
  person('bram', 'Bram Mulder', 'Adviser', 'sales', 'tom', yearsAgo(4, 190), yearsAgo(42, -5), 3800),
  person('sofia', 'Sofia Lindgren', 'Adviser', 'sales', 'tom', dayFromNow(11), yearsAgo(30, 210), 3500, { contract: 'temporary', until: dayFromNow(376), trial: dayFromNow(71) }),
  person('hugo', 'Hugo Martin', 'Customer care', 'care', 'iris', yearsAgo(1, -150), yearsAgo(27, 15), 2950, { hours: 36 }),
  person('zara', 'Zara Khan', 'Customer care', 'care', 'iris', yearsAgo(2, 30), yearsAgo(30, 101), 3000, { hours: 32, days: [1, 2, 3, 5] }),
  person('finn', 'Finn de Boer', 'Finance', 'office', 'noor', yearsAgo(3, 60), yearsAgo(40, -60), 4300, { hours: 36 }),
  person('maja', 'Maja Horvat', 'Office manager', 'office', 'noor', yearsAgo(5, -15), yearsAgo(34, 25), 3400, { hours: 32, days: [1, 2, 3, 4] }),
  person('gijs', 'Gijs Kok', 'Customer care', 'care', 'iris', yearsAgo(3, -40), yearsAgo(37, 77), 2900, { left: dayFromNow(-62) }),
  person('olga', 'Olga Petrova', 'Engineer', 'design', 'eva', yearsAgo(5, -10), yearsAgo(45, -100), 4700, { left: dayFromNow(-205) }),
  person('ties', 'Ties Prins', 'Installer', 'install', 'daan', yearsAgo(2, -70), yearsAgo(24, 9), 3150, { left: dayFromNow(-290) }),
];

/** Asked by somebody about themselves, and waiting for the office. */
export const REQUESTS: readonly Request[] = [{ id: 'r1', person: 'yusuf', field: 'address', value: 'Rijnkade 121, Utrecht', made: new Date(Date.now() - 20 * 3_600_000).toISOString() }];

const event = (id: string, own: string, by: string, days: number, icon: string, text: string, secret?: boolean): Event => ({ id, person: own, by, at: `${dayFromNow(days)}T09:30:00.000Z`, icon: `pi pi-${icon}`, text, secret });
export const EVENTS: readonly Event[] = [
  event('e1', 'lena', 'noor', -358, 'euro', 'changed the pay from €3,280 to €3,450 a month', true),
  event('e2', 'lena', 'noor', -700, 'file-check', 'made the contract permanent'),
  event('e3', 'yusuf', 'noor', -120, 'briefcase', 'changed the job from Apprentice to Installer'),
  event('e4', 'koen', 'noor', -140, 'file-edit', 'made the contract half a year longer'),
  event('e5', 'daan', 'mira', -420, 'briefcase', 'changed the job from Planner to Head of installation'),
  event('e6', 'daan', 'noor', -358, 'euro', 'changed the pay from €5,350 to €5,600 a month', true),
  event('e7', 'zara', 'noor', -75, 'clock', 'changed the hours from 40 to 32 a week'),
  event('e8', 'gijs', 'noor', -90, 'sign-out', 'wrote down that they leave: found work closer to home'),
];
