import type { Signal } from '@angular/core';

/** What somebody wants to tell. */
export type KindId = 'problem' | 'idea' | 'question' | 'praise';

export interface Choice {
  readonly id: string;
  readonly name: string;
}
interface Asked {
  readonly id: string;
  readonly label: string;
  /** Only asked when another answer is one of these. */
  readonly when?: { readonly id: string; readonly is: readonly string[] };
  readonly needed?: boolean;
}
/** A question of the form. Each type has a part of its own that draws it. */
export type Question =
  | (Asked & { readonly type: 'line' | 'text'; readonly placeholder?: string })
  | (Asked & { readonly type: 'choice'; readonly choices: readonly Choice[] })
  /** What you did, one thing after another. */
  | (Asked & { readonly type: 'steps' })
  /** The part of the page it is about: you point at it. */
  | (Asked & { readonly type: 'part' })
  /** Pictures of the page to draw on, and files. */
  | (Asked & { readonly type: 'pictures' })
  | (Asked & { readonly type: 'yes'; readonly text?: string });

export interface Kind {
  readonly id: KindId;
  readonly name: string;
  readonly text: string;
  readonly icon: string;
  /** The heading over its questions. */
  readonly title: string;
  readonly questions: readonly Question[];
  /** The answer that gives the report its name in a list. */
  readonly names: string;
  /** What is looked up while that answer is typed: ideas of others, or answers from the help. */
  readonly offers?: 'ideas' | 'help';
}
export type Answer = string | readonly string[] | boolean;
export type Answers = Readonly<Record<string, Answer>>;

export interface Point {
  readonly x: number;
  readonly y: number;
}
export interface Box extends Point {
  readonly width: number;
  readonly height: number;
}
export type Tone = 'red' | 'amber' | 'green' | 'blue';
/** Something drawn on a picture, in the picture's own pixels. */
export type Mark = { readonly id: string; readonly tone: Tone } & (
  | ({ readonly type: 'box' | 'hide' } & Box)
  | { readonly type: 'arrow'; readonly from: Point; readonly to: Point }
  | { readonly type: 'pen'; readonly points: readonly Point[] }
  | { readonly type: 'text'; readonly at: Point; readonly text: string }
  | { readonly type: 'number'; readonly at: Point }
);
export type MarkType = Mark['type'];

export interface Picture {
  readonly id: string;
  readonly name: string;
  /** A `data:` address. */
  readonly src: string;
  readonly width: number;
  readonly height: number;
  readonly marks: readonly Mark[];
  /** The part of it that counts. What is around it goes when the report is sent, as what is hidden does. */
  readonly cut?: Box | null;
}
export interface Attached {
  readonly id: string;
  readonly name: string;
  readonly size: number;
  readonly src: string;
}
/** A part of the page somebody pointed at. */
export interface Part {
  /** In words: `Button “Export”`. */
  readonly name: string;
  /** For the one who looks it up in the code. */
  readonly path: string;
}
/** What is sent along without being asked; each can be left out. */
export interface Fact {
  readonly id: string;
  readonly name: string;
  readonly value: string;
  /** Several lines, such as the last errors. */
  readonly lines?: readonly string[];
}
export interface Report {
  readonly kind: KindId;
  readonly title: string;
  readonly answers: Answers;
  readonly part: Part | null;
  readonly pictures: readonly Picture[];
  readonly files: readonly Attached[];
  readonly facts: readonly Fact[];
  readonly mail: string;
}

/** Something you sent before, with what came of it. */
export interface Mine {
  readonly id: string;
  readonly number: number;
  readonly kind: KindId;
  readonly title: string;
  readonly at: string;
  readonly state: { readonly name: string; readonly tone: 'secondary' | 'info' | 'warn' | 'success' };
  readonly talk: readonly { readonly id: string; readonly by: string; readonly mine: boolean; readonly at: string; readonly text: string }[];
  /** Something happened since you looked. */
  readonly news: boolean;
}
export interface Idea {
  readonly id: string;
  readonly title: string;
  readonly text: string;
  readonly votes: number;
  readonly voted: boolean;
  readonly state: string;
}
export interface Help {
  readonly id: string;
  readonly title: string;
  readonly text: string;
}
/** All the widget needs from outside. Write one that talks to your server. */
export interface FeedbackApi {
  /** Rejects when it did not arrive; the draft stays, and it can be sent again. */
  send(report: Report): Promise<{ readonly id: string; readonly number: number }>;
  /** What this visitor sent, the newest first. */
  readonly mine: Signal<readonly Mine[]>;
  seen(id: string): void;
  answer(id: string, text: string): void;
  ideas(words: string): readonly Idea[];
  vote(id: string): void;
  help(words: string): readonly Help[];
}

export type ButtonPlace = 'bottom-end' | 'bottom-start' | 'edge' | 'none';
export type ButtonColour = 'primary' | 'secondary' | 'contrast';
/** How the button looks and what it asks. The page "The button" makes one. */
export interface FeedbackSetup {
  readonly place: ButtonPlace;
  readonly colour: ButtonColour;
  /** On the button; without words it is round. */
  readonly label: string;
  readonly icon: string;
  readonly title: string;
  readonly text: string;
  readonly kinds: readonly KindId[];
  /** Whether a picture of the page can be made. */
  readonly pictures: boolean;
  /** Whether the visitor can leave a mail address. */
  readonly mail: boolean;
  /** Ctrl or ⌘, Shift and F opens it. */
  readonly keys: boolean;
}
export const SETUP: FeedbackSetup = {
  place: 'bottom-end', colour: 'primary', label: 'Feedback', icon: 'pi pi-comment', title: 'What is on your mind?', text: 'We read everything, and you hear what we do with it.',
  kinds: ['problem', 'idea', 'question', 'praise'], pictures: true, mail: true, keys: true,
};
