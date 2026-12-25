import { parseCsv, toCsv } from './csv';
import { domainOf, shortAddress } from './matching';
import { type Draft, type Folder, type Item, type Kind, OWN } from './model';
import { KIND_IDS } from './names';
import { type Sealed, isSealed } from './seal';

/** One thing that is in a file, before it is in the vault. */
export interface Found {
  readonly draft: Draft;
  /** The name of its folder in the file. */
  readonly folder: string;
}
type Column = 'name' | 'site' | 'user' | 'password' | 'notes' | 'code' | 'folder' | 'kind';
/** What browsers and other password managers call their columns. */
const COLUMNS: Readonly<Record<Column, RegExp>> = {
  name: /^(name|title|account)$/i,
  site: /^(url|login_uri|uri|website|web site|login url)$/i,
  user: /^(username|login_username|user ?name|user|login name|email)$/i,
  password: /^(password|login_password)$/i,
  notes: /^(notes?|extra|comments?)$/i,
  code: /^(totp|login_totp|otpauth|otp|one-time password)$/i,
  folder: /^(folder|grouping|group|vault)$/i,
  kind: /^type$/i,
};
const empty = (kind: Kind, name: string): Draft => ({ kind, name, vault: OWN, folder: null, again: false, notes: '', facts: {}, sites: [], own: [], files: [] });

/** The rows of a CSV; nothing when no column is one we know. */
export function readCsv(text: string): readonly Found[] {
  const [heads = [], ...rows] = parseCsv(text);
  const at = Object.fromEntries(Object.entries(COLUMNS).map(([column, known]) => [column, heads.findIndex((head) => known.test(head.trim()))])) as Record<Column, number>;
  if (at.password < 0) return [];
  return rows.map((row) => {
    const of = (column: Column): string => row[at[column]] ?? '';
    const note = /note/i.test(of('kind')) || (!of('password') && !of('user') && !!of('notes'));
    const draft = empty(note ? 'note' : 'login', of('name') || domainOf(of('site')) || of('user') || 'Without a name');
    const facts = Object.fromEntries((['user', 'password', 'code'] as const).map((id) => [id, of(id)]).filter(([, value]) => value));
    return { folder: of('folder'), draft: { ...draft, notes: of('notes'), facts, sites: of('site') ? [{ address: of('site'), match: 'domain' as const }] : [] } };
  }).filter(({ draft }) => draft.notes || Object.keys(draft.facts).length);
}

interface Own {
  readonly latchkey: 1;
  readonly items: readonly (Draft & { readonly folderName: string })[];
}
/** What is in a file: things to add, a locked file, or nothing we can read. */
export function readFile(text: string): readonly Found[] | Sealed | null {
  if (!/^\s*\{/.test(text)) {
    const found = readCsv(text);
    return found.length ? found : null;
  }
  try {
    const file = JSON.parse(text) as Own | Sealed;
    if (isSealed(file)) return file;
    if (file.latchkey !== 1 || !Array.isArray(file.items)) return null;
    return file.items.filter(({ kind }) => KIND_IDS.includes(kind)).map(({ folderName, ...draft }) => ({ folder: String(folderName ?? ''), draft: { ...empty(draft.kind, String(draft.name)), ...draft, vault: OWN, folder: null } }));
  } catch {
    return null;
  }
}
/** Whether you have this one already: the same place, the same name and the same password. */
export const isThere = ({ draft }: Found, items: readonly Item[]): boolean =>
  items.some((own) => !own.removed && own.kind === draft.kind && (own.facts.password ?? '') === (draft.facts.password ?? '') && (own.facts.user ?? '') === (draft.facts.user ?? '')
    && (own.name === draft.name || (!!draft.sites.length && own.sites.some(({ address }) => domainOf(address) === domainOf(draft.sites[0].address)))));

const folderName = (folder: string | null, folders: readonly Folder[]): string => folders.find(({ id }) => id === folder)?.name ?? '';
/** Everything, for a file that comes back here. */
export function toJson(items: readonly Item[], folders: readonly Folder[]): string {
  const file: Own = { latchkey: 1, items: items.map(({ kind, name, vault, folder, again, notes, facts, sites, own, files }) => ({ kind, name, vault, folder, again, notes, facts, sites, own, files, folderName: folderName(folder, folders) })) };
  return JSON.stringify(file, null, 2);
}
/** Logins and notes with the columns of Bitwarden, which most others can read. Cards and the rest do not fit in it. */
export function toRows(items: readonly Item[], folders: readonly Folder[]): string {
  const rows = items.filter(({ kind }) => kind === 'login' || kind === 'note').map((item) => [
    folderName(item.folder, folders), item.favourite ? '1' : '', item.kind, item.name, item.notes, item.own.map(({ name, value }) => `${name}: ${value}`).join('\n'), item.again ? '1' : '0',
    item.sites.map(({ address }) => address).join(','), item.facts.user ?? '', item.facts.password ?? '', item.facts.code ?? '',
  ]);
  return toCsv([['folder', 'favorite', 'type', 'name', 'notes', 'fields', 'reprompt', 'login_uri', 'login_username', 'login_password', 'login_totp'], ...rows]);
}
/** A line under the name of something in a file. */
export const describe = ({ draft }: Found): string => [draft.facts.user, draft.sites[0] && shortAddress(draft.sites[0].address)].filter(Boolean).join(', ');
