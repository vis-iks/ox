import type { FactId, HelpState, Kind, Match, MemberState, Right, Trouble } from './model';

export type Severity = 'success' | 'info' | 'warn' | 'danger' | 'secondary';

export interface Fact {
  readonly id: FactId;
  readonly name: string;
  /** Hidden until you ask for it. */
  readonly secret?: true;
  readonly mono?: true;
  /** More than one line. */
  readonly area?: true;
  readonly hint?: string;
  /** Takes the whole width of the form. */
  readonly wide?: true;
  readonly choices?: readonly string[];
}
/** The kinds of things to keep, and what each of them has. The page and the form are both drawn from this. */
export const KINDS: Readonly<Record<Kind, { readonly name: string; readonly more: string; readonly icon: string; readonly facts: readonly Fact[] }>> = {
  login: {
    name: 'Login', more: 'Logins', icon: 'pi pi-user', facts: [
      { id: 'user', name: 'User name', wide: true },
      { id: 'password', name: 'Password', secret: true, mono: true, wide: true },
      { id: 'code', name: 'Code that changes', secret: true, mono: true, wide: true, hint: 'The key the site shows beside its QR code' },
    ],
  },
  card: {
    name: 'Card', more: 'Cards', icon: 'pi pi-credit-card', facts: [
      { id: 'holder', name: 'Name on the card' },
      { id: 'brand', name: 'Kind of card', choices: ['Debit card', 'Credit card', 'Gift card', 'Fuel card'] },
      { id: 'number', name: 'Number', secret: true, mono: true, wide: true },
      { id: 'ends', name: 'Ends', hint: 'MM/YY' },
      { id: 'cvc', name: 'Security code', secret: true, mono: true },
      { id: 'pin', name: 'PIN', secret: true, mono: true },
    ],
  },
  identity: {
    name: 'Identity', more: 'Identities', icon: 'pi pi-id-card', facts: [
      { id: 'person', name: 'Name' },
      { id: 'born', name: 'Born', hint: 'YYYY-MM-DD' },
      { id: 'email', name: 'Email' },
      { id: 'phone', name: 'Phone' },
      { id: 'company', name: 'Company' },
      { id: 'street', name: 'Street and number' },
      { id: 'postcode', name: 'Postcode' },
      { id: 'city', name: 'City' },
      { id: 'country', name: 'Country' },
      { id: 'citizen', name: 'Citizen number', secret: true, mono: true },
      { id: 'passport', name: 'Passport', secret: true, mono: true },
      { id: 'licence', name: 'Driving licence', secret: true, mono: true },
    ],
  },
  note: { name: 'Note', more: 'Notes', icon: 'pi pi-file-edit', facts: [] },
  key: {
    name: 'SSH key', more: 'SSH keys', icon: 'pi pi-key', facts: [
      { id: 'print', name: 'Fingerprint', mono: true, wide: true },
      { id: 'public', name: 'Public key', mono: true, area: true, wide: true },
      { id: 'private', name: 'Private key', secret: true, mono: true, area: true, wide: true },
    ],
  },
  passkey: {
    name: 'Passkey', more: 'Passkeys', icon: 'pi pi-verified', facts: [
      { id: 'user', name: 'User name' },
      { id: 'device', name: 'Made on' },
    ],
  },
};
export const KIND_IDS = Object.keys(KINDS) as readonly Kind[];

export const MATCHES: Readonly<Record<Match, { readonly name: string; readonly detail: string }>> = {
  domain: { name: 'Same site', detail: 'Every page of the site, with its subdomains' },
  host: { name: 'Same address and port', detail: 'Only this subdomain' },
  start: { name: 'Begins with', detail: 'Pages whose address begins like this' },
  exact: { name: 'Exactly this page', detail: 'No other page' },
  pattern: { name: 'Pattern', detail: 'A regular expression, for those who know them' },
  never: { name: 'Never', detail: 'Only a link; nothing is filled in there' },
};

export const RIGHTS: Readonly<Record<Right, { readonly name: string; readonly detail: string }>> = {
  fill: { name: 'Fill in', detail: 'Signs in with it, but does not see the password' },
  see: { name: 'See', detail: 'Sees and copies everything' },
  change: { name: 'Change', detail: 'Adds, changes and deletes' },
  manage: { name: 'Manage', detail: 'Also decides who else can open it' },
};
export const RIGHT_IDS = Object.keys(RIGHTS) as readonly Right[];
export const MEMBER_STATES: Readonly<Record<MemberState, { readonly name: string; readonly severity: Severity } | null>> = {
  invited: { name: 'Invited', severity: 'secondary' },
  ready: { name: 'Waits for you', severity: 'warn' },
  in: null,
};
export const HELP_RIGHTS = {
  see: { name: 'Look', detail: 'They can read everything and change nothing' },
  take: { name: 'Take over', detail: 'They set a new main password, and it is theirs to use' },
} as const;
export const HELP_STATES: Readonly<Record<HelpState, { readonly name: string; readonly severity: Severity }>> = {
  invited: { name: 'Invited', severity: 'secondary' },
  ready: { name: 'Ready', severity: 'success' },
  asked: { name: 'Asked for access', severity: 'warn' },
  given: { name: 'Has access', severity: 'info' },
};

/** What the check looks for, the most urgent first. */
export const TROUBLES: Readonly<Record<Trouble, { readonly name: string; readonly icon: string; readonly severity: Severity; readonly text: string; readonly fix: string; readonly none: string }>> = {
  leaked: { name: 'Leaked', icon: 'pi pi-exclamation-triangle', severity: 'danger', text: 'These were found in a list that thieves share. Change them today.', fix: 'Change it', none: 'No password of yours was found in a leak.' },
  twice: { name: 'Used twice', icon: 'pi pi-copy', severity: 'warn', text: 'Whoever gets one of them can open the others too.', fix: 'Change it', none: 'Every site has a password of its own.' },
  weak: { name: 'Weak', icon: 'pi pi-lock-open', severity: 'warn', text: 'A computer guesses these in days or less.', fix: 'Change it', none: 'No password is easy to guess.' },
  old: { name: 'Old', icon: 'pi pi-history', severity: 'info', text: 'Not changed for more than three years. No hurry, but the site may have been careless since.', fix: 'Change it', none: 'No password is older than three years.' },
  plain: { name: 'Not secure', icon: 'pi pi-globe', severity: 'info', text: 'Their address begins with http://, so others on the same network can read along.', fix: 'Use https', none: 'Every address is a secure one.' },
  steps: { name: 'One step only', icon: 'pi pi-mobile', severity: 'info', text: 'These sites can ask for a code as well, and that is not turned on yet.', fix: 'Set it up', none: 'Two steps are on wherever that is possible.' },
};
export const TROUBLE_IDS = Object.keys(TROUBLES) as readonly Trouble[];
