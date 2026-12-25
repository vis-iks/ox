import { Injectable, inject } from '@angular/core';
import { Desk, toggled } from './desk';
import { linksOf } from './html';
import type { Doc, Space, StatusId } from './model';
import { Pages } from './pages';
import { count, dayFromNow, firstName, slug } from './words';

/** Everything you do with pages but writing them: move, copy, archive, delete, label, check, and who may see them. Each can be undone. */
@Injectable()
export class Shelf {
  private readonly desk = inject(Desk);
  private readonly pages = inject(Pages);

  private some(ids: readonly string[]): string {
    return ids.length === 1 ? this.pages.titleOf(ids[0]) : count(ids.length, 'page');
  }
  private all(ids: readonly string[], more: (doc: Doc) => Partial<Doc>): void {
    this.pages.docs.update((all) => all.map((own) => (ids.includes(own.id) ? { ...own, ...more(own) } : own)));
  }

  /** Puts pages under another one, before the neighbour at `index`; what is under them comes along. */
  move(ids: readonly string[], space: string, under: string | null, index = Infinity): void {
    const undo = this.pages.keep();
    const along = new Set(ids.flatMap((id) => this.pages.branch(id).map((own) => own.id)));
    this.pages.docs.update((all) => {
      const moved = all.filter(({ id }) => ids.includes(id)).map((own) => ({ ...own, space, under }));
      const rest = all.filter(({ id }) => !ids.includes(id)).map((own) => (along.has(own.id) ? { ...own, space } : own));
      const next = rest.filter((own) => own.space === space && own.under === under && (own.state === 'live' || own.state === 'new'))[index];
      const at = next ? rest.indexOf(next) : rest.length;
      return [...rest.slice(0, at), ...moved, ...rest.slice(at)];
    });
    for (const id of ids) this.pages.log(id, 'moved', under ? `under ${this.pages.titleOf(under)}` : `to the top of ${this.pages.space(space).name}`);
    this.desk.undoable(`${this.some(ids)} moved.`, undo);
  }
  /** Whether pages can go under this one: not under themselves, and only where you may write. */
  takes(ids: readonly string[], space: string, under: string | null): boolean {
    if (!this.pages.mayAdd(space) || (under && ids.some((id) => this.pages.branch(id).some((own) => own.id === under)))) return false;
    const target = this.pages.doc(under);
    return !target || this.pages.may(target, 'write');
  }
  /** The same page again, as a draft of your own. */
  copy(doc: Doc): void {
    const name = `${doc.title} (copy)`;
    let id = slug(name);
    while (this.pages.doc(id)) id += '-2';
    const now = new Date().toISOString();
    this.pages.docs.update((all) => all.flatMap((own) => (own.id === doc.id ? [own, { ...own, id, title: name, state: 'new' as const, draft: null, owner: this.desk.viewer(), by: this.desk.viewer(), made: now, changed: now, likes: [], checked: null }] : [own])));
    this.desk.page(id, { mode: 'write' });
    this.desk.say('This is your copy. Nobody sees it until you publish it.');
  }

  /** Takes pages out of sight, with what is under them. */
  private away(ids: readonly string[], state: 'archived' | 'gone', done: string): void {
    const undo = this.pages.keep();
    const were = this.desk.place();
    const along = [...new Set(ids.flatMap((id) => this.pages.branch(id).map((own) => own.id)))];
    const space = this.pages.doc(ids[0])!.space;
    this.all(along, () => ({ state, away: new Date().toISOString(), draft: null }));
    if (were.page && along.includes(were.page)) this.desk.go({ route: 'space', space });
    this.desk.undoable(`${this.some(ids)}${along.length > ids.length ? ` and ${count(along.length - ids.length, 'page')} under ${ids.length === 1 ? 'it' : 'them'}` : ''} ${done}.`, () => (undo(), this.desk.place.set(were)));
  }
  archive(ids: readonly string[]): void {
    this.away(ids, 'archived', 'archived');
  }
  remove(ids: readonly string[]): void {
    this.away(ids, 'gone', 'moved to the bin');
  }
  /** Puts pages back where they were; one whose page above it is away goes to the top. */
  bring(ids: readonly string[]): void {
    const undo = this.pages.keep();
    this.all(ids, (own) => ({ state: 'live', away: undefined, under: this.pages.doc(own.under)?.state === 'live' || ids.includes(own.under ?? '') ? own.under : null }));
    this.desk.undoable(`${this.some(ids)} ${ids.length === 1 ? 'is' : 'are'} back.`, undo);
  }
  /** For good: also its versions. */
  destroy(ids: readonly string[]): void {
    const undo = this.pages.keep();
    const some = this.some(ids);
    this.pages.docs.update((all) => all.filter(({ id }) => !ids.includes(id)));
    this.pages.versions.update((all) => all.filter(({ page }) => !ids.includes(page)));
    this.desk.undoable(`${some} deleted for good.`, undo);
  }

  /** Whether you look after a page: then you may bring it back, too. */
  mine(id: string): boolean {
    return this.pages.doc(id)?.owner === this.desk.viewer();
  }
  /** Pages that link to these would point at nothing. */
  linkedFrom(ids: readonly string[]): readonly Doc[] {
    const along = new Set(ids.flatMap((id) => this.pages.branch(id).map((own) => own.id)));
    return this.pages.live().filter((own) => !along.has(own.id) && linksOf(own.html).some((id) => along.has(id)));
  }

  label(ids: readonly string[], label: string, on: boolean): void {
    this.all(ids, ({ labels }) => ({ labels: on ? [...new Set([...labels, label])] : labels.filter((own) => own !== label) }));
  }
  relabel(id: string, labels: readonly string[]): void {
    this.pages.change(id, { labels: [...new Set(labels.map((own) => own.trim().toLowerCase()).filter(Boolean))] });
  }
  status(ids: readonly string[], status: StatusId | null): void {
    this.all(ids, () => ({ status }));
  }
  give(ids: readonly string[], owner: string): void {
    const undo = this.pages.keep();
    this.all(ids, () => ({ owner }));
    for (const id of ids) this.desk.tell(owner, 'user', `${firstName(this.desk.me().name)} gave you a page`, this.pages.titleOf(id), { route: 'page', page: id });
    this.desk.undoable(`${firstName(this.desk.person(owner).name)} looks after ${this.some(ids)} now.`, undo);
  }
  like(doc: Doc): void {
    this.pages.change(doc.id, { likes: toggled(doc.likes, this.desk.viewer()) });
  }
  /** Says that a page is still right, for so many days. */
  check(doc: Doc, days: number): void {
    const undo = this.pages.keep();
    this.pages.change(doc.id, { checked: { by: this.desk.viewer(), at: new Date().toISOString(), until: dayFromNow(days) } });
    this.pages.log(doc.id, 'checked');
    this.desk.undoable('Good to know. The page is checked.', undo);
  }
  /** Asks somebody to look at a page. */
  ask(doc: Doc, who: string, words: string): void {
    this.desk.tell(who, 'eye', `${firstName(this.desk.me().name)} would like you to look at a page`, words || doc.title, { route: 'page', page: doc.id });
    this.desk.say(`${firstName(this.desk.person(who).name)} knows.`);
  }

  saveSpace(id: string | null, more: Omit<Space, 'id' | 'front' | 'members'> & { readonly front?: string }): string {
    if (id) {
      this.pages.spaces.update((all) => all.map((own) => (own.id === id ? { ...own, ...more } : own)));
      return id;
    }
    let made = slug(more.name);
    while (this.pages.spaces().some((own) => own.id === made)) made += '-2';
    const front = `${made}-home`;
    const [now, by] = [new Date().toISOString(), this.desk.viewer()];
    this.pages.spaces.update((all) => [...all, { ...more, id: made, front, members: { [by]: 'manage' } }]);
    this.pages.docs.update((all) => [...all, { id: front, space: made, under: null, title: more.name, icon: more.icon, cover: null, html: `<p>${more.text}</p><div class="live under"></div>`, state: 'live', draft: null, owner: by, made: now, changed: now, by, labels: [], status: null, checked: null, only: { read: null, write: null }, likes: [], full: false, talk: true, shared: false }]);
    return made;
  }
  rights(space: string, who: string, right: Space['members'][string] | null): void {
    this.pages.spaces.update((all) => all.map((own) => (own.id === space ? { ...own, members: right ? { ...own.members, [who]: right } : Object.fromEntries(Object.entries(own.members).filter(([id]) => id !== who)) } : own)));
  }
}
