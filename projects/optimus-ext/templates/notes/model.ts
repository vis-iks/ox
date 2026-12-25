/** A note is Markdown, a canvas is the open JSON Canvas format, and a picture is a `data:` address. */
export type FileKind = 'note' | 'canvas' | 'picture';

/** One file of the vault. Its text is the truth: links, tags, tasks and properties are read from it. */
export interface VaultFile {
  readonly id: string;
  readonly kind: FileKind;
  /** Without the ending for a note, with it for the others: `Zwaluw`, `Winter plan.canvas`. */
  readonly name: string;
  /** `''` at the top, else `Boats` or `Boats/Drawings`. */
  readonly folder: string;
  readonly text: string;
  readonly made: string;
  readonly changed: string;
}

/** A property as Obsidian knows them. The kind follows from the value and the name. */
export type PropertyKind = 'text' | 'list' | 'number' | 'checkbox' | 'date';
export type PropertyValue = string | number | boolean | readonly string[];
export interface Property {
  readonly name: string;
  readonly kind: PropertyKind;
  readonly value: PropertyValue;
}

export interface HeadingFact {
  readonly level: number;
  readonly text: string;
  readonly line: number;
}
export interface LinkFact {
  /** As it is written: `[[Zwaluw#Costs|the boat]]`. */
  readonly raw: string;
  readonly target: string;
  readonly heading: string;
  readonly alias: string;
  /** With `!` in front: what it names shows in the note itself. */
  readonly embed: boolean;
  /** Where it begins in the text. */
  readonly at: number;
  readonly line: number;
}
export interface TaskFact {
  readonly text: string;
  readonly done: boolean;
  readonly line: number;
}
export interface TagFact {
  /** Without the `#`. */
  readonly name: string;
  readonly line: number;
}
/** What a note says about itself, read from its text. */
export interface Facts {
  readonly properties: readonly Property[];
  readonly aliases: readonly string[];
  readonly headings: readonly HeadingFact[];
  readonly links: readonly LinkFact[];
  readonly tasks: readonly TaskFact[];
  readonly tags: readonly TagFact[];
  readonly lines: readonly string[];
  /** The line on which the text begins, after the properties. */
  readonly first: number;
  readonly words: number;
  readonly characters: number;
}

/** What a tab shows. */
export type View =
  | { readonly kind: 'file'; readonly file: string }
  /** All notes, or those `around` one. */
  | { readonly kind: 'graph'; readonly around?: string }
  | { readonly kind: 'empty' };
/** Writing with the layout shown, the Markdown itself, or only reading. */
export type Mode = 'write' | 'source' | 'read';
export interface Tab {
  readonly id: string;
  readonly view: View;
  readonly mode: Mode;
  readonly pinned: boolean;
  /** Where Back and Forward go, the nearest one last. */
  readonly past: readonly View[];
  readonly next: readonly View[];
}
/** A group of tabs, of which one shows. */
export interface Pane {
  readonly kind: 'pane';
  readonly id: string;
  readonly tabs: readonly Tab[];
  readonly active: string;
}
/** Two parts beside each other (`row`) or above each other (`column`); `share` is how much the first one gets, from 0 to 1. */
export interface Split {
  readonly kind: 'split';
  readonly id: string;
  readonly way: 'row' | 'column';
  readonly share: number;
  readonly first: Layout;
  readonly second: Layout;
}
export type Layout = Pane | Split;
export type Side = 'left' | 'right' | 'top' | 'bottom';

/** Where in a note to go: a heading, or a line that a search found. */
export interface Spot {
  readonly file: string;
  readonly heading?: string;
  readonly line?: number;
}

export type Bookmark =
  | { readonly id: string; readonly kind: 'file'; readonly file: string; readonly heading?: string; readonly title?: string }
  | { readonly id: string; readonly kind: 'search'; readonly query: string; readonly title?: string }
  | { readonly id: string; readonly kind: 'graph'; readonly title?: string };
export type NewBookmark = Bookmark extends infer One ? (One extends Bookmark ? Omit<One, 'id'> : never) : never;

export type LeftPanel = 'files' | 'search' | 'bookmarks';
export type RightPanel = 'links' | 'outline' | 'tags' | 'days' | 'around';
