import type { Reaction } from 'optimus-ext/reactions';
import type { CheckStatus } from 'optimus-ext/status-checks';

export interface Person {
  readonly id: string;
  readonly name: string;
  readonly role: string;
}
export interface Label {
  readonly id: string;
  readonly label: string;
  readonly detail: string;
  readonly color: string;
}
export interface Milestone {
  readonly id: string;
  readonly title: string;
  readonly text: string;
  /** The day it should be there. */
  readonly due: string | null;
  readonly closed: boolean;
}

export type State = 'open' | 'closed' | 'merged';
export type Verdict = 'waiting' | 'approved' | 'changes' | 'comment';
/** What was said (`html`) or done (`text`, with an icon) under an issue or pull request. */
export interface Entry {
  readonly id: string;
  readonly author: string;
  readonly at: string;
  readonly kind: 'comment' | 'event' | 'review';
  readonly html?: string;
  readonly icon?: string;
  readonly text?: string;
  readonly verdict?: Verdict;
  readonly reactions?: readonly Reaction[];
  readonly edited?: boolean;
}
/** A line of a changed file: a review comment hangs on it. */
export interface Anchor {
  readonly side: 'old' | 'new';
  readonly line: number;
}
export interface Remark {
  readonly id: string;
  readonly author: string;
  readonly at: string;
  readonly html: string;
  /** The text the line should become, to apply with one press. */
  readonly suggestion?: string;
}
/** A talk under a line of a pull request. */
export interface Thread extends Anchor {
  readonly id: string;
  readonly path: string;
  readonly resolved: boolean;
  /** Yours, and not sent yet: it goes with your review. */
  readonly pending?: boolean;
  readonly applied?: boolean;
  readonly remarks: readonly Remark[];
}
/** What a pull request has and an issue has not. */
export interface Change {
  readonly from: string;
  readonly into: string;
  readonly draft?: boolean;
  readonly reviewers: Readonly<Record<string, Verdict>>;
  readonly threads: readonly Thread[];
  /** The commits it was about, once it is merged or closed; an open one follows its branch. */
  readonly fixed?: { readonly base: string; readonly head: string };
  /** What it became on the other branch. */
  readonly mergedAs?: string;
}
/** An issue, or with `change` a pull request: they share their numbers, labels and talk. */
export interface Topic {
  readonly number: number;
  readonly title: string;
  readonly author: string;
  readonly at: string;
  readonly html: string;
  readonly state: State;
  /** Why an issue was closed. */
  readonly reason?: 'done' | 'not planned';
  readonly labels: readonly string[];
  readonly assignees: readonly string[];
  readonly milestone?: string | null;
  readonly pinned?: boolean;
  readonly locked?: boolean;
  /** You hear about it. */
  readonly followed?: boolean;
  readonly reactions?: readonly Reaction[];
  readonly edited?: boolean;
  /** Pull requests linked by hand; one that says "Closes #57" is linked by itself. */
  readonly links?: readonly number[];
  readonly entries: readonly Entry[];
  readonly change?: Change;
}

/** One commit: the files it changed, whole, against its first parent; `null` for one that is gone. */
export interface Commit {
  readonly sha: string;
  readonly parents: readonly string[];
  readonly author: string;
  readonly at: string;
  readonly message: string;
  readonly body?: string;
  readonly changes: Readonly<Record<string, string | null>>;
}
export interface Branch {
  readonly name: string;
  readonly head: string;
}
export interface Release {
  readonly tag: string;
  readonly title: string;
  readonly sha: string;
  readonly author: string;
  readonly at: string;
  readonly html: string;
  readonly early?: boolean;
}

export type RunStatus = CheckStatus;
export interface Step {
  readonly name: string;
  readonly status: RunStatus;
  readonly durationMs: number | null;
}
export interface Job {
  readonly id: string;
  readonly name: string;
  readonly status: RunStatus;
  readonly durationMs: number | null;
  readonly detail?: string;
  readonly steps: readonly Step[];
}
export type RunCause = 'push' | 'pull request' | 'by hand' | 'schedule';
/** One time a workflow ran, on one commit. */
export interface Run {
  readonly id: number;
  readonly workflow: string;
  readonly title: string;
  readonly cause: RunCause;
  readonly branch: string;
  readonly sha: string;
  readonly author: string;
  readonly at: string;
  readonly attempt: number;
  readonly jobs: readonly Job[];
}

export type Tab = 'code' | 'issues' | 'pulls' | 'runs' | 'insights' | 'settings';
/** The open page. Put this in your router's address instead. */
export interface Place {
  readonly tab: Tab;
  readonly view?: 'commits' | 'commit' | 'branches' | 'releases' | 'edit' | 'blame' | 'history' | 'labels' | 'milestones' | 'new' | 'files' | 'checks';
  /** The open issue or pull request. */
  readonly topic?: number;
  /** The branch, tag or commit whose files are shown. */
  readonly ref?: string;
  readonly path?: string;
  readonly sha?: string;
  /** The first and last selected line. */
  readonly lines?: readonly [number, number];
  readonly run?: number;
  readonly job?: string;
  /** The section of the settings, or the milestone or label a list is about. */
  readonly section?: string;
  /** The branch a new pull request is from. */
  readonly from?: string;
}

export const ME = 'robin';
