import { Injectable, computed, inject, signal } from '@angular/core';
import type { OxTreeNode } from 'optimus-ext/tree';
import { DOCS, VERSIONS } from './data';
import { SPACES } from './data-spaces';
import { EVENTS } from './data-talk';
import { Desk, keep } from './desk';
import { type Todo, linksOf, todosOf } from './html';
import type { Doc, Event, Happening, Right, Space, Version } from './model';

export interface TodoOf extends Todo {
  readonly page: Doc;
}

/**
 * The spaces and their pages: which there are, who may read and write them, what is under what and which page links
 * to which. Your API goes here. `may` is asked before anything is shown or changed; let your server decide the same.
 */
@Injectable()
export class Pages {
  private readonly desk = inject(Desk);
  readonly spaces = signal<readonly Space[]>(SPACES);
  /** Every page there is, in the order they have among their neighbours. */
  readonly docs = signal<readonly Doc[]>(DOCS);
  readonly versions = signal<readonly Version[]>(VERSIONS);
  readonly events = signal<readonly Event[]>(EVENTS);
  private readonly made = signal(0);

  private readonly byId = computed(() => new Map(this.docs().map((own) => [own.id, own])));
  readonly mySpaces = computed(() => this.spaces().filter((own) => this.rightIn(own) !== null));
  /** The pages you can find: published, and yours to read. */
  readonly live = computed(() => this.docs().filter((own) => own.state === 'live' && this.may(own)));
  /** What you began and did not publish: new pages, and changes to old ones. */
  readonly unfinished = computed(() => this.docs().filter((own) => (own.state === 'new' && this.may(own)) || (own.state === 'live' && own.draft?.by === this.desk.viewer() && this.may(own, 'write'))));
  private readonly links = computed(() => new Map(this.live().map((own) => [own.id, linksOf(own.html)])));
  /** Every task that is on a page. */
  readonly todos = computed<readonly TodoOf[]>(() => this.live().flatMap((page) => todosOf(page.html).filter(({ text }) => text).map((own) => ({ ...own, page }))));
  readonly mine = computed(() => this.todos().filter((own) => own.who === this.desk.viewer() && !own.done));
  readonly labels = computed(() => [...new Set(this.live().flatMap(({ labels }) => labels))].sort());

  doc(id: string | null | undefined): Doc | undefined {
    return id ? this.byId().get(id) : undefined;
  }
  space(id: string): Space {
    return this.spaces().find((own) => own.id === id)!;
  }
  titleOf(id: string): string {
    return this.doc(id)?.title || 'Page without a name';
  }

  /** The title for a link in a text; `null` for a page that is gone, or not for you. */
  titleIfSeen(id: string): string | null {
    const own = this.doc(id);
    return own && own.state !== 'gone' && this.may(own) ? own.title || 'Page without a name' : null;
  }

  /** What somebody may do in a space; `null` is not even see it. */
  rightIn(space: Space, who = this.desk.viewer()): Right | null {
    return this.desk.person(who).keeper ? 'manage' : (space.members[who] ?? space.open);
  }
  may(doc: Doc, what: Right = 'read', who = this.desk.viewer()): boolean {
    const right = this.rightIn(this.space(doc.space), who);
    if (!right) return false;
    if (right === 'manage') return true;
    if (doc.state === 'new' || doc.state === 'gone') return doc.owner === who;
    const chain = [doc, ...this.above(doc)];
    if (!chain.every(({ only, owner }) => owner === who || !only.read || only.read.includes(who))) return false;
    if (what === 'read') return true;
    // A page can only be closed further than its space, never opened.
    return what === 'write' && right === 'write' && chain.every(({ only, owner }) => owner === who || !only.write || only.write.includes(who));
  }
  /** Whether you may tick a task: on a page you may write, or because it is yours. */
  mayTick(doc: Doc, who: string | null): boolean {
    return who === this.desk.viewer() || this.may(doc, 'write');
  }
  /** Whether you may put a new page in this space. */
  mayAdd(space: string, who = this.desk.viewer()): boolean {
    return ['write', 'manage'].includes(this.rightIn(this.space(space), who) ?? '');
  }
  readonly writable = computed(() => this.mySpaces().filter(({ id }) => this.mayAdd(id)));

  /** The pages it is under, the nearest first. */
  above(doc: Doc): readonly Doc[] {
    const found: Doc[] = [];
    for (let up = this.doc(doc.under); up && !found.includes(up); up = this.doc(up.under)) found.push(up);
    return found;
  }
  under(id: string | null, space?: string): readonly Doc[] {
    return this.live().filter((own) => own.under === id && (!space || own.space === space));
  }
  /** The page and everything below it, as far as it is still there. */
  branch(id: string): readonly Doc[] {
    const own = this.doc(id);
    return own ? [own, ...this.docs().filter(({ under, state }) => under === id && state !== 'gone' && state !== 'archived').flatMap((child) => this.branch(child.id))] : [];
  }
  /** The pages of a space as a tree; a page whose parent you cannot see stands at the top. */
  tree(space: string): readonly OxTreeNode<Doc>[] {
    const seen = this.docs().filter((own) => own.space === space && (own.state === 'live' || own.state === 'new') && this.may(own));
    const ids = new Set(seen.map(({ id }) => id));
    const nodes = (under: string | null): readonly OxTreeNode<Doc>[] =>
      seen.filter((own) => (own.under && ids.has(own.under) ? own.under : null) === under).map((own) => {
        const children = nodes(own.id);
        return { id: own.id, label: own.title || 'Page without a name', icon: own.icon, href: `#/page/${own.id}`, data: own, ...(children.length ? { children } : {}) };
      });
    return nodes(null);
  }
  /** The pages that link to this one. */
  linking(id: string): readonly Doc[] {
    return this.live().filter((own) => own.id !== id && this.links().get(own.id)?.includes(id));
  }
  labelled(label: string): readonly Doc[] {
    return this.live().filter(({ labels }) => labels.includes(label));
  }
  latest(space: string | null, many = 5): readonly Doc[] {
    return this.live().filter((own) => !space || own.space === space).sort((a, b) => b.changed.localeCompare(a.changed)).slice(0, many);
  }
  /** What happened, as far as you may read the page. */
  happened(page?: string): readonly Event[] {
    return this.events().filter((own) => (!page || own.page === page) && this.doc(own.page)?.state === 'live' && this.may(this.doc(own.page)!));
  }
  versionsOf(id: string): readonly Version[] {
    return this.versions().filter(({ page }) => page === id).sort((a, b) => b.number - a.number);
  }

  change(id: string, more: Partial<Doc>): void {
    this.docs.update((all) => all.map((own) => (own.id === id ? { ...own, ...more } : own)));
  }
  log(page: string, kind: Happening, text = ''): void {
    this.events.update((all) => [{ id: `e-new-${this.next()}`, at: new Date().toISOString(), by: this.desk.viewer(), page, kind, text }, ...all]);
  }
  /** The way back to how everything is now. */
  keep(): () => void {
    return keep(this.docs, this.versions, this.events, this.spaces);
  }

  private next(): number {
    this.made.update((own) => own + 1);
    return this.made();
  }
}
