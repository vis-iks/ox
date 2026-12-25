/** Everything in the vault and around it, as your API could send it. Dates are `YYYY-MM-DD` or whole moments. */
export type Page = 'vault' | 'make' | 'check' | 'share' | 'send' | 'help' | 'browser' | 'settings';
export type Kind = 'login' | 'card' | 'identity' | 'note' | 'key' | 'passkey';
/** What the list shows: everything, one kind, one vault (`vault:family`) or one folder (`folder:home`). */
export type View = 'all' | 'favourites' | 'bin' | Kind | `vault:${string}` | `folder:${string}`;
/** Where you are. With a router this is the address. */
export interface Place {
  readonly page: Page;
  readonly view?: View;
  readonly item?: string;
  /** The family or company that is open. */
  readonly circle?: string;
  /** What you sent, as the receiver sees it. */
  readonly send?: string;
  /** The part of the settings, the check or the sharing page. */
  readonly part?: string;
}

/** The person whose vault this is. */
export const ME = 'mila';
/** The vault nobody else can open. */
export const OWN = 'own';

/** How a saved address is compared with the page you are on. */
export type Match = 'domain' | 'host' | 'start' | 'exact' | 'pattern' | 'never';
export interface Site {
  readonly address: string;
  readonly match: Match;
}
export type FactId =
  | 'user' | 'password' | 'code'
  | 'holder' | 'brand' | 'number' | 'ends' | 'cvc' | 'pin'
  | 'person' | 'company' | 'email' | 'phone' | 'street' | 'postcode' | 'city' | 'country' | 'born' | 'citizen' | 'passport' | 'licence'
  | 'public' | 'private' | 'print'
  | 'device';
export type Facts = Readonly<Partial<Record<FactId, string>>>;
/** A field you made up yourself. A secret one is hidden, `check` is a yes or a no. */
export interface OwnField {
  readonly name: string;
  readonly value: string;
  readonly type: 'text' | 'secret' | 'check';
}
export interface KeptFile {
  readonly id: string;
  readonly name: string;
  readonly size: number;
  /** The file itself, as a `data:` address. */
  readonly data: string;
}
export interface OldPassword {
  readonly password: string;
  readonly until: string;
}
/** What can be wrong with a login. */
export type Trouble = 'leaked' | 'twice' | 'weak' | 'old' | 'plain' | 'steps';

export interface Item {
  readonly id: string;
  readonly kind: Kind;
  readonly name: string;
  readonly vault: string;
  readonly folder: string | null;
  readonly favourite: boolean;
  /** Asks for the main password again before it shows a secret. */
  readonly again: boolean;
  readonly notes: string;
  readonly facts: Facts;
  readonly sites: readonly Site[];
  readonly own: readonly OwnField[];
  readonly files: readonly KeptFile[];
  readonly old: readonly OldPassword[];
  /** Since when it has this password. */
  readonly since: string;
  readonly made: string;
  readonly changed: string;
  readonly by: string;
  readonly used: string | null;
  /** Since when it is in the bin. */
  readonly removed: string | null;
  /** What the check no longer has to say about it. */
  readonly skip: readonly Trouble[];
}
/** What the form fills in; the rest follows. */
export type Draft = Pick<Item, 'kind' | 'name' | 'vault' | 'folder' | 'again' | 'notes' | 'facts' | 'sites' | 'own' | 'files'>;

export interface Folder {
  readonly id: string;
  readonly name: string;
}

/** What somebody may do with a vault. Each one can do what the ones before it can. */
export type Right = 'fill' | 'see' | 'change' | 'manage';
export interface Vault {
  readonly id: string;
  readonly name: string;
  readonly icon: string;
  /** The family or company it belongs to; nobody's but yours without one. */
  readonly circle: string | null;
  readonly people: Readonly<Record<string, Right>>;
  readonly groups: Readonly<Record<string, Right>>;
}
/** `invited` has a mail, `ready` said yes and waits until you let them in, `in` can open the vaults. */
export type MemberState = 'invited' | 'ready' | 'in';
export interface Member {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly state: MemberState;
  /** Looks after the members, groups and vaults. */
  readonly runs: boolean;
  readonly groups: readonly string[];
  readonly since: string;
  /** Words that are the same on both screens, so you know it is really them. */
  readonly words: string;
}
export interface Group {
  readonly id: string;
  readonly name: string;
}
export interface Circle {
  readonly id: string;
  readonly name: string;
  readonly kind: 'family' | 'company';
  readonly members: readonly Member[];
  readonly groups: readonly Group[];
}
/** Somebody asks you to join them. */
export interface Invitation {
  readonly id: string;
  readonly name: string;
  readonly from: string;
  readonly text: string;
}

export interface Sent {
  readonly id: string;
  readonly name: string;
  readonly kind: 'text' | 'file';
  readonly text: string;
  readonly file: KeptFile | null;
  /** The text stays covered until the receiver presses Show. */
  readonly covered: boolean;
  readonly password: string;
  readonly note: string;
  readonly made: string;
  readonly ends: string;
  /** How often it can be opened; `null` is no limit. */
  readonly most: number | null;
  readonly seen: number;
  readonly off: boolean;
}

/** `invited` did not answer yet, `ready` can ask, `asked` is waiting, `given` is in. */
export type HelpState = 'invited' | 'ready' | 'asked' | 'given';
export interface Help {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  /** `out`: they can get into yours. `in`: you can get into theirs. */
  readonly way: 'out' | 'in';
  readonly right: 'see' | 'take';
  readonly days: number;
  readonly state: HelpState;
  readonly asked: string | null;
}

export interface Device {
  readonly id: string;
  readonly name: string;
  readonly icon: string;
  readonly app: string;
  readonly where: string;
  readonly seen: string;
  readonly here?: boolean;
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
/** Something the generator made, so you can still find it when a page lost it. */
export interface Made {
  readonly text: string;
  readonly at: string;
}
