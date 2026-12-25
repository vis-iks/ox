import type { VaultFile } from './model';

/** Names and folders: `Boats/Zwaluw` is the note `Zwaluw` in the folder `Boats`. */
export const joinPath = (folder: string, name: string): string => (folder ? `${folder}/${name}` : name);
export const nameOf = (path: string): string => path.slice(path.lastIndexOf('/') + 1);
export const folderOf = (path: string): string => path.slice(0, Math.max(0, path.lastIndexOf('/')));
export const pathOf = (file: Pick<VaultFile, 'folder' | 'name'>): string => joinPath(file.folder, file.name);
/** Whether a folder is this one or somewhere in it. */
export const isWithin = (folder: string, parent: string): boolean => !parent || folder === parent || folder.startsWith(`${parent}/`);
/** A folder and all folders around it: `Boats/Drawings` gives `Boats` and `Boats/Drawings`. */
export const foldersTo = (folder: string): readonly string[] => folder.split('/').filter(Boolean).map((_, at, all) => all.slice(0, at + 1).join('/'));

/** What is wrong with a name, or `''`: these signs mean something in a link or in a path. */
export function wrongName(name: string): string {
  if (!name.trim()) return 'Give it a name';
  const sign = /[\\/:#^[\]|]/.exec(name)?.[0];
  return sign ? `A name cannot have ${sign} in it` : '';
}

/** The name itself, or with a number after it when it is taken: `Untitled 2`. */
export function freeName(name: string, taken: (name: string) => boolean): string {
  if (!taken(name)) return name;
  const dot = /\.[a-z]+$/i.exec(name)?.[0] ?? '';
  const base = name.slice(0, name.length - dot.length);
  for (let next = 2; ; next++) if (!taken(`${base} ${next}${dot}`)) return `${base} ${next}${dot}`;
}
/** The name to show: a canvas and a picture have their ending as a small word beside it. */
export const titleOf = (file: Pick<VaultFile, 'kind' | 'name'>): string => (file.kind === 'note' ? file.name : file.name.replace(/\.[^.]+$/, ''));
export const endingOf = (file: Pick<VaultFile, 'kind' | 'name'>): string => (file.kind === 'note' ? '' : file.name.slice(file.name.lastIndexOf('.') + 1));
export const iconOf = (file: Pick<VaultFile, 'kind'>): string => ({ note: 'pi pi-file', canvas: 'pi pi-objects-column', picture: 'pi pi-image' })[file.kind];
