import { Injectable, computed, signal } from '@angular/core';
import { FILES, FOLDERS } from './data';
import type { FileKind, VaultFile } from './model';
import { foldersBack, takenBack } from './keep';
import { foldersTo, freeName, isWithin } from './paths';

/** The files and folders, as they are on the disk. Put your own files here: a folder, a server or a database. */
@Injectable()
export class Vault {
  readonly files = signal<readonly VaultFile[]>(FILES);
  /** Every folder by its path, so that an empty one is there too. */
  readonly folders = signal<readonly string[]>(FOLDERS);
  private readonly byId = computed(() => new Map(this.files().map((file) => [file.id, file])));
  readonly notes = computed(() => this.files().filter(({ kind }) => kind === 'note'));
  private readonly made = signal(0);

  file(id: string | null | undefined): VaultFile | undefined {
    return id ? this.byId().get(id) : undefined;
  }
  /** The file with exactly this place and name, whatever its capitals. */
  at(folder: string, name: string): VaultFile | undefined {
    const [place, own] = [folder.toLowerCase(), name.toLowerCase()];
    return this.files().find((file) => file.folder.toLowerCase() === place && file.name.toLowerCase() === own);
  }
  within(folder: string): readonly VaultFile[] {
    return this.files().filter((file) => isWithin(file.folder, folder));
  }

  /** Does something with the files; the answer is the way back from it. */
  undo(doing: () => void): () => void {
    const [files, folders] = [this.files(), this.folders()];
    doing();
    const [then, places] = [this.files(), this.folders()];
    return () => {
      this.files.update((now) => takenBack(files, then, now));
      this.folders.update((now) => foldersBack(folders, places, now));
    };
  }

  /** Adds a file. When the name is taken it gets a number. */
  create(folder: string, name: string, text = '', kind: FileKind = 'note'): VaultFile {
    const now = new Date().toISOString();
    const file: VaultFile = { id: `new-${this.next()}`, kind, folder, name: freeName(name, (own) => !!this.at(folder, own)), text, made: now, changed: now };
    this.files.update((all) => [...all, file]);
    this.addFolders([folder]);
    return file;
  }
  write(id: string, text: string): void {
    const now = new Date().toISOString();
    this.files.update((all) => all.map((file) => (file.id === id && file.text !== text ? { ...file, text, changed: now } : file)));
  }
  /** Names or places files anew. When they were changed stays as it was. */
  place(ids: ReadonlySet<string>, change: (file: VaultFile) => Partial<Pick<VaultFile, 'folder' | 'name' | 'text'>>): void {
    this.files.update((all) => all.map((file) => (ids.has(file.id) ? { ...file, ...change(file) } : file)));
  }
  addFolders(folders: readonly string[]): void {
    this.folders.update((all) => [...new Set([...all, ...folders.flatMap(foldersTo)])]);
  }
  drop(ids: ReadonlySet<string>, folders: readonly string[] = []): void {
    this.files.update((all) => all.filter((file) => !ids.has(file.id)));
    if (folders.length) this.folders.update((all) => all.filter((folder) => !folders.some((gone) => isWithin(folder, gone))));
  }

  private next(): number {
    this.made.update((own) => own + 1);
    return this.made();
  }
}
