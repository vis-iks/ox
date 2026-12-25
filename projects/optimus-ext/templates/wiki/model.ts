import type { Reaction } from 'optimus-ext/reactions';

/** What somebody may do with a space or a page. Who manages it decides about the others. */
export type Right = 'read' | 'write' | 'manage';
export interface Person {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  /** Looks after the whole wiki: may do everything everywhere. */
  readonly keeper?: boolean;
}

export interface Space {
  readonly id: string;
  readonly name: string;
  readonly icon: string;
  readonly text: string;
  /** The page it opens with. */
  readonly front: string;
  /** What everybody may do here; `null` hides it from who is not a member. */
  readonly open: Exclude<Right, 'manage'> | null;
  readonly members: Readonly<Record<string, Right>>;
}

export type Tone = 'grey' | 'blue' | 'green' | 'orange' | 'red' | 'violet';
export type StatusId = 'rough' | 'busy' | 'look' | 'ready';
/** Text that is not on the page yet: only who may write sees it. */
export interface Draft {
  readonly title: string;
  readonly icon: string;
  readonly cover: string | null;
  readonly html: string;
  readonly by: string;
  readonly at: string;
}
/** What is written; the rest of a page is about it. */
export type Written = Pick<Draft, 'title' | 'icon' | 'cover' | 'html'>;
export interface Doc {
  readonly id: string;
  readonly space: string;
  /** The page it is under. */
  readonly under: string | null;
  readonly title: string;
  readonly icon: string;
  readonly cover: string | null;
  readonly html: string;
  /** `new` was never published. */
  readonly state: 'new' | 'live' | 'archived' | 'gone';
  /** When it was archived or deleted. */
  readonly away?: string;
  readonly draft: Draft | null;
  readonly owner: string;
  readonly made: string;
  readonly changed: string;
  readonly by: string;
  readonly labels: readonly string[];
  readonly status: StatusId | null;
  /** Somebody looked whether it is still right, and until when that counts. */
  readonly checked: { readonly by: string; readonly at: string; readonly until: string } | null;
  /** Only these may read or write it, and what is under it. */
  readonly only: { readonly read: readonly string[] | null; readonly write: readonly string[] | null };
  readonly likes: readonly string[];
  /** The text takes the whole width. */
  readonly full: boolean;
  /** People can say something about it. */
  readonly talk: boolean;
  /** Anybody with the link can read it, also outside the company. */
  readonly shared: boolean;
}
export interface Version {
  readonly id: string;
  readonly page: string;
  readonly number: number;
  readonly by: string;
  readonly at: string;
  readonly note: string;
  readonly title: string;
  readonly html: string;
}
/** Something said about a page, or about a few words in it. */
export interface Remark {
  readonly id: string;
  readonly page: string;
  /** The remark it answers. */
  readonly under: string | null;
  readonly by: string;
  readonly at: string;
  readonly html: string;
  readonly reactions: readonly Reaction[];
  /** The words it is about; they carry a mark with this remark's id. */
  readonly quote: string | null;
  readonly solved: { readonly by: string; readonly at: string } | null;
  readonly changed?: boolean;
}
export type Happening = 'made' | 'changed' | 'said' | 'moved' | 'checked' | 'archived';
export interface Event {
  readonly id: string;
  readonly at: string;
  readonly by: string;
  readonly page: string;
  readonly kind: Happening;
  readonly text: string;
}
/** A page to begin with. Without `by` it came with the wiki. */
export interface Form {
  readonly id: string;
  readonly name: string;
  readonly icon: string;
  readonly text: string;
  readonly group: string;
  readonly title: string;
  readonly html: string;
  readonly by: string | null;
}
export interface Notice {
  readonly id: string;
  readonly to: string;
  readonly at: string;
  readonly icon: string;
  readonly title: string;
  readonly body: string;
  readonly place: Place;
  readonly read: boolean;
}

export type Route = 'home' | 'page' | 'space' | 'tasks' | 'search' | 'forms' | 'reports';
export type SpaceTab = 'pages' | 'away' | 'members' | 'settings';
/** Where you are; with a router this is the address. */
export interface Place {
  readonly route: Route;
  readonly page?: string;
  /** Writing on the page, or looking at how it was. */
  readonly mode?: 'write' | 'history';
  /** A second page beside the first. */
  readonly beside?: string;
  /** The remark to show. */
  readonly remark?: string;
  readonly space?: string;
  readonly tab?: SpaceTab;
  readonly words?: string;
}
