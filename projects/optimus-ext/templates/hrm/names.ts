import type { Contract, LeaveKind, OwnField, StepId, Verdict } from './model';

export type Severity = 'success' | 'info' | 'warn' | 'danger' | 'secondary';

export const CONTRACTS: Readonly<Record<Contract, string>> = { permanent: 'Permanent', temporary: 'Temporary', learning: 'Learning on the job' };
export const OWN_FIELDS: Readonly<Record<OwnField, { readonly name: string; readonly icon: string }>> = {
  privatePhone: { name: 'Private phone', icon: 'pi pi-phone' },
  privateEmail: { name: 'Private email', icon: 'pi pi-envelope' },
  address: { name: 'Address', icon: 'pi pi-home' },
  bank: { name: 'Bank account', icon: 'pi pi-credit-card' },
  emergency: { name: 'In an emergency', icon: 'pi pi-heart' },
};
export const VEHICLES = { lease: { name: 'Lease', icon: 'pi pi-car' }, own: { name: 'Their own', icon: 'pi pi-car' }, bike: { name: 'By bike', icon: 'pi pi-directions' }, train: { name: 'By train', icon: 'pi pi-ticket' } } as const;
export const GROWTH_WHEN = { now: 'Ready now', year: 'Within a year', later: 'Later' } as const;
export const GROWTH_ROOM = ['', 'Right where they are', 'One step more', 'Several steps more'] as const;
export const MOODS = ['', 'Bad', 'Not so good', 'All right', 'Good', 'Great'] as const;
export const LEVELS = ['Not yet', 'Knows of it', 'With help', 'On their own', 'Very good', 'Teaches others'] as const;
/** Shown for somebody's leave when you may not know what it is for. */
export const AWAY: LeaveKind = { id: 'holiday', name: 'Away', icon: 'pi pi-calendar-minus', hue: 'slate', days: null, ask: false };
export const LEAVE_STATES = { asked: { name: 'Not decided yet', severity: 'warn' }, yes: { name: 'Agreed', severity: 'success' }, no: { name: 'Refused', severity: 'danger' } } as const satisfies Readonly<Record<string, { readonly name: string; readonly severity: Severity }>>;
export const SHEET_STATES = {
  open: { name: 'Not sent yet', severity: 'secondary' },
  sent: { name: 'Sent', severity: 'info' },
  yes: { name: 'Agreed', severity: 'success' },
  back: { name: 'Sent back', severity: 'warn' },
} as const satisfies Readonly<Record<string, { readonly name: string; readonly severity: Severity }>>;

/** The steps for somebody who wants to work here. The last two end it. */
export const STEPS: readonly { readonly id: StepId; readonly name: string; readonly end?: true }[] = [
  { id: 'new', name: 'New' },
  { id: 'call', name: 'Phone call' },
  { id: 'talk', name: 'Interview' },
  { id: 'trial', name: 'A day along' },
  { id: 'offer', name: 'Offer' },
  { id: 'hired', name: 'Hired', end: true },
  { id: 'no', name: 'Not this time', end: true },
];
export const VERDICTS: Readonly<Record<Verdict, { readonly name: string; readonly icon: string; readonly severity: Severity }>> = {
  yes: { name: 'Hire', icon: 'pi pi-thumbs-up', severity: 'success' },
  unsure: { name: 'Not sure', icon: 'pi pi-question-circle', severity: 'warn' },
  no: { name: 'Do not hire', icon: 'pi pi-thumbs-down', severity: 'danger' },
};
/** How somebody came to us. */
export const SOURCES = ['Our website', 'Job board', 'A colleague', 'School', 'Wrote to us'] as const;
export const REASONS = ['Too little experience', 'Lives too far away', 'Asks too much', 'Chose another job', 'Did not answer any more'] as const;

/** What a review asks. The first are marks, the others are answers in words. */
export const MARKS = [
  { id: 'does', name: 'Does what was agreed' },
  { id: 'craft', name: 'Knows the craft' },
  { id: 'together', name: 'Works well with others' },
] as const;
export const QUESTIONS = [
  { id: 'good', self: 'What went well?', other: 'What went well?' },
  { id: 'next', self: 'What do you want to get better at?', other: 'What can get better?' },
] as const;
export const MARK_WORDS = ['', 'Far below what we expect', 'Below what we expect', 'What we expect', 'Above what we expect', 'Far above what we expect'] as const;
