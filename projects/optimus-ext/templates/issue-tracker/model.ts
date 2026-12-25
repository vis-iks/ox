import type { Reaction } from 'optimus-ext/reactions';

/** Whoever is looking. */
export const ME = 'robin';

export interface Person {
  readonly id: string;
  readonly name: string;
  readonly role: string;
}
export interface Label {
  readonly id: string;
  readonly label: string;
  readonly color: string;
}

/** A column of the board. `group` says what it means for the counts: not begun, at work, or finished. */
export interface Status {
  readonly id: string;
  readonly name: string;
  readonly group: 'open' | 'busy' | 'done';
  /** No more than this many at the same time. */
  readonly limit: number | null;
}

export type Kind = 'epic' | 'story' | 'task' | 'bug' | 'part';
export type Priority = 'urgent' | 'high' | 'normal' | 'low';
export type LinkKind = 'blocks' | 'blocked' | 'relates' | 'copies' | 'copied';
export interface IssueLink {
  readonly kind: LinkKind;
  readonly key: string;
}

/** Something that was said (`comment`), done (`event`) or worked on (`work`). */
export interface Entry {
  readonly id: string;
  readonly kind: 'comment' | 'event' | 'work';
  readonly author: string;
  readonly at: string;
  readonly html?: string;
  readonly edited?: boolean;
  readonly reactions?: readonly Reaction[];
  /** What was done, for an event. */
  readonly text?: string;
  readonly icon?: string;
  /** Seconds, for work. */
  readonly spent?: number;
}

export interface Issue {
  readonly key: string;
  readonly kind: Kind;
  readonly title: string;
  readonly html: string;
  readonly status: string;
  readonly priority: Priority;
  readonly assignee: string | null;
  readonly author: string;
  readonly labels: readonly string[];
  readonly points: number | null;
  /** The epic it belongs to. */
  readonly epic: string | null;
  /** The issue it is a part of, for a `part`. */
  readonly parent: string | null;
  /** `null` is the backlog. */
  readonly sprint: string | null;
  readonly due: string | null;
  readonly made: string;
  readonly done: string | null;
  /** It cannot go on, for the reason in the talk. */
  readonly flagged: boolean;
  readonly watched: boolean;
  /** Seconds. */
  readonly estimate: number | null;
  readonly links: readonly IssueLink[];
  readonly entries: readonly Entry[];
  /** An epic only: its bar on the timeline, `YYYY-MM-DD`, and its colour. */
  readonly from?: string | null;
  readonly to?: string | null;
  readonly color?: string;
}

export interface Sprint {
  readonly id: string;
  readonly name: string;
  readonly goal: string;
  readonly state: 'planned' | 'running' | 'closed';
  readonly from: string | null;
  readonly to: string | null;
  /** The points at the start and at the end, for a closed one. */
  readonly planned?: number;
  readonly finished?: number;
}

export type Page = 'board' | 'backlog' | 'timeline' | 'list' | 'reports' | 'settings';
/** Where you are: a page, and the issue that is open beside it (or `whole`, instead of it). */
export interface Place {
  readonly page: Page;
  readonly issue?: string;
  readonly whole?: boolean;
}

export interface Notice {
  readonly id: string;
  readonly author: string;
  readonly at: string;
  readonly icon: string;
  readonly title: string;
  readonly body: string;
  readonly read: boolean;
  readonly issue: string;
}
