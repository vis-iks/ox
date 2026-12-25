import type { Label, Notice, Person, Sprint, Status } from './model';
import { dayFromNow } from './words';

export const hoursAgo = (hours: number): string => new Date(Date.now() - hours * 3_600_000).toISOString();

export const PEOPLE: readonly Person[] = [
  { id: 'robin', name: 'Robin de Vries', role: 'Plans the work' },
  { id: 'ada', name: 'Ada Vermeer', role: 'Design' },
  { id: 'bo', name: 'Bo Janssen', role: 'Payments' },
  { id: 'mei', name: 'Mei Tanaka', role: 'The app' },
  { id: 'noor', name: 'Noor Haddad', role: 'Timetables' },
  { id: 'iris', name: 'Iris Lindqvist-van Amerongen', role: 'Tests and access' },
];

export const STATUSES: readonly Status[] = [
  { id: 'todo', name: 'To do', group: 'open', limit: null },
  { id: 'doing', name: 'In progress', group: 'busy', limit: 4 },
  { id: 'review', name: 'In review', group: 'busy', limit: 3 },
  { id: 'done', name: 'Done', group: 'done', limit: null },
];

/** What a label or an epic can look like. */
export const COLORS = ['violet', 'sky', 'amber', 'emerald', 'pink', 'indigo', 'orange', 'teal', 'red', 'slate'].map((name) => ({ color: `var(--p-${name}-500)`, value: `var(--p-${name}-500)`, label: name[0].toUpperCase() + name.slice(1) }));
const label = (id: string, name: string, color: string): Label => ({ id, label: name, color: `var(--p-${color}-500)` });
export const LABELS: readonly Label[] = [
  label('design', 'Design', 'violet'),
  label('access', 'Accessibility', 'indigo'),
  label('payments', 'Payments', 'emerald'),
  label('offline', 'Offline', 'amber'),
  label('speed', 'Speed', 'sky'),
  label('copy', 'Texts', 'pink'),
  label('android', 'Android', 'teal'),
];

/** Two weeks each. The fifth began eight days ago. */
export const SPRINTS: readonly Sprint[] = [
  { id: 's1', name: 'Sprint 1', goal: 'A timetable you can read', state: 'closed', from: dayFromNow(-64), to: dayFromNow(-51), planned: 21, finished: 14 },
  { id: 's2', name: 'Sprint 2', goal: 'Pick a crossing', state: 'closed', from: dayFromNow(-50), to: dayFromNow(-37), planned: 24, finished: 21 },
  { id: 's3', name: 'Sprint 3', goal: 'The first ticket', state: 'closed', from: dayFromNow(-36), to: dayFromNow(-23), planned: 26, finished: 19 },
  { id: 's4', name: 'Sprint 4', goal: 'Pay, and show the ticket on board', state: 'closed', from: dayFromNow(-22), to: dayFromNow(-9), planned: 27, finished: 24 },
  { id: 's5', name: 'Sprint 5', goal: 'Take your bike along, and know when the ferry is late', state: 'running', from: dayFromNow(-8), to: dayFromNow(5) },
  { id: 's6', name: 'Sprint 6', goal: 'Use the app without a connection', state: 'planned', from: dayFromNow(6), to: dayFromNow(19) },
];

const notice = (id: string, author: string, hours: number, icon: string, title: string, body: string, issue: string, read = false): Notice => ({ id, author, at: hoursAgo(hours), icon: `pi pi-${icon}`, title, body, issue, read });
export const NOTICES: readonly Notice[] = [
  notice('n1', 'mei', 2, 'at', 'Mei asks you something', 'Do we show a delay under three minutes?', 'FER-24'),
  notice('n2', 'bo', 5, 'flag', 'Bo cannot go on', 'Refund a ticket for a crossing that is cancelled', 'FER-31'),
  notice('n3', 'iris', 22, 'user', 'Iris gave you an issue', 'Say how many bikes still fit', 'FER-27'),
  notice('n4', 'ada', 49, 'comments', 'Ada answered', 'The new icons are in the file.', 'FER-26', true),
];
