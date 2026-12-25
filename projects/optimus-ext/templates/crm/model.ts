/** Whoever is looking. */
export const ME = 'robin';

/** Somebody who sells. `target` is what they want to sell in a month. */
export interface Seller {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  readonly target: number;
}

export type RecordKind = 'deal' | 'person' | 'company';
/** One record, as `deal/d1`. */
export type Ref = `${RecordKind}/${string}`;

export interface Company {
  readonly id: string;
  readonly name: string;
  readonly domain: string;
  readonly industry: string;
  readonly size: number | null;
  readonly city: string;
  readonly owner: string | null;
  readonly made: string;
}
export type Standing = 'lead' | 'customer' | 'former';
export interface Contact {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  readonly email: string;
  readonly phone: string;
  readonly company: string | null;
  readonly standing: Standing;
  readonly owner: string | null;
  readonly made: string;
}

/** A step of a deal. `chance` is how many in a hundred still become a customer from here, `days` how long one usually stays. */
export interface Stage {
  readonly id: string;
  readonly name: string;
  readonly chance: number;
  readonly days: number | null;
  readonly end?: 'won' | 'lost';
}
export interface Line {
  readonly product: string;
  readonly count: number;
  /** Percent. */
  readonly off: number;
}
export interface Deal {
  readonly id: string;
  readonly title: string;
  readonly company: string | null;
  readonly people: readonly string[];
  /** Euros in the first year; the sum of the lines when there are any. */
  readonly value: number;
  readonly lines: readonly Line[];
  readonly stage: string;
  /** The last open stage it was in, for one that is won or lost. */
  readonly reached: string;
  /** Since when it is in this stage. */
  readonly since: string;
  readonly owner: string | null;
  readonly source: string;
  /** The day it is expected to be signed, `YYYY-MM-DD`. */
  readonly closes: string | null;
  readonly made: string;
  readonly closed: string | null;
  /** Why it was lost. */
  readonly reason: string | null;
}

export type ActivityKind = 'note' | 'email' | 'call' | 'meeting' | 'task' | 'event';
/** Something that happened (`done`), or still has to (`due`). */
export interface Activity {
  readonly id: string;
  readonly kind: ActivityKind;
  readonly author: string;
  /** The records it is shown at. */
  readonly about: readonly Ref[];
  readonly title: string;
  readonly html: string;
  readonly made: string;
  /** `YYYY-MM-DD`, with `THH:mm` for a meeting. */
  readonly due: string | null;
  readonly done: string | null;
  readonly owner: string;
  readonly icon?: string;
  /** Seconds. */
  readonly length?: number | null;
  readonly outcome?: string;
  readonly place?: string;
  /** For a mail: to whom, whether it came in, and when it was opened. */
  readonly to?: readonly string[];
  readonly inbound?: string;
  readonly opened?: string | null;
  readonly pinned?: boolean;
}

export interface Template {
  readonly id: string;
  readonly name: string;
  readonly subject: string;
  readonly html: string;
}

export type Page = 'deals' | 'todo' | 'people' | 'companies' | 'reports' | 'settings';
export type DealView = 'board' | 'table' | 'forecast';
/** Where you are: a page, and the record that is open in it. */
export interface Place {
  readonly page: Page;
  readonly record?: Ref;
}
export interface Notice {
  readonly id: string;
  readonly icon: string;
  readonly title: string;
  readonly body: string;
  readonly at: string;
  readonly read: boolean;
  readonly record: Ref;
}
