import type { Report } from './widget/model';

export type PageId = 'bookings' | 'reports' | 'button';
export interface Place {
  readonly page: PageId;
  readonly report?: string | null;
}
export type StateId = 'new' | 'looking' | 'planned' | 'busy' | 'done' | 'no';
export interface State {
  readonly id: StateId;
  readonly name: string;
  /** What the visitor reads for it. */
  readonly told: string;
  readonly tone: 'secondary' | 'info' | 'warn' | 'success';
}
export interface Person {
  readonly id: string;
  readonly name: string;
  readonly team: boolean;
}
export interface Said {
  readonly id: string;
  readonly by: string;
  readonly at: string;
  readonly text: string;
  /** Only the team reads it. */
  readonly inside?: boolean;
}
/** A report as the team has it. */
export interface Received extends Report {
  readonly id: string;
  readonly number: number;
  readonly by: string;
  readonly at: string;
  readonly state: StateId;
  /** Who looks after it. */
  readonly who: string | null;
  /** Everybody who wants it too, or has the same problem. */
  readonly votes: readonly string[];
  readonly talk: readonly Said[];
  /** It says the same as this one. */
  readonly doubleOf: string | null;
  /** Nobody of the team opened it yet. */
  readonly unread: boolean;
  /** Something happened that the visitor did not see yet. */
  readonly news: boolean;
}
export interface Booking {
  readonly id: string;
  readonly boat: string;
  readonly who: string;
  readonly people: number;
  readonly from: string;
  readonly to: string;
  readonly euros: number;
  readonly state: 'due' | 'out' | 'back' | 'late';
}
