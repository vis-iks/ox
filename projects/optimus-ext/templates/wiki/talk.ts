import { Injectable, inject, signal } from '@angular/core';
import { type ReactionEvent, withReaction } from 'optimus-ext/reactions';
import { richTextToPlain } from 'optimus-ext/rich-text';
import { REMARKS } from './data-talk';
import { Desk } from './desk';
import { mark, marksOf, mentionsIn, unmark } from './html';
import type { Doc, Remark } from './model';
import { Pages } from './pages';
import { firstName } from './words';

/** What people say: under a page, or about a few words on it. */
@Injectable()
export class Talk {
  private readonly desk = inject(Desk);
  private readonly pages = inject(Pages);
  private readonly remarks = signal<readonly Remark[]>(REMARKS);
  private readonly made = signal(0);

  of(page: string): readonly Remark[] {
    return this.remarks().filter((own) => own.page === page);
  }
  /** About the page as a whole, oldest first. */
  below(page: string): readonly Remark[] {
    return this.of(page).filter((own) => !own.under && own.quote === null).sort((a, b) => a.at.localeCompare(b.at));
  }
  /** About words on the page, in the order the words stand there; words that are gone come last. */
  beside(doc: Doc, solved = false): readonly Remark[] {
    const order = marksOf(doc.html);
    const place = (id: string) => (order.includes(id) ? order.indexOf(id) : order.length);
    return this.of(doc.id).filter((own) => !own.under && own.quote !== null && !!own.solved === solved).sort((a, b) => place(a.id) - place(b.id));
  }
  answers(id: string): readonly Remark[] {
    return this.remarks().filter(({ under }) => under === id).sort((a, b) => a.at.localeCompare(b.at));
  }
  open(doc: Doc): number {
    return this.beside(doc).length;
  }

  /** Says something: under the page, under a remark, or about words from one place in the text to another. */
  say(doc: Doc, html: string, about: { readonly under?: string; readonly words?: { readonly from: number; readonly to: number; readonly text: string } } = {}): string {
    const id = `r-new-${this.next()}`;
    const by = this.desk.viewer();
    this.remarks.update((all) => [...all, { id, page: doc.id, by, html, at: new Date().toISOString(), under: about.under ?? null, quote: about.words?.text ?? null, solved: null, reactions: [] }]);
    if (about.words) this.pages.change(doc.id, { html: mark(doc.html, id, about.words.from, about.words.to) });
    this.pages.log(doc.id, 'said');
    this.tell(doc, id, html, about.under);
    return id;
  }
  /** Who is named, who wrote the page and who said something before all hear of it, each once. */
  private tell(doc: Doc, id: string, html: string, under?: string): void {
    const [me, words] = [firstName(this.desk.me().name), richTextToPlain(html).slice(0, 90)];
    const place = { route: 'page', page: doc.id, remark: under ?? id } as const;
    const named = mentionsIn(html).filter((who) => this.pages.may(doc, 'read', who));
    const others = under ? [this.remarks().find((own) => own.id === under)!.by, ...this.answers(under).map(({ by }) => by)] : [doc.owner];
    for (const who of new Set(named)) this.desk.tell(who, 'at', `${me} named you`, words, place);
    for (const who of new Set(others.filter((own) => !named.includes(own)))) this.desk.tell(who, 'comment', under ? `${me} answered` : `${me} said something about your page`, words, place);
  }
  edit(id: string, html: string): void {
    this.remarks.update((all) => all.map((own) => (own.id === id ? { ...own, html, changed: true } : own)));
  }
  drop(remark: Remark): void {
    const were = this.remarks();
    const undo = this.pages.keep();
    this.remarks.update((all) => all.filter((own) => own.id !== remark.id && own.under !== remark.id));
    this.clean(remark);
    this.desk.undoable('Your comment is deleted.', () => (undo(), this.remarks.set(were)));
  }
  private clean({ quote, page, id }: Remark): void {
    const doc = this.pages.doc(page)!;
    if (quote !== null) this.pages.change(page, { html: unmark(doc.html, [id]), ...(doc.draft ? { draft: { ...doc.draft, html: unmark(doc.draft.html, [id]) } } : {}) });
  }
  react(id: string, event: ReactionEvent): void {
    this.remarks.update((all) => all.map((own) => (own.id === id ? { ...own, reactions: withReaction(own.reactions, event) } : own)));
  }
  /** Done with it: the mark in the text goes out, the talk stays to read back. */
  solve(remark: Remark, solved = true): void {
    this.remarks.update((all) => all.map((own) => (own.id === remark.id ? { ...own, solved: solved ? { by: this.desk.viewer(), at: new Date().toISOString() } : null } : own)));
    if (solved) this.desk.undoable('Solved.', () => this.solve(remark, false));
  }

  private next(): number {
    this.made.update((own) => own + 1);
    return this.made();
  }
}
