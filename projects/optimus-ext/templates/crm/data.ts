import type { Notice, Seller, Stage, Template } from './model';
import { DAY } from './words';

export const hoursAgo = (hours: number): string => new Date(Date.now() - hours * 3_600_000).toISOString();
export const daysAgo = (days: number): string => new Date(Date.now() - days * DAY).toISOString();

export const TEAM: readonly Seller[] = [
  { id: 'robin', name: 'Robin de Vries', role: 'Sales', target: 20_000 },
  { id: 'ada', name: 'Ada Vermeer', role: 'Sales', target: 20_000 },
  { id: 'bo', name: 'Bo Janssen', role: 'Sales, abroad', target: 15_000 },
  { id: 'mei', name: 'Mei Tanaka', role: 'Existing customers', target: 10_000 },
];

export const STAGES: readonly Stage[] = [
  { id: 'new', name: 'New', chance: 10, days: 7 },
  { id: 'talk', name: 'First talk', chance: 25, days: 14 },
  { id: 'demo', name: 'Demo', chance: 45, days: 14 },
  { id: 'offer', name: 'Offer', chance: 70, days: 21 },
  { id: 'sign', name: 'Signing', chance: 90, days: 10 },
  { id: 'won', name: 'Won', chance: 100, days: null, end: 'won' },
  { id: 'lost', name: 'Lost', chance: 0, days: null, end: 'lost' },
];
export const REASONS: readonly string[] = ['Too expensive', 'Went to somebody else', 'No time for it now', 'Something is missing', 'Does not answer any more'];

const p = (...lines: readonly string[]): string => lines.map((line) => `<p>${line}</p>`).join('');
/** `{first name}`, `{company}` and `{me}` are filled in when you use one. */
export const TEMPLATES: readonly Template[] = [
  { id: 'hello', name: 'After the first talk', subject: 'Good to talk to you', html: p('Hi {first name},', 'Thank you for your time today. As promised, here is how other harbours plan their day with us.', 'Shall I show it to you with the timetable of {company}? Half an hour is enough.', 'Kind regards,<br>{me}') },
  { id: 'offer', name: 'With the offer', subject: 'Our offer for {company}', html: p('Hi {first name},', 'Here is the offer we talked about. The price holds until the end of next month.', 'Is anything not clear? Call me, that is often quicker.', 'Kind regards,<br>{me}') },
  { id: 'again', name: 'No answer yet', subject: 'Did you have time to look at it?', html: p('Hi {first name},', 'I have not heard from you since last week. Is there something you still want to know, or is this not the moment?', 'Kind regards,<br>{me}') },
];

export const NOTICES: readonly Notice[] = [
  { id: 'n1', icon: 'pi pi-envelope', title: 'Ingrid Dahl answered', body: 'We can sign this week', at: hoursAgo(1.5), read: false, record: 'deal/d1' },
  { id: 'n2', icon: 'pi pi-eye', title: 'Tomás Rey opened your offer', body: 'Our offer for Costa Verde Ferries', at: hoursAgo(5), read: false, record: 'deal/d3' },
  { id: 'n3', icon: 'pi pi-globe', title: 'Somebody asked for a demo on the website', body: 'Marit Huisman, Wadden Tours', at: hoursAgo(26), read: false, record: 'deal/d12' },
  { id: 'n4', icon: 'pi pi-user', title: 'Ada gave you a company', body: 'Port of Skagen', at: hoursAgo(75), read: true, record: 'company/c9' },
];
