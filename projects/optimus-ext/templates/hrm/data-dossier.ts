import type { Aim, Allergy, Former, Growth, Look, Part, Person, Spot, Vehicle, Where } from './model';
import { dayFromNow, monthOf, today } from './words';

/** What is kept about each of the people beside their contract. All of it is made up: the streets, the numbers, the companies they worked for. */
const SKIN = ['#f6d7c3', '#eec1a0', '#d9a17a', '#b67b52', '#8d5a3b', '#6b4229'] as const;
const HAIR = { blond: '#d9b36c', red: '#b5583a', brown: '#6b4a34', dark: '#33261f', black: '#1c1a1e', grey: '#a7a9ae' } as const;
const face = (skin: number, hair: keyof typeof HAIR, cut: Look['cut'], top: string, more: Partial<Look> = {}): Look => ({ skin: SKIN[skin], hair: HAIR[hair], cut, top, ...more });

const back = (months: number): string => monthOf(today(), -months);
let jobs = 0;
/** A job before: from and to are months ago. */
const former = (company: string, role: string, city: string, spot: Spot, from: number, to: number, text = ''): Former => ({ id: `f${++jobs}`, company, role, city, spot, from: back(from), to: back(to), text });
const lease = (model: string, plate: string, company: string, begun: number, ends: number, km: number, most = 30_000, power = 'Electric'): Vehicle => ({ kind: 'lease', model, plate, power, company, from: dayFromNow(-begun), until: dayFromNow(ends), km, most });
const own = (model: string, plate: string, power: string, km = 0): Vehicle => ({ kind: 'own', model, plate, power, company: '', from: '', until: '', km, most: 0 });
const BIKE: Vehicle = { kind: 'bike', model: 'Bicycle', plate: '', power: '', company: '', from: '', until: '', km: 0, most: 0 };
const TRAIN: Vehicle = { kind: 'train', model: 'Travel card', plate: '', power: '', company: '', from: '', until: '', km: 0, most: 0 };
const allergy = (name: string, severe: boolean, text = ''): Allergy => ({ name, severe, text });
const growth = (next: string, when: Growth['when'], room: Growth['room'], text: string): Growth => ({ next, when, room, text });
let aims = 0;
/** What somebody wants, and the steps to it; a `+` in front means it is done. */
const aim = (text: string, days: number | null, steps: readonly string[] = []): readonly Aim[] => {
  const id = `w${++aims}`;
  const plain = (own: string) => ({ text: own.replace(/^\+/, ''), done: own.startsWith('+') });
  return [{ id, ...plain(text), due: days === null ? null : dayFromNow(days) }, ...steps.map((step) => ({ id: `w${++aims}`, ...plain(step), parentId: id }))];
};
/** Monday to Friday. */
const week = (...where: readonly (Where | null)[]): Person['where'] => Object.fromEntries(where.flatMap((own_, at) => (own_ ? [[at + 1, own_]] : [])));
const part = (team: string, share: number, as: string): Part => ({ team, share, as });
const [U, A, G, H, R] = ['utrecht', 'amersfoort', 'groningen', 'home', 'road'];

type Contact = Pick<Person, 'address' | 'spot' | 'privatePhone' | 'privateEmail' | 'bank' | 'emergency'>;
let numbers = 0;
const contact = (name: string, address: string, spot: Spot, emergency: string): Contact => {
  numbers += 1;
  const two = String(numbers).padStart(2, '0');
  return { address, spot, privatePhone: `+31 6 555 03${two}`, privateEmail: `${name}@mail.example`, bank: `NL00 TEST 0123 4567 ${two}`, emergency: `${emergency}, +31 6 555 04${two}` };
};

export const DOSSIERS: Readonly<Record<string, Partial<Person>>> = {
  mira: {
    ...contact('mira.jansen', 'Singel 210, Utrecht', [5.1262, 52.0967], 'Joost Jansen'), picture: face(0, 'grey', 'bob', '#334155', { glasses: true }), where: week(U, U, G, U, H), vehicle: lease('Polestar 2', 'XX-101-Z', 'Polder Lease', 500, 960, 24_800),
    before: [former('Windwerk', 'Project leader', 'Den Haag', [4.309, 52.074], 260, 145, 'Wind farms at sea, from the first drawing to the last bolt.')], skills: { Leading: 5, 'Customer contact': 5, Figures: 4, Planning: 4 }, groups: ['schools'], speaks: ['Dutch', 'English', 'German'],
    aims: aim('A second workshop, in the north', 300, ['+Find a town', 'Find a building']),
  },
  noor: {
    ...contact('noor.bakker', 'Griftkade 48, Utrecht', [5.1318, 52.0998], 'Sam Bakker'), picture: face(2, 'dark', 'long', '#0f766e'), where: week(U, U, H, U, G), vehicle: TRAIN, parts: [part('office', 90, 'People and office'), part('care', 10, 'Coach')], groups: ['council', 'aid'],
    allergies: [allergy('Kiwi', false, 'Itches, no more than that.')], shares: true, speaks: ['Dutch', 'English', 'French'],
    before: [former('Gemeente Middendorp', 'Adviser on people and work', 'Amersfoort', [5.391, 52.155], 128, 77, 'Contracts, sick leave and pay for four hundred people.'), former('Uitzendhuis Direct', 'Recruiter', 'Utrecht', [5.1099, 52.0885], 160, 128)],
    skills: { 'Labour law': 4, 'Talking with people': 5, Planning: 4, Writing: 4, Leading: 3, Figures: 2 }, growth: growth('Director', 'later', 2, 'Wants to know more about figures first.'),
    aims: [...aim('Learn to read a balance sheet', 70, ['+Find a course', 'Do the course', 'Go through ours with Finn']), ...aim('+Run ten kilometres without stopping', null)],
  },
  daan: {
    ...contact('daan.visser', 'Werfstraat 9, Maarssen', [5.0405, 52.1392], 'Els Visser'), picture: face(1, 'brown', 'short', '#1d4ed8', { beard: true }), where: week(U, A, R, A, U), vehicle: lease('Volkswagen ID. Buzz Cargo', 'XX-214-V', 'Volt Mobiel', 300, 1160, 31_900), parts: [part('install', 85, 'Lead'), part('design', 15, 'Checks what can be built')], groups: ['safety', 'aid', 'schools'],
    allergies: [allergy('Wasps', true, 'Has an EpiPen in the van and in the desk. Use it, then call 112.')], shares: true,
    before: [former('Dakwerk Oost', 'Roofer, later foreman', 'Amersfoort', [5.404, 52.164], 220, 97, 'Flat roofs, tiles and zinc. Led six people in the last years.'), former('Bouw Midden', 'Carpenter', 'Nieuwegein', [5.0815, 52.0291], 262, 220)],
    skills: { Leading: 4, Planning: 3, 'Working safely': 5, 'Roof work': 5, Figures: 2, 'Electrical work': 3, 'Customer contact': 3 }, growth: growth('Director', 'later', 2, 'Could lead both workshops. Needs somebody who can run a roof without Daan.'),
    aims: [...aim('Leave the daily planning to Sanne', 40, ['+Write down how it goes', '+A week together', 'A month on their own']), ...aim('Plan a year ahead, with figures', 120)],
  },
  eva: { ...contact('eva.smit', 'Boslaan 31, Bilthoven', [5.2068, 52.1301], 'Mark Smit'), picture: face(0, 'red', 'bun', '#7c3aed'), where: week(U, H, U, U, H), vehicle: lease('Kia EV3', 'XX-318-R', 'Polder Lease', 120, 1340, 18_200, 20_000), before: [former('Netwerk Nederland', 'Grid engineer', 'Arnhem', [5.911, 51.985], 190, 91), former('Technische school', 'Teacher', 'Arnhem', [5.899, 51.98], 215, 190)], skills: { 'Electrical design': 5, Leading: 4, 'Reading plans': 5, Figures: 4 }, groups: ['schools'], growth: growth('Director', 'year', 3, 'Runs the project for the schools as if it were a company of its own.') },
  tom: { ...contact('tom.brandt', 'Parklaan 5, Hilversum', [5.1783, 52.2231], 'Lies Brandt'), picture: face(1, 'blond', 'side', '#0369a1'), where: week(U, R, U, R, H), vehicle: lease('Tesla Model 3', 'XX-425-T', 'Volt Mobiel', 700, 390, 39_400, 35_000), before: [former('Keukenhuis', 'Shop manager', 'Hilversum', [5.171, 52.229], 140, 50)], skills: { Leading: 4, 'Customer contact': 5, Figures: 3, Writing: 3 }, growth: growth('Head of sales', 'now', 1, 'In the right place.') },
  iris: { ...contact('iris.claassen', 'Meerweg 12, Haren', [6.6103, 53.1722], 'Bas Claassen'), picture: face(1, 'dark', 'bob', '#be185d'), where: week(G, G, G, H, G), vehicle: BIKE, before: [former('Telecom Noord', 'Team lead, help desk', 'Groningen', [6.5511, 53.2201], 150, 55)], skills: { Leading: 4, 'Customer contact': 5, Writing: 4, Planning: 4 }, growth: growth('Head of customer care', 'now', 2, 'Could take on the whole office in Groningen.') },
  lena: {
    ...contact('lena.hoek', 'Molenweg 17, Zeist', [5.2331, 52.0903], 'Rob Hoek'), picture: face(0, 'blond', 'long', '#ea580c'), where: week(A, R, R, A, R), vehicle: lease('Renault Kangoo E-Tech', 'XX-530-L', 'Volt Mobiel', 410, 1050, 22_600, 25_000), parts: [part('install', 80, 'Installer'), part('care', 20, 'Helps customers from a distance')], groups: ['schools', 'party'], speaks: ['Dutch', 'English', 'Spanish'],
    allergies: [allergy('Peanuts', true, 'Also traces of it. The EpiPen is in the left pocket of the work jacket.'), allergy('Penicillin', false, 'Tell a doctor.')], shares: true,
    before: [former('Klimhal de Wand', 'Climbing teacher', 'Utrecht', [5.0987, 52.0742], 74, 41, 'Taught children and companies, and checked all the ropes.'), former('Boomverzorging Groen', 'Tree surgeon', 'Zeist', [5.2402, 52.0791], 99, 74, 'High up with a saw, in every season.')],
    skills: { 'Roof work': 4, 'Working safely': 5, 'Electrical work': 2, 'Customer contact': 4, Leading: 2, 'Reading plans': 2 }, growth: growth('First installer', 'year', 3, 'Others already look to Lena on the roof. Next: lead a few, and get the electrical papers.'),
    aims: [...aim('Lead my own team on a roof', 150, ['+Go along with Daan for a week', 'Lead five roofs with somebody there', 'Lead one on my own']), ...aim('Get the electrical papers', 95, ['+Sign up', 'Finish the course', 'Do the exam']), ...aim('Speak in front of a school class', 45), ...aim('+Get the certificate for working at height', null)],
  },
  yusuf: {
    ...contact('yusuf.demir', 'Laan 80, Utrecht', [5.0801, 52.0909], 'Elif Demir'), picture: face(2, 'black', 'short', '#15803d', { beard: true }), where: week(A, R, R, R, A), vehicle: lease('Renault Kangoo E-Tech', 'XX-612-K', 'Volt Mobiel', 1010, 85, 27_900, 25_000), speaks: ['Dutch', 'Turkish', 'English'], groups: ['safety'],
    before: [former('Garage de Brug', 'Mechanic', 'Utrecht', [5.0892, 52.0833], 118, 62)], skills: { 'Roof work': 5, 'Working safely': 4, 'Electrical work': 3, 'Customer contact': 2, Leading: 3 }, growth: growth('First installer', 'now', 2, 'Good with new people. Talking with customers is the last step.'),
    aims: [...aim('Lead the talk with a customer myself', 60, ['Go along with Bram twice']), ...aim('+Show an apprentice around', null)],
  },
  pavel: { ...contact('pavel.novak', 'Dorpsstraat 66, Houten', [5.1688, 52.0304], 'Jana Novak'), picture: face(0, 'grey', 'bald', '#475569', { beard: true, glasses: true }), where: week(A, R, A, R, R), vehicle: own('Škoda Octavia', 'XX-701-P', 'Petrol', 9400), speaks: ['Czech', 'English', 'Dutch'], before: [former('Elektro Brno', 'Electrician', 'Brno', [16.6079, 49.1952], 320, 120, 'Factories, hospitals and one theatre.'), former('Stroom en Zo', 'Electrician', 'Utrecht', [5.1181, 52.0712], 120, 26)], skills: { 'Electrical work': 5, 'Reading plans': 4, 'Working safely': 4, 'Roof work': 3, Leading: 2 }, growth: growth('Master electrician', 'year', 2, 'Knows the most of all. Has to want to lead.'), aims: aim('Renew the safety certificate', 14, ['+Find a date', 'Do the exam']) },
  sanne: { ...contact('sanne.vos', 'Eikenlaan 4, De Bilt', [5.1801, 52.1102], 'Kees Vos'), picture: face(1, 'brown', 'bun', '#0891b2', { glasses: true }), where: week(U, A, null, U, H), vehicle: BIKE, groups: ['party'], allergies: [allergy('Gluten', false, 'Bread and pasta without it, please.')], shares: true, before: [former('Snel Vervoer', 'Planner', 'Nieuwegein', [5.0931, 52.0333], 96, 45, 'Forty vans a day.')], skills: { Planning: 5, 'Customer contact': 4, Figures: 3, 'Roof work': 1, Leading: 3 }, growth: growth('Head of installation', 'later', 2, 'Takes over the daily planning from Daan.'), aims: aim('Run the planning without Daan', 40, ['+Learn it', 'A month on my own']) },
  koen: { ...contact('koen.peters', 'Beukenweg 22, Amersfoort', [5.3801, 52.1489], 'Anja Peters'), picture: face(0, 'red', 'short', '#b45309'), where: week(A, R, R, R, R), vehicle: own('Volkswagen Polo', 'XX-808-N', 'Petrol', 7200), before: [former('Zon op Dak', 'Work placement', 'Zwolle', [6.0932, 52.5121], 18, 12)], skills: { 'Roof work': 3, 'Working safely': 3, 'Electrical work': 2, 'Customer contact': 3 }, growth: growth('Installer', 'now', 2, 'Learns quickly.') },
  ruben: { ...contact('ruben.dewit', 'Schoolstraat 3, Nieuwegein', [5.0833, 52.0341], 'Marja de Wit'), picture: face(0, 'brown', 'side', '#4d7c0f'), where: week(A, A, R, R, null), vehicle: TRAIN, before: [], skills: { 'Roof work': 1, 'Working safely': 2, 'Electrical work': 1 }, growth: growth('Installer', 'later', 3, 'First finish school.'), aims: aim('Finish school', 340, ['+Pass the first exam']) },
  fatima: { ...contact('fatima.elamrani', 'Rietveld 40, Woerden', [4.8842, 52.0861], 'Omar El Amrani'), picture: face(2, 'black', 'scarf', '#0d9488'), where: week(A, R, R, A, R), vehicle: lease('Peugeot e-Partner', 'XX-915-F', 'Volt Mobiel', 330, 1130, 19_800, 25_000), speaks: ['Dutch', 'Arabic', 'French'], groups: ['aid'], before: [former('Stroom en Zo', 'Electrician', 'Utrecht', [5.1181, 52.0712], 61, 14), former('Bouw Midden', 'Apprentice', 'Nieuwegein', [5.0815, 52.0291], 90, 61)], skills: { 'Electrical work': 5, 'Reading plans': 4, 'Working safely': 4, 'Roof work': 3, Leading: 3 }, growth: growth('Master electrician', 'now', 3, 'Ready for it. Ask before somebody else does.') },
  jonas: { ...contact('jonas.weber', 'Kerkweg 8, Arnhem', [5.9022, 51.9871], 'Greta Weber'), picture: face(0, 'blond', 'short', '#4338ca', { glasses: true }), where: week(H, H, U, H, H), vehicle: TRAIN, speaks: ['German', 'English', 'Dutch'], before: [former('Lichtblick Bau', 'Engineer', 'Berlin', [13.4132, 52.5219], 110, 38)], skills: { 'Electrical design': 4, 'Reading plans': 4, Figures: 4, Writing: 3 }, growth: growth('Lead engineer', 'later', 2, '') },
  amara: { ...contact('amara.okafor', 'Vaartzicht 77, Utrecht', [5.1174, 52.0777], 'Chidi Okafor'), picture: face(5, 'black', 'curls', '#c026d3'), where: week(U, U, H, U, H), vehicle: BIKE, groups: ['council', 'schools'], before: [former('Ingenieurs aan Zee', 'Engineer', 'Rotterdam', [4.4811, 51.9202], 72, 25), former('Technische Hogeschool', 'Research', 'Eindhoven', [5.4871, 51.4481], 88, 72)], skills: { 'Electrical design': 5, 'Reading plans': 4, Figures: 5, Writing: 4, Leading: 2 }, growth: growth('Lead engineer', 'now', 3, 'Does half of the work of it already.'), aims: aim('Give a talk at a conference', 100, ['+Find a subject', 'Send it in']) },
  luca: { ...contact('luca.ricci', 'Plein 19, Utrecht', [5.1225, 52.0881], 'Paola Ricci'), picture: face(1, 'grey', 'side', '#78716c', { glasses: true }), where: week(null, U, U, H, null), vehicle: BIKE, speaks: ['Italian', 'Dutch', 'English'], before: [former('Studio Milano', 'Draughtsperson', 'Milan', [9.1874, 45.4658], 330, 160)], skills: { 'Reading plans': 5, 'Electrical design': 2, Writing: 3 }, growth: growth('Draughtsperson', 'now', 1, 'Happy with the work as it is.') },
  nina: { ...contact('nina.kowalski', 'Havenstraat 51, Amersfoort', [5.3937, 52.1587], 'Piotr Kowalski'), picture: face(0, 'blond', 'bob', '#e11d48'), where: week(U, R, U, R, H), vehicle: own('Fiat 500e', 'XX-133-B', 'Electric', 6100), speaks: ['Polish', 'Dutch', 'English'], before: [former('Hotel de Brug', 'Front desk', 'Amersfoort', [5.3869, 52.1521], 40, 2)], skills: { 'Customer contact': 4, Figures: 2, Writing: 3, 'Roof work': 0 } },
  bram: { ...contact('bram.mulder', 'Veenweg 9, Leek', [6.3772, 53.1621], 'Tineke Mulder'), picture: face(1, 'brown', 'bald', '#0e7490'), where: week(G, R, R, G, H), vehicle: lease('Kia Niro EV', 'XX-244-G', 'Noord Autolease', 800, 290, 28_700), before: [former('Boerenbond', 'Adviser for farmers', 'Assen', [6.5613, 52.9958], 190, 54, 'Knows every barn between Assen and the sea.')], skills: { 'Customer contact': 5, Figures: 3, Writing: 3, 'Roof work': 2 }, growth: growth('Head of sales', 'year', 2, 'For the north.') },
  sofia: { ...contact('sofia.lindgren', 'Kastanjelaan 2, Utrecht', [5.1402, 52.0852], 'Erik Lindgren'), picture: face(0, 'blond', 'bun', '#0284c7'), where: week(U, R, U, U, H), vehicle: null, speaks: ['Swedish', 'English', 'Dutch'], before: [former('Nordljus', 'Sales', 'Gothenburg', [11.9668, 57.7072], 50, 3)], skills: { 'Customer contact': 4, Figures: 4, Writing: 4 } },
  hugo: { ...contact('hugo.martin', 'Brugstraat 28, Groningen', [6.5601, 53.2188], 'Claire Martin'), picture: face(1, 'dark', 'curls', '#65a30d'), where: week(G, G, H, G, G), vehicle: BIKE, speaks: ['French', 'Dutch', 'English'], before: [former('Radio du Port', 'Editor', 'Marseille', [5.3701, 43.2961], 55, 20)], skills: { 'Customer contact': 4, Writing: 5, 'Electrical work': 1 }, growth: growth('Adviser', 'year', 2, 'Would do well in sales.') },
  zara: { ...contact('zara.khan', 'Zuiderpark 6, Groningen', [6.5732, 53.2081], 'Imran Khan'), picture: face(3, 'black', 'long', '#9333ea'), where: week(G, H, G, null, G), vehicle: BIKE, speaks: ['Dutch', 'Urdu', 'English'], allergies: [allergy('Lactose', false, 'Oat milk is fine.')], shares: false, before: [former('Webwinkel Noord', 'Support', 'Groningen', [6.5795, 53.2264], 60, 24)], skills: { 'Customer contact': 5, Writing: 4, 'Electrical work': 2, Planning: 3 }, growth: growth('Head of customer care', 'later', 3, 'Can replace Iris for a week already.') },
  finn: {
    ...contact('finn.deboer', 'Kromme Weg 14, Bunnik', [5.1967, 52.0658], 'Anne de Boer'), picture: face(0, 'red', 'side', '#1e40af', { beard: true }), where: week(U, H, U, U, U), vehicle: BIKE, parts: [part('office', 90, 'Finance'), part('sales', 10, 'Checks the offers')], groups: ['council'], before: [former('Accountants van Dam', 'Assistant accountant', 'Utrecht', [5.1121, 52.0925], 130, 37)], skills: { Figures: 5, 'Labour law': 3, Writing: 2, Planning: 3, Leading: 2 }, growth: growth('Controller', 'year', 2, 'If the company grows any further, we need one.'),
    aims: [...aim('Explain figures so that everybody gets them', 80, ['+One page a month', 'Show it at lunch']), ...aim('+Close the year in January', null)],
  },
  maja: { ...contact('maja.horvat', 'Tulpstraat 90, Utrecht', [5.1049, 52.1065], 'Ivan Horvat'), picture: face(1, 'dark', 'long', '#db2777'), where: week(U, U, U, U, null), vehicle: TRAIN, speaks: ['Croatian', 'Dutch', 'English'], groups: ['party', 'aid'], before: [former('Hotel Jadran', 'Reception', 'Zagreb', [15.9779, 45.8131], 120, 62)], skills: { Planning: 4, 'Talking with people': 5, Figures: 2, Writing: 3 }, growth: growth('People and office', 'later', 2, '') },
};
