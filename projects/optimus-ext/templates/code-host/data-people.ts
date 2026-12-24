import type { Label, Milestone, Person } from './model';

export const PEOPLE: readonly Person[] = [
  { id: 'robin', name: 'Robin de Vries', role: 'Keeps the map running' },
  { id: 'ada', name: 'Ada Vermeer', role: 'Design and icons' },
  { id: 'bo', name: 'Bo Janssen', role: 'Tests and releases' },
  { id: 'mei', name: 'Mei Tanaka', role: 'Search and routing' },
  { id: 'noor', name: 'Noor Haddad', role: 'Tiles and speed' },
  { id: 'sam', name: 'Sam Okafor', role: 'Uses the map at the city museum' },
  { id: 'jules', name: 'Jules Laurent', role: 'Docs and translations' },
  { id: 'iris', name: 'Iris Lindqvist-van Amerongen', role: 'Accessibility' },
];

export const LABELS: readonly Label[] = [
  { id: 'bug', label: 'Bug', detail: 'Something does not work', color: 'var(--p-red-500)' },
  { id: 'feature', label: 'Feature', detail: 'Something new', color: 'var(--p-emerald-500)' },
  { id: 'design', label: 'Design', detail: 'How it looks and feels', color: 'var(--p-violet-500)' },
  { id: 'access', label: 'Accessibility', detail: 'For keyboard and screen reader', color: 'var(--p-indigo-500)' },
  { id: 'docs', label: 'Docs', detail: 'Texts and examples', color: 'var(--p-sky-500)' },
  { id: 'speed', label: 'Speed', detail: 'Faster or smaller', color: 'var(--p-amber-500)' },
  { id: 'start', label: 'Good first issue', detail: 'A nice one to begin with', color: 'var(--p-teal-500)' },
  { id: 'question', label: 'Question', detail: 'Someone needs an answer', color: 'var(--p-pink-500)' },
];
/** What a label can look like. */
export const LABEL_COLORS = ['red', 'orange', 'amber', 'emerald', 'teal', 'sky', 'indigo', 'violet', 'pink', 'slate'].map((name) => ({ value: `var(--p-${name}-500)`, color: `var(--p-${name}-500)`, label: name[0].toUpperCase() + name.slice(1) }));

const day = (days: number): string => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
export const MILESTONES: readonly Milestone[] = [
  { id: '1.5', title: '1.5', text: 'A panel that behaves on a phone, and markers that stay fast.', due: day(12), closed: false },
  { id: '2.0', title: '2.0', text: 'Your own tiles, and one way to describe a place everywhere.', due: day(75), closed: false },
  { id: 'someday', title: 'Someday', text: 'Good ideas without a date.', due: null, closed: false },
  { id: '1.4', title: '1.4', text: 'Routes with steps, and a panel you can fold.', due: day(-6), closed: true },
];
