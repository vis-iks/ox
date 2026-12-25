import { Injectable, computed, inject, signal } from '@angular/core';
import { FOLDERS, ITEMS } from './data';
import { Frame, keep } from './frame';
import { type Draft, type Folder, type Item, ME, OWN, type Right, type Trouble } from './model';
import { KINDS } from './names';
import { Sharing } from './sharing';
import { DAY, count, newId, now } from './words';

/** Days that something stays in the bin. */
export const BIN_DAYS = 30;
/** Earlier passwords that are kept. */
const MOST_OLD = 10;
type Move = Partial<Pick<Item, 'vault' | 'folder'>>;

/** What you keep, and everything that can happen to it. Each change can be undone. Put your API here. */
@Injectable()
export class Safe {
  private readonly frame = inject(Frame);
  private readonly sharing = inject(Sharing);
  /** Everything there is; `items` is what you can open. */
  private readonly all = signal<readonly Item[]>(ITEMS);
  readonly items = computed(() => this.all().filter(({ vault }) => this.sharing.vaults().some(({ id }) => id === vault) && !!this.sharing.myRight(vault)));
  readonly folders = signal<readonly Folder[]>(FOLDERS);
  /** What is not in the bin. */
  readonly live = computed(() => this.items().filter(({ removed }) => !removed));
  readonly bin = computed(() => this.items().filter(({ removed }) => removed));

  item(id: string | null | undefined): Item | undefined {
    return id ? this.items().find((own) => own.id === id) : undefined;
  }
  folder(id: string | null): Folder | undefined {
    return this.folders().find((own) => own.id === id);
  }
  /** How it is called in a message: by its name, or by how many there are. */
  private called(ids: readonly string[]): string {
    return ids.length === 1 ? (this.item(ids[0])?.name ?? 'It') : count(ids.length, 'item');
  }
  /** Those you may do this with; the others are left as they are. */
  allowed(ids: readonly string[], right: Right): readonly string[] {
    return ids.filter((id) => !!this.item(id) && this.sharing.may(this.item(id)!, right));
  }

  private patch(ids: readonly string[], change: (item: Item) => Partial<Item>): void {
    this.all.update((all) => all.map((own) => (ids.includes(own.id) ? { ...own, ...change(own) } : own)));
  }
  /** Changes some of them, and says how many had to stay as they were. */
  private act(ids: readonly string[], right: Right, change: (item: Item) => Partial<Item>, text: (called: string) => string): boolean {
    const mine = this.allowed(ids, right);
    if (!mine.length) {
      this.frame.say(ids.length === 1 ? `Only ${this.sharing.keeper(this.item(ids[0])?.vault ?? '')} can change that` : 'None of these are yours to change');
      return false;
    }
    const undo = keep(this.all);
    const called = this.called(mine);
    this.patch(mine, change);
    const rest = ids.length - mine.length;
    this.frame.undoable(`${text(called)}${rest ? `. ${count(rest, 'other')} ${rest === 1 ? 'is' : 'are'} not yours to change` : ''}`, undo);
    return true;
  }

  add(draft: Draft): string {
    const undo = keep(this.all);
    const own = this.fresh(newId('item'), draft);
    this.all.update((all) => [...all, own]);
    this.frame.undoable(`${own.name} is added`, undo);
    return own.id;
  }
  private fresh(id: string, draft: Draft): Item {
    return { ...draft, id, name: draft.name.trim() || `New ${KINDS[draft.kind].name.toLowerCase()}`, favourite: false, old: [], since: now(), made: now(), changed: now(), by: ME, used: null, removed: null, skip: [] };
  }
  /** Puts a whole file in at once. Folders that are not there yet are made. */
  addAll(found: readonly { readonly draft: Draft; readonly folder: string }[], vault: string): void {
    const undo = keep(this.all, this.folders);
    const folders = new Map(this.folders().map(({ id, name }) => [name.toLowerCase(), id]));
    const items = found.map(({ draft, folder }) => {
      const name = folder.trim();
      if (name && !folders.has(name.toLowerCase())) {
        folders.set(name.toLowerCase(), newId('folder'));
        this.folders.update((all) => [...all, { id: folders.get(name.toLowerCase())!, name }]);
      }
      return this.fresh(newId('item'), { ...draft, vault, folder: folders.get(name.toLowerCase()) ?? null });
    });
    this.all.update((all) => [...all, ...items]);
    this.frame.undoable(`${count(items.length, 'item')} added`, undo);
  }

  /** Changes one. A password that is replaced stays with the earlier ones. */
  change(id: string, draft: Partial<Draft>, text = (called: string) => `${called} is saved`): boolean {
    return this.act([id], 'change', (own) => ({ ...draft, ...this.keepOld(own, draft), changed: now(), by: ME }), text);
  }
  private keepOld(own: Item, { facts }: Partial<Draft>): Partial<Item> {
    const before = own.facts.password;
    if (!facts || facts.password === before) return {};
    return { since: now(), old: before ? [{ password: before, until: now() }, ...own.old].slice(0, MOST_OLD) : own.old };
  }
  setPassword(id: string, password: string): boolean {
    const own = this.item(id);
    return !!own && this.change(id, { facts: { ...own.facts, password } }, (called) => `${called} has its new password`);
  }
  forgetOld(id: string): void {
    this.act([id], 'change', () => ({ old: [] }), (called) => `The earlier passwords of ${called} are gone`);
  }
  /** Says that the check does not have to complain about it, or that it does again. */
  skip(id: string, trouble: Trouble, skip: boolean): void {
    this.act([id], 'fill', ({ skip: own }) => ({ skip: skip ? [...own, trouble] : own.filter((one) => one !== trouble) }), (called) => (skip ? `${called} is left out of this check` : `${called} is checked again`));
  }
  /** Used just now: that is what the list sorts by. */
  use(id: string): void {
    this.patch([id], () => ({ used: now() }));
  }
  star(ids: readonly string[], favourite: boolean): void {
    this.act(ids, 'fill', () => ({ favourite }), (called) => (favourite ? `${called} added to your favourites` : `${called} taken off your favourites`));
  }

  /** A copy of each, in your own vault when you may not add to theirs. Who may only fill in cannot copy. */
  copy(ids: readonly string[]): string | null {
    const mine = this.allowed(ids, 'see');
    if (!mine.length) return this.frame.say('You may only fill this in, so you cannot copy it'), null;
    const undo = keep(this.all);
    const copies = mine.map((id) => {
      const own = this.item(id)!;
      return { ...own, id: newId('item'), name: `${own.name} (copy)`, vault: this.sharing.may(own, 'change') ? own.vault : OWN, favourite: false, made: now(), changed: now(), by: ME, used: null };
    });
    this.all.update((all) => [...all, ...copies]);
    this.frame.undoable(mine.length === 1 ? `${copies[0].name} is made` : `${count(mine.length, 'copy', 'copies')} made`, undo);
    return copies[0].id;
  }
  /** To another folder, which is yours alone, or to another vault, where others can open it too. */
  move(ids: readonly string[], to: Move): boolean {
    const name = to.vault ? this.sharing.vault(to.vault).name : to.folder ? this.folder(to.folder)?.name : null;
    return this.act(ids, to.vault ? 'change' : 'fill', () => to, (called) => (name ? `${called} moved to ${name}` : `${called} taken out of its folder`));
  }

  remove(ids: readonly string[]): boolean {
    return this.act(ids, 'change', () => ({ removed: now() }), (called) => `${called} moved to the bin`);
  }
  restore(ids: readonly string[]): void {
    this.act(ids, 'change', () => ({ removed: null }), (called) => `${called} is back`);
  }
  destroy(ids: readonly string[]): void {
    const mine = this.allowed(ids, 'change');
    const undo = keep(this.all);
    const called = this.called(mine);
    this.all.update((all) => all.filter(({ id }) => !mine.includes(id)));
    this.frame.undoable(`${called} deleted for good`, undo);
  }
  /** Days until the bin throws it away by itself. */
  daysLeft({ removed }: Item): number {
    return Math.max(0, Math.ceil(BIN_DAYS - (Date.now() - Date.parse(removed ?? now())) / DAY));
  }

  addFolder(name: string): string {
    const there = this.folders().find((own) => own.name.toLowerCase() === name.trim().toLowerCase());
    if (there) return there.id;
    const id = newId('folder');
    this.folders.update((all) => [...all, { id, name: name.trim() }]);
    return id;
  }
  renameFolder(id: string, name: string): void {
    this.folders.update((all) => all.map((own) => (own.id === id ? { ...own, name } : own)));
  }
  /** What is in it stays; it is only in no folder any more. */
  removeFolder(id: string): void {
    const undo = keep(this.all, this.folders);
    const name = this.folder(id)?.name;
    this.all.update((all) => all.map((own) => (own.folder === id ? { ...own, folder: null } : own)));
    this.folders.update((all) => all.filter((own) => own.id !== id));
    this.frame.undoable(`The folder ${name} is gone. What was in it is still there`, undo);
  }
  /** Takes a shared vault away. What is in it comes to you, so nothing is lost. */
  removeVault(id: string): void {
    const undo = keep(this.all, this.sharing.vaults);
    const { name } = this.sharing.vault(id);
    const many = this.all().filter(({ vault }) => vault === id).length;
    this.all.update((all) => all.map((own) => (own.vault === id ? { ...own, vault: OWN } : own)));
    this.sharing.vaults.update((all) => all.filter((own) => own.id !== id));
    this.frame.undoable(`${name} is gone${many ? `. ${count(many, 'item')} moved to ${this.sharing.vault(OWN).name}` : ''}`, undo);
  }
}
