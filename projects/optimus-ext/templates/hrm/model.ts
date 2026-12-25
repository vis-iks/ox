export type Page = 'home' | 'people' | 'leave' | 'hours' | 'hiring' | 'reviews' | 'reports' | 'settings';
export type Tab = 'about' | 'career' | 'journal' | 'pay' | 'leave' | 'papers' | 'tasks' | 'reviews' | 'history';
export interface Place {
  readonly page: Page;
  readonly person?: string;
  readonly tab?: Tab;
  readonly candidate?: string;
}

export interface Team {
  readonly id: string;
  readonly name: string;
  /** How many have to be there on a working day. */
  readonly least: number;
}
/** `[longitude, latitude]`. */
export type Spot = readonly [number, number];
/** A place of the company where people work. */
export interface Site {
  readonly id: string;
  readonly name: string;
  readonly kind: string;
  readonly address: string;
  readonly spot: Spot;
}
/** Where somebody works on a day: a site, `home`, or `road` for at the customer. */
export type Where = string;
/** A part of somebody's time for a team; together they make 100. */
export interface Part {
  readonly team: string;
  readonly share: number;
  readonly as: string;
}
export interface Vehicle {
  readonly kind: 'lease' | 'own' | 'bike' | 'train';
  readonly model: string;
  readonly plate: string;
  readonly power: string;
  /** Who leases it out. */
  readonly company: string;
  readonly from: string;
  readonly until: string;
  /** Kilometres driven, and how many the contract allows, both in a year. */
  readonly km: number;
  readonly most: number;
}
export interface Allergy {
  readonly name: string;
  readonly severe: boolean;
  /** What others have to know or do. */
  readonly text: string;
}
/** A job before this one. Months are `YYYY-MM`. */
export interface Former {
  readonly id: string;
  readonly company: string;
  readonly role: string;
  readonly city: string;
  readonly spot: Spot;
  readonly from: string;
  readonly to: string;
  readonly text: string;
}
export interface School {
  readonly name: string;
  readonly what: string;
  /** The year they finished. */
  readonly year: number;
}
/** What to order when there are new work clothes. */
export interface Sizes {
  readonly shirt: string;
  readonly trousers: string;
  readonly shoes: string;
  readonly gloves: string;
}
/** How somebody can go on. */
export interface Growth {
  /** The job after this one. */
  readonly next: string;
  readonly when: 'now' | 'year' | 'later';
  /** 1 is right where they are, 3 can go up several steps. */
  readonly room: 1 | 2 | 3;
  readonly text: string;
}
/** Something somebody wants to achieve for themselves, with the steps to it. */
export interface Aim {
  readonly id: string;
  readonly text: string;
  readonly done: boolean;
  readonly due?: string | null;
  readonly parentId?: string | null;
}
/** How a drawn face looks, until there is a photo. */
export interface Look {
  readonly skin: string;
  readonly hair: string;
  readonly cut: 'short' | 'side' | 'curls' | 'long' | 'bob' | 'bun' | 'bald' | 'scarf';
  readonly top: string;
  readonly beard?: boolean;
  readonly glasses?: boolean;
}

export type Contract = 'permanent' | 'temporary' | 'learning';
export interface Person {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  readonly team: string;
  readonly lead: string | null;
  /** The picture: a file somebody chose, or how to draw the face. */
  readonly picture: string | Look | null;
  /** The teams they work for. The first is the one of their lead. */
  readonly parts: readonly Part[];
  /** Groups beside the teams: first aid, safety, the party. */
  readonly groups: readonly string[];
  /** Where they work on each of their days. */
  readonly where: Readonly<Record<number, Where>>;
  /** Of the company; their own are below. */
  readonly email: string;
  readonly phone: string;
  readonly privateEmail: string;
  readonly privatePhone: string;
  /** Days are `YYYY-MM-DD`, everywhere. */
  readonly born: string;
  readonly started: string;
  /** The last day, once somebody leaves. */
  readonly left: string | null;
  readonly contract: Contract;
  /** The end of a temporary contract. */
  readonly until: string | null;
  /** The end of the time in which either can still stop. */
  readonly trial: string | null;
  readonly hours: number;
  /** The days they work: 1 is Monday. */
  readonly days: readonly number[];
  /** Euros a month, before tax. */
  readonly pay: number;
  readonly address: string;
  /** Where the address is. */
  readonly spot: Spot | null;
  readonly bank: string;
  readonly emergency: string;
  readonly about: string;
  readonly speaks: readonly string[];
  readonly vehicle: Vehicle | null;
  readonly allergies: readonly Allergy[];
  /** They decide whether colleagues may know about the allergies, for lunch and in an emergency. */
  readonly shares: boolean;
  readonly sizes: Sizes | null;
  readonly before: readonly Former[];
  readonly schools: readonly School[];
  /** 1 to 5. */
  readonly skills: Readonly<Record<string, number>>;
  readonly growth: Growth | null;
  readonly aims: readonly Aim[];
}
/** What people may ask to have changed about themselves; the office has to agree. */
export type OwnField = 'privatePhone' | 'privateEmail' | 'address' | 'bank' | 'emergency';
export interface Request {
  readonly id: string;
  readonly person: string;
  readonly field: OwnField;
  readonly value: string;
  readonly made: string;
}
/** A line in somebody's history. */
export interface Event {
  readonly id: string;
  readonly person: string;
  readonly by: string;
  readonly at: string;
  readonly icon: string;
  readonly text: string;
  /** Only for the office and the person: it says what they earn. */
  readonly secret?: boolean;
}

export type LeaveKindId = 'holiday' | 'sick' | 'care' | 'special' | 'parental' | 'unpaid';
export interface LeaveKind {
  readonly id: LeaveKindId;
  readonly name: string;
  readonly icon: string;
  readonly hue: string;
  /** Days a year for somebody who works full time; `null` is as many as needed. */
  readonly days: number | null;
  /** Somebody has to say yes first. */
  readonly ask: boolean;
}
export type Half = 'morning' | 'afternoon' | null;
export interface Leave {
  readonly id: string;
  readonly person: string;
  readonly kind: LeaveKindId;
  readonly from: string;
  readonly to: string;
  /** Only half of the day, when it is one day. */
  readonly half: Half;
  readonly note: string;
  readonly state: 'asked' | 'yes' | 'no';
  readonly by: string | null;
  /** Why not. */
  readonly why: string;
  readonly made: string;
}

/** A piece of work on one day, `HH:MM`. Without an end it is going on. */
export interface Shift {
  readonly id: string;
  readonly person: string;
  readonly day: string;
  readonly from: string;
  readonly to: string | null;
  /** Minutes. */
  readonly rest: number;
  readonly note: string;
}
export interface Sheet {
  readonly person: string;
  /** The Monday. */
  readonly week: string;
  readonly state: 'open' | 'sent' | 'yes' | 'back';
  readonly why: string;
}

export interface Task {
  readonly id: string;
  /** Who it is about, and who does it. */
  readonly person: string;
  readonly owner: string;
  readonly title: string;
  readonly due: string;
  readonly done: string | null;
}
/** A step for everybody who is new; `day` counts from the first day. */
export interface Step {
  readonly id: string;
  readonly title: string;
  readonly who: 'office' | 'lead' | 'self';
  readonly day: number;
}
export interface Paper {
  readonly id: string;
  readonly person: string;
  readonly name: string;
  readonly kind: 'contract' | 'payslip' | 'certificate' | 'other';
  readonly at: string;
  readonly kb: number;
  /** After this day it is worth nothing. */
  readonly ends?: string;
  readonly sign?: { readonly at: string | null; readonly picture: string | null };
}

export type StepId = 'new' | 'call' | 'talk' | 'trial' | 'offer' | 'hired' | 'no';
export interface Job {
  readonly id: string;
  readonly title: string;
  readonly team: string;
  readonly place: string;
  readonly hours: number;
  readonly lead: string;
  readonly open: boolean;
  readonly made: string;
  /** What everybody who talks to them gives a mark for. */
  readonly marks: readonly string[];
}
export interface Candidate {
  readonly id: string;
  readonly job: string;
  readonly name: string;
  readonly email: string;
  readonly phone: string;
  readonly source: string;
  readonly step: StepId;
  readonly since: string;
  readonly made: string;
  readonly letter: string;
  readonly past: readonly { readonly role: string; readonly at: string; readonly years: string }[];
  readonly why?: string;
}
export type Verdict = 'yes' | 'unsure' | 'no';
export interface Score {
  readonly id: string;
  readonly candidate: string;
  readonly by: string;
  readonly at: string;
  readonly marks: Readonly<Record<string, number>>;
  readonly verdict: Verdict;
  readonly text: string;
}
export interface Meeting {
  readonly id: string;
  readonly candidate: string;
  /** `YYYY-MM-DDTHH:MM`, on the office's clock. */
  readonly at: string;
  readonly minutes: number;
  readonly with: readonly string[];
  readonly where: string;
}
export interface Trace {
  readonly id: string;
  readonly candidate: string;
  readonly by: string;
  readonly at: string;
  readonly icon: string;
  readonly text: string;
  readonly html?: string;
}

export interface Answers {
  readonly marks: Readonly<Record<string, number>>;
  readonly texts: Readonly<Record<string, string>>;
  readonly sent: boolean;
}
export interface Review {
  readonly person: string;
  readonly lead: string;
  readonly self: Answers;
  readonly other: Answers;
  /** The day of the talk about it. */
  readonly talk: string | null;
  /** The person can read what the lead wrote. */
  readonly shared: boolean;
}
export interface Goal {
  readonly id: string;
  readonly person: string;
  readonly title: string;
  readonly due: string;
  /** Per cent. */
  readonly far: number;
}

/** Something of the company that somebody has. */
export interface Thing {
  readonly id: string;
  readonly person: string;
  readonly name: string;
  readonly kind: 'laptop' | 'phone' | 'key' | 'tool' | 'safety' | 'card';
  readonly number: string;
  readonly given: string;
  readonly back: string | null;
}
export interface Course {
  readonly id: string;
  readonly person: string;
  readonly name: string;
  readonly by: string;
  readonly day: string;
  readonly euros: number;
  readonly state: 'asked' | 'yes' | 'done';
}
/** A thank you from a colleague that everybody can read. */
export interface Thanks {
  readonly id: string;
  readonly person: string;
  readonly from: string;
  readonly at: string;
  readonly text: string;
}
/** What somebody earned from a day on. */
export interface PayStep {
  readonly person: string;
  readonly from: string;
  readonly euros: number;
}

/** A talk between two: somebody and their lead. */
export interface Talk {
  readonly id: string;
  readonly person: string;
  readonly lead: string;
  /** `YYYY-MM-DDTHH:MM`. */
  readonly at: string;
  readonly held: boolean;
  /** How the person feels about work, 1 to 5. */
  readonly mood: number | null;
  /** What to talk about; both add to it. */
  readonly points: readonly { readonly id: string; readonly by: string; readonly text: string; readonly done: boolean }[];
  readonly notes: string;
  /** What only the writer can read, by who wrote it. */
  readonly secret: Readonly<Record<string, string>>;
}
/** Agreed in a talk, and kept until it is done. */
export interface Deal {
  readonly id: string;
  readonly talk: string;
  readonly person: string;
  readonly owner: string;
  readonly text: string;
  readonly due: string;
  readonly done: string | null;
}

export interface Notice {
  readonly id: string;
  readonly to: string;
  readonly title: string;
  readonly body: string;
  readonly at: string;
  readonly read: boolean;
  readonly icon: string;
  readonly place: Place;
}
