import { Injectable, computed, inject } from '@angular/core';
import { renameInCanvas } from './canvas-file';
import { Desk, type Where } from './desk';
import { Links } from './links';
import { nameOf as lastOf, folderOf, isWithin, joinPath, pathOf, titleOf, wrongName } from './paths';
import type { FileKind, VaultFile } from './model';
import { Options } from './options';
import { without } from './panes';
import { changeLinks } from './relink';
import { Vault } from './vault';
import { count } from './words';

/** In the tree a folder has its path after this, a file only its id. */
export const FOLDER = 'folder:';
export const isFolder = (id: string): boolean => id.startsWith(FOLDER);
export const folderIn = (id: string): string => id.slice(FOLDER.length);

/** How many links another name changed, and in how many notes. */
interface Changed { readonly links: number; readonly notes: number }

/** Making, naming, moving and deleting. The links to a note follow it, and everything can be undone. */
@Injectable()
export class Filing {
  private readonly vault = inject(Vault);
  private readonly links = inject(Links);
  private readonly desk = inject(Desk);
  private readonly options = inject(Options);

  /** Where a new note goes when nobody says so. */
  readonly home = computed<string>(() => {
    const place = this.options.newPlace();
    return place === 'top' ? '' : place === 'folder' ? this.options.newFolder() : (this.desk.file()?.folder ?? '');
  });
  /** Makes a file and opens it, ready to get its name. */
  add(kind: FileKind = 'note', folder = this.home(), where: Where = 'here'): VaultFile {
    const file = this.vault.create(folder, kind === 'canvas' ? 'Untitled.canvas' : 'Untitled', kind === 'canvas' ? '{}' : '', kind);
    this.desk.openFile(file.id, where);
    if (kind === 'note') this.desk.naming.set({ id: file.id, at: 'note' });
    else if (!this.desk.phone()) {
      this.desk.panel('left', 'files', true);
      this.desk.naming.set({ id: file.id, at: 'tree' });
    }
    return file;
  }
  /** Makes the note that a link names: `Boats/Zwaluw` goes in that folder. */
  addNamed(target: string, text = '', folder = this.home()): VaultFile {
    const name = lastOf(target).replace(/\.md$/, '');
    const kind: FileKind = name.endsWith('.canvas') ? 'canvas' : 'note';
    return this.vault.create(target.includes('/') ? folderOf(target) : folder, name, text, kind);
  }
  /** Takes back a file that was just made, without a word. */
  forget(id: string): void {
    this.desk.layout.update((all) => without(all, new Set([id])));
    this.vault.drop(new Set([id]));
  }
  async copyLink(id: string): Promise<void> {
    const file = this.vault.file(id);
    if (!file) return;
    try {
      await navigator.clipboard.writeText(`[[${this.links.shortest(file)}]]`);
      this.desk.say('The link is copied');
    } catch {
      this.desk.say('The browser does not let this page copy');
    }
  }
  /** Saves a file on the computer of the viewer, as it is. */
  download(id: string): void {
    const file = this.vault.file(id);
    if (!file) return;
    const href = file.kind === 'picture' ? file.text : URL.createObjectURL(new Blob([file.text], { type: 'text/plain' }));
    Object.assign(document.createElement('a'), { href, download: file.kind === 'note' ? `${file.name}.md` : file.name }).click();
    if (file.kind !== 'picture') setTimeout(() => URL.revokeObjectURL(href), 10_000);
  }
  copy(id: string): void {
    const file = this.vault.file(id);
    if (!file) return;
    const own = this.vault.create(file.folder, file.name, file.text, file.kind);
    this.desk.openFile(own.id);
  }
  /** An empty folder in this one; the answer is its path. */
  addFolder(parent: string): string {
    let name = 'New folder';
    for (let next = 2; this.vault.folders().includes(joinPath(parent, name)); next++) name = `New folder ${next}`;
    this.vault.addFolders([joinPath(parent, name)]);
    return joinPath(parent, name);
  }

  /** A title with the ending that the file has. */
  fullName(file: VaultFile, title: string): string {
    return title.trim() + (file.kind === 'note' ? '' : file.name.slice(file.name.lastIndexOf('.')));
  }
  /** Why a file cannot have this name here, or `''`. */
  refusal(file: VaultFile, name: string, folder = file.folder): string {
    const other = this.vault.at(folder, name);
    return wrongName(name) || (other && other.id !== file.id ? `${folder || 'The vault'} already has a ${other.kind} with this name` : '');
  }
  /** Gives a file another name; the answer is why not, or `''`. */
  rename(id: string, title: string): string {
    const file = this.vault.file(id);
    if (!file) return '';
    const name = this.fullName(file, title);
    if (name === file.name) return '';
    const wrong = this.refusal(file, name);
    if (wrong) return wrong;
    this.did(titleOf(file), title.trim(), () => this.change([id], () => ({ name })));
    return '';
  }
  renameFolder(folder: string, title: string): string {
    const name = title.trim();
    const next = joinPath(folderOf(folder), name);
    if (next === folder) return '';
    const wrong = wrongName(name) || (this.vault.folders().some((own) => own.toLowerCase() === next.toLowerCase() && own !== folder) ? 'There is already a folder with this name' : '');
    if (wrong) return wrong;
    this.did(lastOf(folder), name, () => this.moveFolder(folder, next));
    return '';
  }
  /** Says what a rename did. The first name of a new thing needs no words, unless links changed with it. */
  private did(from: string, to: string, doing: () => Changed): void {
    let done: Changed = { links: 0, notes: 0 };
    const undo = this.vault.undo(() => (done = doing()));
    if (!done.links && /^(Untitled|New folder)( \d+)?$/.test(from)) return;
    const text = `“${from}” is now “${to}”`;
    this.desk.undoable(done.links ? `${text}, and so are ${count(done.links, 'link')} in ${count(done.notes, 'note')}` : text, undo);
  }

  /** Puts files and folders in another folder. */
  move(ids: readonly string[], to: string): void {
    const folders = ids.filter(isFolder).map(folderIn).filter((own) => folderOf(own) !== to && !isWithin(to, own));
    const files = ids.flatMap((id) => (isFolder(id) ? [] : (this.vault.file(id) ?? []))).filter((file) => file.folder !== to && !folders.some((own) => isWithin(file.folder, own)));
    const taken = files.find((file) => this.refusal(file, file.name, to))?.name ?? folders.map(lastOf).find((name) => this.vault.folders().includes(joinPath(to, name)));
    if (taken) return this.desk.say(`${to ? lastOf(to) : 'The top'} already has “${taken}”`);
    const many = files.length + folders.length;
    if (!many) return;
    const undo = this.vault.undo(() => {
      for (const folder of folders) this.moveFolder(folder, joinPath(to, lastOf(folder)));
      if (files.length) this.change(files.map(({ id }) => id), () => ({ folder: to }));
    });
    const what = many > 1 ? `${many} things are` : `“${files[0] ? titleOf(files[0]) : lastOf(folders[0])}” is`;
    this.desk.undoable(`${what} now ${to ? `in ${lastOf(to)}` : 'at the top'}`, undo);
  }
  private moveFolder(from: string, to: string): Changed {
    const under = (folder: string) => (isWithin(folder, from) ? to + folder.slice(from.length) : folder);
    const done = this.change(this.vault.within(from).map(({ id }) => id), (file) => ({ folder: under(file.folder) }));
    this.vault.folders.update((all) => all.map(under));
    return done;
  }

  /** Changes a tag in every note, with the tags in it: `#boats/juno` follows `#boats`. */
  renameTag(from: string, to: string): void {
    if (from === to) return;
    let many = 0;
    const undo = this.vault.undo(() => (many = this.changeTag(from, to)));
    this.desk.undoable(`#${from} is now #${to} in ${count(many, 'note')}`, undo);
  }
  private changeTag(from: string, to: string): number {
    let many = 0;
    const own = (name: string) => name.toLowerCase() === from.toLowerCase() || name.toLowerCase().startsWith(`${from.toLowerCase()}/`);
    for (const file of this.vault.notes()) {
      const facts = this.links.facts(file);
      const found = facts.tags.filter(({ name }) => own(name));
      if (!found.length) continue;
      const lines = [...facts.lines];
      for (const { name, line } of found) {
        const next = to + name.slice(from.length);
        const words = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        // Under `tags:` a tag stands without its sign.
        lines[line] = line < facts.first ? lines[line].replace(new RegExp(`(^|[\\s,\\["'#])${words}(?=$|[\\s,\\]"'])`), `$1${next}`) : lines[line].replace(new RegExp(`(^|[\\s(])#${words}(?![\\p{L}\\d_/-])`, 'u'), `$1#${next}`);
      }
      many++;
      this.vault.write(file.id, lines.join('\n'));
    }
    return many;
  }

  /** Asks first when somebody wants that, and otherwise it can be undone. */
  askRemove(ids: readonly string[]): void {
    if (this.options.askDelete()) this.desk.deleting.set(ids);
    else this.remove(ids);
  }
  remove(ids: readonly string[]): void {
    const folders = ids.filter(isFolder).map(folderIn);
    const files = new Set([...ids.filter((id) => this.vault.file(id)), ...folders.flatMap((folder) => this.vault.within(folder).map(({ id }) => id))]);
    if (!files.size && !folders.length) return;
    const first = this.vault.file([...files][0]);
    const before = this.desk.layout();
    const left = without(before, files);
    this.desk.layout.set(left);
    const what = folders.length === 1 && ids.length === 1 ? `“${lastOf(folders[0])}”${files.size ? ` with ${count(files.size, 'file')}` : ''} is` : files.size === 1 && first ? `“${titleOf(first)}” is` : `${count(files.size, 'file')} are`;
    const undo = this.vault.undo(() => this.vault.drop(files, folders));
    this.desk.undoable(`${what} deleted`, () => {
      undo();
      // The tabs come back too, as long as nothing else was opened since.
      if (this.desk.layout() === left) this.desk.layout.set(before);
    });
  }

  /** Changes a name or a folder, and every link that named the old one. */
  private change(ids: readonly string[], how: (file: VaultFile) => Partial<Pick<VaultFile, 'name' | 'folder'>>): Changed {
    const moved = new Set(ids);
    const before = new Map(ids.map((id) => [id, pathOf(this.vault.file(id)!)]));
    // Which file each link means is only known as long as the old names are there.
    const from = this.vault.files().map((file) => ({ file, links: this.links.facts(file).links.map((link) => this.links.find(link.target)) }));
    this.vault.place(moved, how);
    let changed = 0;
    const notes = new Set<string>();
    if (this.options.follow()) {
      for (const { file, links } of from) {
        const own = this.links.facts(file).links;
        const next = (at: number, target: string): string | null => {
          const to = links[at] && moved.has(links[at]) ? this.vault.file(links[at]) : undefined;
          if (!to || this.links.find(target) === to.id) return null;
          changed++;
          return this.links.shortest(to);
        };
        let written = file.text;
        if (file.kind === 'note') written = changeLinks(file.text, own, (link) => { const target = next(own.indexOf(link), link.target); return target ? { target } : null; });
        else if (file.kind === 'canvas') for (const id of ids) {
          const to = this.vault.file(id)!;
          const ending = to.kind === 'note' ? '.md' : '';
          written = renameInCanvas(written, before.get(id)! + ending, pathOf(to) + ending);
        }
        if (written !== file.text) {
          notes.add(file.id);
          this.vault.place(new Set([file.id]), () => ({ text: written }));
        }
      }
    }
    return { links: changed, notes: notes.size };
  }
}
