import type { FileKind, VaultFile } from './model';
import { folderOf, nameOf } from './paths';
import { momentAgo } from './words';

/** A file of the example vault: its path, how many days ago it was made and last changed, and what is in it. */
export type Draft = Omit<VaultFile, 'id'>;
export const draft = (path: string, made: number, changed: number, text: string, kind: FileKind = 'note'): Draft => ({ kind, folder: folderOf(path), name: nameOf(path), text, made: momentAgo(made, '09:10'), changed: changed ? momentAgo(changed, '20:15') : new Date(Date.now() - 25 * 60_000).toISOString() });
