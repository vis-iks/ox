import type { WritableSignal } from '@angular/core';
import type { VaultFile } from './model';

/** The way back to how these are now. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function keep(...all: readonly WritableSignal<any>[]): () => void {
  const were = all.map((own) => own());
  return () => all.forEach((own, at) => own.set(were[at]));
}

/**
 * The files as they were before something was done, `did` being how that left them. Only what it changed goes back:
 * a file that somebody wrote in since then keeps its text, and one that was made since then stays.
 */
export function takenBack(before: readonly VaultFile[], did: readonly VaultFile[], now: readonly VaultFile[]): readonly VaultFile[] {
  const [was, then, here] = [before, did, now].map((all) => new Map(all.map((file) => [file.id, file])));
  const stay = now.flatMap((file) => {
    const [own, left] = [was.get(file.id), then.get(file.id)];
    if (!left || own === left) return [file];
    if (!own) return [];
    const same = file.text === left.text;
    return [{ ...file, name: file.name === left.name ? own.name : file.name, folder: file.folder === left.folder ? own.folder : file.folder, text: same ? own.text : file.text, changed: same ? own.changed : file.changed }];
  });
  return [...stay, ...before.filter(({ id }) => !then.has(id) && !here.has(id))];
}
/** The same for the folders. */
export function foldersBack(before: readonly string[], did: readonly string[], now: readonly string[]): readonly string[] {
  return [...new Set([...now.filter((folder) => before.includes(folder) || !did.includes(folder)), ...before.filter((folder) => !did.includes(folder))])];
}
