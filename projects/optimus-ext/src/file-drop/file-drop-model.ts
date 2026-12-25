/** Why a file was not taken: another kind, too large, one more than fits, or a folder. */
export type FileRefusal = 'type' | 'size' | 'count' | 'folder';

/** A file that was not taken. */
export interface RefusedFile {
  readonly file: File;
  readonly reason: FileRefusal;
}

/** What may come in. */
export interface FileRules {
  /** As in `<input accept>`: `image/*`, `application/pdf`, `.csv`, with commas between them. Empty takes everything. */
  readonly accept?: string;
  /** The most bytes of one file; without it there is no limit. */
  readonly maxSize?: number | null;
  /** More than one at a time. */
  readonly multiple?: boolean;
}

/** The files that fit, and the others with the reason. */
export interface SortedFiles {
  readonly files: readonly File[];
  readonly refused: readonly RefusedFile[];
}

/** Whether a file is of a kind that `accept` names. The browser only checks this in its own dialog, not for a drop or a paste. */
export function fitsAccept(file: Pick<File, 'name' | 'type'>, accept = ''): boolean {
  const kinds = accept.toLowerCase().split(',').map((kind) => kind.trim()).filter(Boolean);
  const [name, type] = [file.name.toLowerCase(), file.type.toLowerCase()];
  return !kinds.length || kinds.some((kind) => (kind.startsWith('.') ? name.endsWith(kind) : kind.endsWith('/*') ? type.startsWith(kind.slice(0, -1)) : kind === '*' || type === kind));
}

/** Divides files into those that fit the rules and those that do not. `folders` are the ones that turned out to be a folder. */
export function sortFiles(all: readonly File[], { accept, maxSize, multiple }: FileRules, folders: ReadonlySet<File> = new Set()): SortedFiles {
  const files: File[] = [];
  const refused: RefusedFile[] = [];
  for (const file of all) {
    const reason: FileRefusal | null = folders.has(file) ? 'folder' : !fitsAccept(file, accept) ? 'type' : maxSize && file.size > maxSize ? 'size' : files.length && !multiple ? 'count' : null;
    if (reason) refused.push({ file, reason });
    else files.push(file);
  }
  return { files, refused };
}

/** The files of a drop, and which of them are folders: a browser hands those over as an empty file that cannot be read. */
export function droppedFiles(data: DataTransfer | null): { readonly files: readonly File[]; readonly folders: ReadonlySet<File> } {
  const files: File[] = [];
  const folders = new Set<File>();
  for (const item of data?.items ?? []) {
    const file = item.kind === 'file' ? item.getAsFile() : null;
    if (!file) continue;
    files.push(file);
    if (item.webkitGetAsEntry?.()?.isDirectory) folders.add(file);
  }
  return { files, folders };
}

/** A limit in words: `5 MB`. A limit counted in steps of 1024 and one in steps of 1000 both come out round. */
export function sizeLimitText(bytes: number, locale?: string): string {
  const step = bytes % 1024 === 0 ? 1024 : 1000;
  const units = ['byte', 'kilobyte', 'megabyte', 'gigabyte'];
  const at = Math.min(Math.floor(Math.log(Math.max(bytes, 1)) / Math.log(step)), units.length - 1);
  return new Intl.NumberFormat(locale, { style: 'unit', unit: units[at], unitDisplay: at ? 'short' : 'long', maximumFractionDigits: 1 }).format(bytes / step ** at);
}
