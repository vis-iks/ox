import type { Job, LeaveKind, Site, Spot, Step, Team } from './model';
import { dayFromNow, weekday } from './words';

/** That many days from now, or the first Monday, Tuesday, Thursday or Friday after it that everybody works. */
export const workday = (days: number): number => ([1, 2, 4, 5].includes(weekday(dayFromNow(days))) && !/-(01-01|12-2[56])$/.test(dayFromNow(days)) ? days : workday(days + 1));

/** Who you can be in this example: what you see and may do is different for each. Your sign-in goes here. */
export const VIEWERS = [
  { id: 'noor', access: 'hr', short: 'The office' },
  { id: 'daan', access: 'lead', short: 'Leads a team' },
  { id: 'lena', access: 'member', short: 'In a team' },
] as const;

export const TEAMS: readonly Team[] = [
  { id: 'install', name: 'Installation', least: 4 },
  { id: 'design', name: 'Engineering', least: 2 },
  { id: 'sales', name: 'Sales', least: 1 },
  { id: 'care', name: 'Customer care', least: 2 },
  { id: 'office', name: 'Office', least: 1 },
];
export const SITES: readonly Site[] = [
  { id: 'utrecht', name: 'Utrecht', kind: 'Office', address: 'Kade 2, Utrecht', spot: [5.0905, 52.1008] },
  { id: 'amersfoort', name: 'Amersfoort', kind: 'Workshop', address: 'Loods 14, Amersfoort', spot: [5.3655, 52.1702] },
  { id: 'groningen', name: 'Groningen', kind: 'Office', address: 'Havenplein 6, Groningen', spot: [6.5668, 53.2114] },
];
/** Where else somebody can work. */
export const ELSEWHERE = [{ id: 'home', name: 'At home', icon: 'pi pi-home' }, { id: 'road', name: 'At customers', icon: 'pi pi-truck' }] as const;
export const GROUPS = [
  { id: 'aid', name: 'First aid', icon: 'pi pi-heart' },
  { id: 'safety', name: 'Safety', icon: 'pi pi-shield' },
  { id: 'schools', name: 'Solar on schools', icon: 'pi pi-sun' },
  { id: 'party', name: 'The party', icon: 'pi pi-gift' },
  { id: 'council', name: 'Works council', icon: 'pi pi-comments' },
] as const;
/** Who leases out the cars, and where they are looked after. */
export const LEASERS = [
  { name: 'Polder Lease', spot: [5.1105, 52.0601], city: 'Utrecht' },
  { name: 'Volt Mobiel', spot: [5.4102, 52.1766], city: 'Amersfoort' },
  { name: 'Noord Autolease', spot: [6.5911, 53.2003], city: 'Groningen' },
] as const;
/** What a job asks for, from 1 to 5. Jobs that nobody has yet are here as well: people can grow into them. */
export const PROFILES: Readonly<Record<string, Readonly<Record<string, number>>>> = {
  Director: { Leading: 5, 'Customer contact': 4, Figures: 4, Planning: 4 },
  'People and office': { 'Labour law': 4, 'Talking with people': 5, Planning: 3, Writing: 3 },
  'Head of installation': { Leading: 4, Planning: 4, 'Working safely': 5, 'Roof work': 4, Figures: 2 },
  'First installer': { 'Roof work': 5, Leading: 3, 'Working safely': 4, 'Electrical work': 3, 'Customer contact': 3 },
  Installer: { 'Roof work': 4, 'Working safely': 4, 'Electrical work': 2, 'Customer contact': 3 },
  Apprentice: { 'Roof work': 2, 'Working safely': 3, 'Electrical work': 1 },
  Electrician: { 'Electrical work': 4, 'Reading plans': 3, 'Working safely': 4, 'Roof work': 2 },
  'Master electrician': { 'Electrical work': 5, 'Reading plans': 4, 'Working safely': 5, Leading: 3 },
  Planner: { Planning: 4, 'Customer contact': 3, Figures: 3, 'Roof work': 1 },
  'Head of engineering': { 'Electrical design': 5, Leading: 4, 'Reading plans': 4, Figures: 4 },
  'Lead engineer': { 'Electrical design': 5, Leading: 3, 'Reading plans': 4, Figures: 4 },
  Engineer: { 'Electrical design': 4, 'Reading plans': 4, Figures: 3, Writing: 3 },
  Draughtsperson: { 'Reading plans': 5, 'Electrical design': 2, Writing: 2 },
  'Head of sales': { Leading: 4, 'Customer contact': 5, Figures: 4, Writing: 3 },
  Adviser: { 'Customer contact': 4, Figures: 3, Writing: 3, 'Roof work': 1 },
  'Head of customer care': { Leading: 4, 'Customer contact': 5, Writing: 4, Planning: 3 },
  'Customer care': { 'Customer contact': 4, Writing: 4, 'Electrical work': 1 },
  Finance: { Figures: 5, 'Labour law': 2, Writing: 3 },
  Controller: { Figures: 5, Leading: 3, Writing: 4, Planning: 4 },
  'Office manager': { Planning: 4, 'Talking with people': 4, Figures: 2 },
};

export const LEAVE_KINDS: readonly LeaveKind[] = [
  { id: 'holiday', name: 'Holiday', icon: 'pi pi-sun', hue: 'sky', days: 25, ask: true },
  { id: 'sick', name: 'Sick', icon: 'pi pi-heart', hue: 'orange', days: null, ask: false },
  { id: 'care', name: 'Care for somebody', icon: 'pi pi-users', hue: 'violet', days: 10, ask: true },
  { id: 'special', name: 'Wedding, funeral or moving', icon: 'pi pi-star', hue: 'teal', days: null, ask: true },
  { id: 'parental', name: 'Parental leave', icon: 'pi pi-gift', hue: 'indigo', days: 45, ask: true },
  { id: 'unpaid', name: 'Unpaid', icon: 'pi pi-calendar-minus', hue: 'slate', days: null, ask: true },
];

export const FIRST_STEPS: readonly Step[] = [
  { id: 's1', title: 'Send the contract', who: 'office', day: -21 },
  { id: 's2', title: 'Order a laptop and a phone', who: 'office', day: -14 },
  { id: 's3', title: 'Send your bank account and a copy of your passport', who: 'self', day: -7 },
  { id: 's4', title: 'Make a plan for the first week', who: 'lead', day: -5 },
  { id: 's5', title: 'Ask somebody to show them around', who: 'lead', day: -3 },
  { id: 's6', title: 'Read how we work safely', who: 'self', day: 1 },
  { id: 's7', title: 'Meet everybody at lunch', who: 'self', day: 2 },
  { id: 's8', title: 'Talk about the first weeks', who: 'lead', day: 30 },
];
export const LAST_STEPS: readonly Step[] = [
  { id: 'l1', title: 'Confirm the last day in a letter', who: 'office', day: -28 },
  { id: 'l2', title: 'Hand over the work', who: 'self', day: -5 },
  { id: 'l3', title: 'Talk about why they leave', who: 'office', day: -3 },
  { id: 'l4', title: 'Bring back the laptop, the phone and the keys', who: 'self', day: 0 },
  { id: 'l5', title: 'Pay out the days that are left', who: 'office', day: 14 },
];

export const JOBS: readonly Job[] = [
  { id: 'j1', title: 'Installer', team: 'install', place: 'amersfoort', hours: 40, lead: 'daan', open: true, made: dayFromNow(-41), marks: ['Craft', 'Works safely', 'Works with others', 'Good with customers'] },
  { id: 'j2', title: 'Customer care', team: 'care', place: 'groningen', hours: 32, lead: 'iris', open: true, made: dayFromNow(-19), marks: ['Listens', 'Writes well', 'Solves it', 'Works with others'] },
  { id: 'j3', title: 'Electrical engineer', team: 'design', place: 'utrecht', hours: 40, lead: 'eva', open: false, made: dayFromNow(-160), marks: ['Knowledge', 'Precise', 'Works with others'] },
];
/** Towns to choose from for a job before this one; a real app asks a geocoder. */
export const CITIES: readonly { readonly name: string; readonly spot: Spot }[] = [
  { name: 'Almere', spot: [5.2647, 52.3508] }, { name: 'Amersfoort', spot: [5.3878, 52.1561] }, { name: 'Amsterdam', spot: [4.9041, 52.3676] }, { name: 'Arnhem', spot: [5.8987, 51.9851] }, { name: 'Assen', spot: [6.5625, 52.9928] },
  { name: 'Den Haag', spot: [4.3007, 52.0705] }, { name: 'Eindhoven', spot: [5.4697, 51.4416] }, { name: 'Enschede', spot: [6.8937, 52.2215] }, { name: 'Groningen', spot: [6.5665, 53.2194] }, { name: 'Leeuwarden', spot: [5.7999, 53.2012] },
  { name: 'Maastricht', spot: [5.6910, 50.8514] }, { name: 'Rotterdam', spot: [4.4777, 51.9244] }, { name: 'Utrecht', spot: [5.1214, 52.0907] }, { name: 'Zwolle', spot: [6.0830, 52.5168] },
];
export const SOURCES = ['Our website', 'Job board', 'A colleague', 'School', 'Wrote to us'] as const;
