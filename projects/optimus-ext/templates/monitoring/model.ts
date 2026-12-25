/** Everything this app knows about, as plain data. */

// Where you are, and who you are.
export type Page = 'boards' | 'explore' | 'alerts' | 'sources';
export type AlertsTab = 'now' | 'rules' | 'history' | 'contacts' | 'routes' | 'silences';
export interface Place {
  readonly page: Page;
  readonly board?: string;
  /** One panel of the board: `full` fills the page with it, `edit` is where you change it. */
  readonly panel?: string;
  readonly view?: 'full' | 'edit';
  readonly tab?: AlertsTab;
  readonly rule?: string;
}
export type Access = 'admin' | 'editor' | 'viewer';
export interface Member {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  readonly access: Access;
}

// Numbers over time.
export type UnitId = 'plain' | 'short' | 'percent' | 'share' | 'seconds' | 'bytes' | 'bytesRate' | 'perSecond' | 'perMinute' | 'euro';
/** What a colour says. The colours themselves are in `colours.ts`. */
export type Tone = 'good' | 'warn' | 'bad' | 'info' | 'none';
export type Labels = Readonly<Record<string, string>>;
/** The moments that are asked for: `step` apart, in milliseconds. */
export interface Span {
  readonly from: number;
  readonly to: number;
  readonly step: number;
}
/** One line of a chart: a value for each moment, or `null` where there is none. */
export interface Series {
  /** The letter of its query and its labels: the same after every refresh. */
  readonly id: string;
  readonly query: string;
  readonly name: string;
  readonly labels: Labels;
  readonly values: readonly (number | null)[];
}
/** What is wrong with a query, and where in the text. */
export interface Trouble {
  readonly text: string;
  readonly from: number;
  readonly to: number;
  /** What to do about it. */
  readonly hint?: string;
}
export interface Answer {
  readonly times: readonly number[];
  readonly series: readonly Series[];
  readonly troubles: readonly (Trouble & { readonly query: string })[];
}

// Panels.
export type PanelKind = 'lines' | 'number' | 'gauge' | 'bars' | 'table' | 'heat' | 'states' | 'logs' | 'text' | 'alerts';
/** One value out of a whole line, for a panel that shows a number. */
export type Reduce = 'last' | 'mean' | 'min' | 'max' | 'total';
export interface Query {
  /** A, B, C… */
  readonly id: string;
  readonly text: string;
  /** What its lines are called: `{{service}}` is the value of that label. */
  readonly name: string;
  readonly hidden?: boolean;
}
export interface Threshold {
  readonly from: number;
  readonly tone: Tone;
}
/** A word in place of a number, for states. */
export interface Word {
  readonly value: number;
  readonly text: string;
  readonly tone: Tone;
}
/** What is different for one line. */
export interface Override {
  /** The name of the line. */
  readonly series: string;
  readonly hue?: string;
  readonly draw?: Draw;
  readonly dashed?: boolean;
  readonly hidden?: boolean;
  readonly rename?: string;
  /** Its own unit, for a table with different things beside each other. */
  readonly unit?: UnitId;
}
export type Draw = 'line' | 'area' | 'bars';
export interface Options {
  readonly unit: UnitId;
  readonly decimals: number | null;
  readonly min: number | null;
  readonly max: number | null;
  /** The tone below the first threshold. */
  readonly base: Tone;
  readonly thresholds: readonly Threshold[];
  /** How a chart shows them. */
  readonly limits: 'off' | 'line' | 'area';
  readonly draw: Draw;
  readonly stack: boolean;
  readonly legend: 'off' | 'list' | 'table';
  readonly legendShows: readonly Reduce[];
  readonly reduce: Reduce;
  /** The line behind a number. */
  readonly trend: boolean;
  /** Compares a number with the one this long ago, such as `1d`. */
  readonly compare: string | null;
  readonly words: readonly Word[];
  readonly overrides: readonly Override[];
}
/** A place on the grid of 24 columns. */
export interface Spot {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}
export interface Panel {
  readonly id: string;
  readonly kind: PanelKind;
  readonly title: string;
  readonly note: string;
  readonly source: string;
  readonly queries: readonly Query[];
  readonly options: Options;
  readonly spot: Spot;
  /** The variable that gives one panel for each of its values. */
  readonly repeat: string | null;
  /** What a text panel says, as HTML. */
  readonly html: string;
}
/** A row of a dashboard that folds. The first may have no title: it is always open. */
export interface Section {
  readonly id: string;
  readonly title: string;
  readonly folded: boolean;
  readonly panels: readonly Panel[];
}

// Dashboards.
export interface Variable {
  /** How queries call it: `$service`. */
  readonly name: string;
  readonly label: string;
  /** `label` reads the values from the numbers, `list` is typed in, `text` is whatever somebody types. */
  readonly kind: 'label' | 'list' | 'text';
  readonly metric: string;
  readonly from: string;
  readonly list: readonly string[];
  readonly many: boolean;
  readonly all: boolean;
  /** What it starts with; `*` is all of them. */
  readonly value: readonly string[];
}
export type MarkKind = 'deploy' | 'incident' | 'note';
/** Something that happened, drawn over every chart. */
export interface Mark {
  readonly id: string;
  readonly kind: MarkKind;
  readonly at: number;
  readonly until?: number;
  readonly text: string;
  readonly by: string;
  /** Only on this board; without it on all of them. */
  readonly board?: string;
}
export interface Board {
  readonly id: string;
  readonly title: string;
  readonly note: string;
  readonly folder: string;
  readonly tags: readonly string[];
  readonly variables: readonly Variable[];
  readonly marks: readonly MarkKind[];
  readonly from: string;
  readonly to: string;
  /** Seconds between two refreshes, 0 for none. */
  readonly refresh: number;
  readonly sections: readonly Section[];
}
export interface Folder {
  readonly id: string;
  readonly name: string;
  readonly icon: string;
}
/** A board as somebody saved it. */
export interface Version {
  readonly id: string;
  readonly at: string;
  readonly by: string;
  readonly note: string;
  readonly board: Board;
}
export interface Playlist {
  readonly id: string;
  readonly name: string;
  readonly boards: readonly string[];
  readonly seconds: number;
}

// Alerts.
export type Severity = 'critical' | 'warning' | 'info';
export type Condition = 'above' | 'below' | 'outside';
export interface Rule {
  readonly id: string;
  readonly name: string;
  readonly folder: string;
  readonly query: string;
  readonly unit: UnitId;
  readonly condition: Condition;
  readonly limit: number;
  /** The upper end of `outside`. */
  readonly upper: number;
  /** Minutes it has to last. */
  readonly hold: number;
  readonly severity: Severity;
  readonly labels: Labels;
  /** What it says when it goes off: `{{value}}` and `{{service}}` are filled in. */
  readonly summary: string;
  readonly board: string | null;
  readonly paused: boolean;
}
export type AlertState = 'firing' | 'waiting' | 'fine' | 'empty';
/** A stretch of time in one state. */
export interface Stretch {
  readonly state: AlertState;
  readonly from: number;
  readonly to: number;
}
/** One line of a rule, as it is now. */
export interface Alert {
  readonly id: string;
  readonly rule: Rule;
  /** Those of the rule and of the line together. */
  readonly labels: Labels;
  /** What makes it another line than the others of the rule. */
  readonly name: string;
  readonly state: AlertState;
  readonly since: number;
  /** It was like this already when the rule began to look: `since` is only the least. */
  readonly older: boolean;
  readonly value: number | null;
  readonly summary: string;
  readonly stretches: readonly Stretch[];
  readonly silence: string | null;
}
export type Way = 'mail' | 'chat' | 'pager' | 'web';
export interface Contact {
  readonly id: string;
  readonly name: string;
  readonly ways: readonly { readonly kind: Way; readonly to: string }[];
}
export type Match = '=' | '!=' | '=~' | '!~';
export interface Matcher {
  readonly label: string;
  readonly op: Match;
  readonly value: string;
}
/** Which alerts go to whom. The first that fits counts, unless it says to go on. */
export interface Route {
  readonly id: string;
  readonly matchers: readonly Matcher[];
  readonly contact: string;
  readonly goesOn: boolean;
  /** Minutes until the same alert is sent again. */
  readonly again: number;
}
export interface Silence {
  readonly id: string;
  readonly matchers: readonly Matcher[];
  readonly from: string;
  readonly to: string;
  readonly by: string;
  readonly why: string;
}

// Where the numbers come from.
export type SourceKind = 'metrics' | 'logs' | 'traces';
export interface Source {
  readonly id: string;
  readonly name: string;
  readonly kind: SourceKind;
  readonly address: string;
  /** Seconds until it gives up. */
  readonly timeout: number;
  readonly user: string;
  readonly secret: string;
  readonly main: boolean;
}
export type LogLevel = 'debug' | 'info' | 'warn' | 'error';
export interface Line {
  readonly id: string;
  readonly time: string;
  readonly level: LogLevel;
  readonly service: string;
  readonly machine: string;
  readonly message: string;
  /** The request it belongs to. */
  readonly trace: string | null;
}
export interface Notice {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  readonly icon: string;
  readonly at: string;
  readonly read: boolean;
  readonly place: Place;
}
