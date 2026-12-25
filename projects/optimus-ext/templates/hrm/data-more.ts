import type { Course, Deal, PayStep, School, Sizes, Talk, Thanks, Thing } from './model';
import { workday } from './data';
import { dayFromNow, today } from './words';

const year = Number(today().slice(0, 4));
const school = (name: string, what: string, ago: number): School => ({ name, what, year: year - ago });
export const SCHOOLS: Readonly<Record<string, readonly School[]>> = {
  mira: [school('Technische Hogeschool', 'Civil engineering', 26)],
  noor: [school('Hogeschool Midden', 'People and organisation', 16), school('Open University', 'Labour law', 5)],
  daan: [school('Vakschool Bouw', 'Carpentry', 25), school('Vakschool Bouw', 'Foreman', 14)],
  eva: [school('Technische Hogeschool', 'Electrical engineering', 18)],
  tom: [school('Hogeschool Midden', 'Commerce', 14)],
  iris: [school('Hogeschool Noord', 'Communication', 17)],
  lena: [school('Groene School', 'Tree care', 9), school('Vakschool Bouw', 'Solar panels, evening classes', 3)],
  yusuf: [school('Vakschool Techniek', 'Car mechanic', 14)],
  pavel: [school('Technical school Brno', 'Electrician', 27)],
  sanne: [school('Hogeschool Midden', 'Logistics', 11)],
  koen: [school('Vakschool Techniek', 'Installation', 1)],
  fatima: [school('Vakschool Techniek', 'Electrician', 10)],
  jonas: [school('TH Berlin', 'Electrical engineering', 11)],
  amara: [school('Technische Hogeschool', 'Sustainable energy', 7)],
  luca: [school('Istituto Tecnico', 'Technical drawing', 32)],
  nina: [school('Hotelschool', 'Hospitality', 5)],
  bram: [school('Agrarisch College', 'Farm management', 20)],
  sofia: [school('Göteborgs Handelsskola', 'Commerce', 7)],
  hugo: [school('École de Marseille', 'Journalism', 5)],
  zara: [school('Hogeschool Noord', 'Business and languages', 6)],
  finn: [school('Hogeschool Midden', 'Accountancy', 15)],
  maja: [school('Tourism school Zagreb', 'Hotel management', 12)],
};

const size = (shirt: string, trousers: string, shoes: string, gloves: string): Sizes => ({ shirt, trousers, shoes, gloves });
export const SIZES: Readonly<Record<string, Sizes>> = {
  daan: size('XL', '54', '45', '10'), lena: size('M', '40', '40', '8'), yusuf: size('L', '50', '43', '9'), pavel: size('XL', '56', '44', '10'), koen: size('M', '48', '42', '9'), ruben: size('S', '46', '41', '8'), fatima: size('S', '38', '38', '7'),
};

/** Who works on a roof has more of the company than who works at a desk. */
const thing = (person: string, name: string, kind: Thing['kind'], number: string, days: number, back: string | null = null): Thing => ({ id: `${person}-${number}`, person, name, kind, number, given: dayFromNow(-days), back });
const CREW = ['daan', 'lena', 'yusuf', 'pavel', 'koen', 'ruben', 'fatima'];
const DESK = ['mira', 'noor', 'daan', 'eva', 'tom', 'iris', 'sanne', 'jonas', 'amara', 'luca', 'nina', 'bram', 'hugo', 'zara', 'finn', 'maja'];
export const THINGS: readonly Thing[] = [
  ...DESK.map((own, at) => thing(own, at % 3 ? 'Laptop 14"' : 'Laptop 16"', 'laptop', `LT-${String(204 + at * 3).padStart(4, '0')}`, 200 + at * 37)),
  ...[...CREW, 'tom', 'bram', 'noor', 'mira'].map((own, at) => thing(own, 'Phone', 'phone', `PH-${String(118 + at * 2).padStart(4, '0')}`, own === 'ruben' ? 20 : 90 + at * 44)),
  ...CREW.map((own, at) => thing(own, 'Safety harness', 'safety', `HA-${String(31 + at).padStart(4, '0')}`, own === 'ruben' ? 21 : 60 + at * 51)),
  ...['daan', 'lena', 'yusuf', 'pavel', 'fatima'].map((own, at) => thing(own, 'Tool case', 'tool', `TC-${String(12 + at).padStart(4, '0')}`, 260 + at * 80)),
  ...['mira', 'noor', 'daan', 'sanne', 'iris'].map((own, at) => thing(own, 'Key of the front door', 'key', `K-${7 + at}`, 700 + at * 60)),
  thing('gijs', 'Laptop 14"', 'laptop', 'LT-0171', 900, dayFromNow(-62)),
];

const course = (id: string, person: string, name: string, by: string, days: number, euros: number, state: Course['state']): Course => ({ id, person, name, by, day: dayFromNow(days), euros, state });
export const COURSES: readonly Course[] = [
  course('q1', 'lena', 'Working on low voltage', 'Vakschool Techniek', 34, 780, 'yes'),
  course('q2', 'lena', 'Leading a small crew', 'Bouwacademie', 88, 490, 'asked'),
  course('q3', 'lena', 'Working at height', 'Veilig Hoog', -690, 260, 'done'),
  course('q4', 'daan', 'Planning with figures', 'Bouwacademie', 52, 640, 'yes'),
  course('q5', 'daan', 'First aid, again', 'Rode Post', -80, 145, 'done'),
  course('q6', 'noor', 'Reading a balance sheet', 'Hogeschool Midden', 41, 350, 'yes'),
  course('q7', 'pavel', 'Safety certificate, again', 'Veilig Hoog', 14, 190, 'yes'),
  course('q8', 'yusuf', 'Working at height, again', 'Veilig Hoog', 19, 260, 'yes'),
  course('q9', 'amara', 'Speaking in public', 'Podium', -40, 420, 'done'),
  course('q10', 'finn', 'Clear tables and charts', 'Open University', 60, 300, 'asked'),
  course('q11', 'zara', 'Leading for the first time', 'Hogeschool Noord', 25, 690, 'yes'),
];
/** Euros a year for courses, for each person. */
export const LEARNING = 1500;

const thanks = (id: string, person: string, from: string, days: number, text: string): Thanks => ({ id, person, from, at: `${dayFromNow(-days)}T14:10:00.000Z`, text });
export const THANKS: readonly Thanks[] = [
  thanks('k1', 'lena', 'sanne', 2, 'For driving to Amersfoort on a Saturday to put the tarpaulin back.'),
  thanks('k2', 'lena', 'ruben', 9, 'You explained it three times and stayed friendly.'),
  thanks('k3', 'lena', 'bram', 40, 'The customer in Leek still talks about you.'),
  thanks('k4', 'daan', 'mira', 12, 'Fourteen roofs this month, and everybody home safe.'),
  thanks('k5', 'yusuf', 'ruben', 5, 'For the lift, every morning.'),
  thanks('k6', 'noor', 'nina', 20, 'My first day was the best first day I ever had.'),
  thanks('k7', 'finn', 'noor', 33, 'For finding the missing invoice in ten minutes.'),
  thanks('k8', 'fatima', 'pavel', 6, 'You saw the fault that I did not see.'),
  thanks('k9', 'amara', 'daan', 16, 'The drawings for the school were right the first time.'),
  thanks('k10', 'sanne', 'daan', 27, 'A planning that survived a week of rain.'),
];

/** What everybody earned before, as far back as the example goes. */
export const PAY_STEPS: readonly PayStep[] = [['lena', 3450, 3280, 3050], ['daan', 5600, 5350, 4900], ['noor', 5100, 4900, 4650], ['yusuf', 3700, 3500, 3100], ['pavel', 4050, 3900], ['finn', 4300, 4150, 3950], ['amara', 4550, 4300], ['eva', 6100, 5850, 5500], ['sanne', 3600, 3450, 3200]].flatMap(([person, ...steps]) => (steps as number[]).map((euros, at) => ({ person: person as string, euros, from: `${year - at}-01-01` })));
/** What a job pays, from and to, for who works full time. */
export const BANDS: Readonly<Record<string, readonly [number, number]>> = {
  Director: [7500, 9500], 'People and office': [4400, 5600], 'Head of installation': [5000, 6200], 'Head of engineering': [5500, 6900], 'Head of sales': [5000, 6400], 'Head of customer care': [4400, 5500], Installer: [2900, 3800], 'First installer': [3500, 4300], Apprentice: [1800, 2300], Electrician: [3500, 4500], 'Master electrician': [4300, 5300], Planner: [3200, 4300], Engineer: [4000, 5200], 'Lead engineer': [5000, 6000], Draughtsperson: [3300, 4300], Adviser: [3200, 4300], 'Customer care': [2700, 3500], Finance: [3800, 4900], Controller: [4700, 5900], 'Office manager': [3000, 3900],
};

const point = (id: string, by: string, text: string, done = false) => ({ id, by, text, done });
const talk = (id: string, person: string, lead: string, days: number, time: string, rest: Partial<Talk> = {}): Talk => ({ id, person, lead, at: `${dayFromNow(workday(days))}T${time}`, held: days < 0, mood: null, points: [], notes: '', secret: {}, ...rest });
/** The journal of somebody and their lead. Only those two can read it. */
export const TALKS: readonly Talk[] = [
  talk('w1', 'lena', 'daan', 5, '15:30', { points: [point('o1', 'lena', 'Can I lead the roof in Zeist?'), point('o2', 'daan', 'How is Ruben doing with you?'), point('o3', 'lena', 'The holiday in January')] }),
  talk('w2', 'lena', 'daan', -23, '15:30', { mood: 4, points: [point('o4', 'lena', 'The course for low voltage', true), point('o5', 'daan', 'The van', true)], notes: '<p>Lena wants to get the electrical papers, and does the course in the evening. We pay for it, and two afternoons are working time.</p><p>The van is fine. The heating is not: <strong>Volt Mobiel looks at it</strong> next week.</p>', secret: { daan: '<p>Ready for more. Do not wait with this until the review.</p>' } }),
  talk('w3', 'lena', 'daan', -51, '16:00', { mood: 3, points: [point('o6', 'lena', 'Too many days on the road', true)], notes: '<p>Four days at customers is a lot when they are all in the north. From now on no more than one day a week above Zwolle.</p>' }),
  talk('w4', 'lena', 'daan', -86, '15:30', { mood: 2, points: [point('o7', 'lena', 'Tired', true)], notes: '<p>A heavy summer. We take Lena off the Saturday list until October.</p>' }),
  talk('w5', 'lena', 'daan', -121, '15:30', { mood: 4, notes: '<p>All well. Would like to go along to a school.</p>' }),
  talk('w6', 'yusuf', 'daan', 8, '14:00', { points: [point('o8', 'daan', 'A new van: which one?')] }),
  talk('w7', 'yusuf', 'daan', -20, '14:00', { mood: 5, notes: '<p>Ruben learns a lot from Yusuf, and it goes both ways.</p>' }),
  talk('w8', 'pavel', 'daan', 3, '08:00', { points: [point('o9', 'daan', 'The safety certificate has run out')] }),
  talk('w9', 'pavel', 'daan', -34, '08:00', { mood: 3, notes: '<p>Would rather do technical work than lead people. That is fine, we look for a way.</p>' }),
  talk('v1', 'daan', 'mira', 6, '09:00', { points: [point('o10', 'daan', 'Two installers, or three?'), point('o11', 'mira', 'Who does it when you ski?')] }),
  talk('v2', 'daan', 'mira', -22, '09:00', { mood: 4, points: [point('o12', 'mira', 'The daily planning', true)], notes: '<p>Daan leaves the planning of each day to Sanne, step by step.</p>' }),
  talk('v3', 'daan', 'mira', -57, '09:00', { mood: 3, notes: '<p>Busy. The third crew cannot come soon enough.</p>' }),
  talk('v4', 'finn', 'noor', 4, '11:00', { points: [point('o13', 'finn', 'A colleague for the invoices?'), point('o14', 'noor', 'The course on charts')] }),
  talk('v5', 'finn', 'noor', -30, '11:00', { mood: 4, points: [point('o15', 'finn', 'Closing the year', true)], notes: '<p>The year can be closed in January if everybody hands in their receipts by the fifth.</p>', secret: { noor: '<p>Would be a good controller. Talk with Mira about it.</p>' } }),
  talk('v6', 'finn', 'noor', -65, '11:00', { mood: 3, notes: '<p>Working at home on Tuesdays goes well.</p>' }),
  talk('v7', 'noor', 'mira', 2, '10:30', { points: [point('o16', 'noor', 'The leave between Christmas and New Year')] }),
  talk('v8', 'noor', 'mira', -28, '10:30', { mood: 4, notes: '<p>Somebody else for customer care in the new year.</p>' }),
];
export const DEALS: readonly Deal[] = [
  { id: 'z1', talk: 'w2', person: 'lena', owner: 'daan', text: 'Ask Volt Mobiel about the heating', due: dayFromNow(-9), done: null },
  { id: 'z2', talk: 'w2', person: 'lena', owner: 'lena', text: 'Sign up for the course', due: dayFromNow(-14), done: `${dayFromNow(-16)}T10:00:00.000Z` },
  { id: 'z3', talk: 'w3', person: 'lena', owner: 'daan', text: 'One day a week in the north at most', due: dayFromNow(-40), done: `${dayFromNow(-41)}T10:00:00.000Z` },
  { id: 'z4', talk: 'v2', person: 'daan', owner: 'daan', text: 'Sanne plans a whole week', due: dayFromNow(9), done: null },
  { id: 'z5', talk: 'v5', person: 'finn', owner: 'noor', text: 'Mail everybody about the receipts', due: dayFromNow(7), done: null },
  { id: 'z6', talk: 'v5', person: 'finn', owner: 'finn', text: 'A list of who is always late', due: dayFromNow(2), done: null },
  { id: 'z7', talk: 'w9', person: 'pavel', owner: 'pavel', text: 'Find a date for the exam', due: dayFromNow(-10), done: `${dayFromNow(-12)}T10:00:00.000Z` },
];
