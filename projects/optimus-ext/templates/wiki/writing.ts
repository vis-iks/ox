import { Injectable, inject, signal } from '@angular/core';
import { isRichTextEmpty } from 'optimus-ext/rich-text';
import { FORMS } from './data-forms';
import { Desk, type Making } from './desk';
import { unmark } from './html';
import type { Doc, Form, Written } from './model';
import { Pages } from './pages';
import { longDay, slug, today } from './words';

/** Writing: a page begins as a draft that only its writer sees, and everybody reads it after publishing. Each publishing is a version to go back to. */
@Injectable()
export class Writing {
  private readonly desk = inject(Desk);
  private readonly pages = inject(Pages);
  /** The pages to begin with. */
  readonly forms = signal<readonly Form[]>(FORMS);

  form(id: string | undefined): Form | undefined {
    return this.forms().find((own) => own.id === id);
  }
  /** Begins a page and opens it to write in. */
  begin({ space, under = null, form, title }: Making): string {
    const home = space ?? this.pages.writable()[0].id;
    const start = this.form(form);
    const name = title || (start?.title ?? '').replace('{date}', longDay(today()));
    const id = this.free(name || 'page');
    const now = new Date().toISOString();
    const own: Doc = { id, space: home, under, title: name, icon: start?.icon ?? '📄', cover: null, html: start?.html ?? '', state: 'new', draft: null, owner: this.desk.viewer(), made: now, changed: now, by: this.desk.viewer(), labels: [], status: 'rough', checked: null, only: { read: null, write: null }, likes: [], full: false, talk: true, shared: false };
    this.pages.docs.update((all) => [...all, own]);
    this.desk.page(id, { mode: 'write' });
    return id;
  }
  private free(title: string): string {
    const name = slug(title);
    for (let at = 1; ; at++) if (!this.pages.doc(at === 1 ? name : `${name}-${at}`)) return at === 1 ? name : `${name}-${at}`;
  }

  /** Keeps what you typed. Of a page that others read already, they still see the old text. */
  save(doc: Doc, more: Written): void {
    if (doc.state === 'new') return this.pages.change(doc.id, { ...more, changed: new Date().toISOString() });
    const same = more.title === doc.title && more.icon === doc.icon && more.cover === doc.cover && more.html === doc.html;
    this.pages.change(doc.id, { draft: same ? null : { ...more, by: this.desk.viewer(), at: new Date().toISOString() } });
  }
  /** Goes on with what somebody else began. */
  takeOver(doc: Doc): void {
    if (doc.draft) this.pages.change(doc.id, { draft: { ...doc.draft, by: this.desk.viewer(), at: new Date().toISOString() } });
  }
  discard(doc: Doc): void {
    const undo = this.pages.keep();
    const were = this.desk.place();
    if (doc.state === 'new') {
      this.pages.docs.update((all) => all.filter(({ id }) => id !== doc.id));
      this.desk.go({ route: 'space', space: doc.space });
    } else {
      this.pages.change(doc.id, { draft: null });
      this.desk.page(doc.id);
    }
    this.desk.undoable('The draft is gone.', () => (undo(), this.desk.place.set(were)));
  }
  /** Why it cannot be published yet, or `null`. */
  missing({ title, html }: { readonly title: string; readonly html: string }): string | null {
    return !title.trim() ? 'Give the page a title first.' : isRichTextEmpty(html) ? 'There is nothing on the page yet.' : null;
  }
  /** Everybody who may read the page sees it from now on. */
  publish(id: string, note: string, tell: boolean): void {
    const doc = this.pages.doc(id)!;
    const { title, icon, cover, html } = doc.draft ?? doc;
    const now = new Date().toISOString();
    const by = this.desk.viewer();
    const first = doc.state === 'new';
    this.pages.change(id, { title: title.trim(), icon, cover, html, state: 'live', draft: null, changed: now, by });
    this.version(id, note);
    this.pages.log(id, first ? 'made' : 'changed', note);
    this.desk.follow(id, true);
    if (tell && !first) {
      const followers = Object.entries(this.desk.followed()).filter(([who, pages]) => pages.includes(id) && who !== by && this.pages.may(this.pages.doc(id)!, 'read', who));
      for (const [who] of followers) this.desk.tell(who, 'pencil', `${this.desk.me().name.split(' ')[0]} changed ${title}`, note, { route: 'page', page: id });
    }
    this.desk.page(id);
    this.desk.say(first ? `${title.trim()} is published.` : 'Your changes are published.');
  }
  private version(id: string, note: string): void {
    const { title, html, by, changed } = this.pages.doc(id)!;
    const number = (this.pages.versionsOf(id)[0]?.number ?? 0) + 1;
    this.pages.versions.update((all) => [...all, { id: `${id}-${number}`, page: id, number, by, at: changed, note, title, html }]);
  }
  /** Puts an old version back as a new one, so nothing in between is lost. What somebody is still writing stays, too. */
  restore(id: string, version: string): void {
    const old = this.pages.versions().find((own) => own.id === version)!;
    const undo = this.pages.keep();
    this.pages.change(id, { title: old.title, html: old.html, changed: new Date().toISOString(), by: this.desk.viewer() });
    this.version(id, `Back to version ${old.number}`);
    this.pages.log(id, 'changed', `Back to version ${old.number}`);
    this.desk.page(id);
    this.desk.undoable(`The page is back to version ${old.number}.`, undo);
  }

  /** Makes a page to begin with out of one that is good. Remarks do not come along. */
  asForm(doc: Doc, name: string, text: string): void {
    const ids = [...doc.html.matchAll(/remark r-([\w-]+)/g)].map(([, id]) => id);
    this.forms.update((all) => [...all, { id: `form-${all.length + 1}`, name, text, icon: doc.icon, group: 'Our own', title: '', html: unmark(doc.html, ids), by: this.desk.viewer() }]);
    this.desk.say(`${name} is a template now.`, { label: 'Look', run: () => this.desk.show('forms') });
  }
  dropForm(form: Form): void {
    const were = this.forms();
    this.forms.update((all) => all.filter(({ id }) => id !== form.id));
    this.desk.undoable(`The template ${form.name} is deleted.`, () => this.forms.set(were));
  }
}
