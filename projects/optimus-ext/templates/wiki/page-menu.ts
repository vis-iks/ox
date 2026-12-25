import { Injectable, inject, signal } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { injectScreen } from 'optimus-ext/app-shell';
import { Desk } from './desk';
import type { Doc } from './model';
import { Pages } from './pages';
import { hrefOf } from './parts';
import { Shelf } from './shelf';

/** What you can do with a page: in the tree, on the page itself and in a list. What you may not do is not there. */
@Injectable()
export class PageMenu {
  private readonly desk = inject(Desk);
  private readonly pages = inject(Pages);
  private readonly shelf = inject(Shelf);
  private readonly screen = injectScreen();
  /** The page that is about to become a template. */
  readonly shaping = signal<string | null>(null);
  /** Pages about to go to the bin while others link to them. */
  readonly leaving = signal<{ readonly ids: readonly string[]; readonly from: readonly Doc[] } | null>(null);

  of(doc: Doc): MenuItem[] {
    const [writes, manages] = [this.pages.may(doc, 'write'), this.pages.may(doc, 'manage') || doc.owner === this.desk.viewer()];
    const front = this.pages.space(doc.space).front === doc.id;
    const open = !this.screen.phone() && this.desk.place().route === 'page' && this.desk.place().page !== doc.id;
    const starred = this.desk.stars().includes(doc.id);
    const follows = this.desk.follows().includes(doc.id);
    if (doc.state === 'new') return [this.item('Go on writing', 'pencil', () => this.desk.page(doc.id, { mode: 'write' })), this.item('Move to the bin', 'trash', () => this.shelf.remove([doc.id]))];
    if (doc.state !== 'live') return [this.item('Open', 'file', () => this.desk.page(doc.id)), ...(manages ? [this.item('Bring back', 'undo', () => this.shelf.bring([doc.id])), this.item('Delete for good', 'trash', () => this.shelf.destroy([doc.id]))] : [])];
    return [
      ...(writes ? [this.item('Edit', 'pencil', () => this.desk.page(doc.id, { mode: 'write' }))] : []),
      ...(open ? [this.item('Open beside this page', 'objects-column', () => this.desk.beside(doc.id))] : []),
      this.item(starred ? 'Take the star away' : 'Star', starred ? 'star-fill' : 'star', () => this.desk.star(doc.id)),
      this.item(follows ? 'Stop following' : 'Follow', follows ? 'bell-slash' : 'bell', () => {
        this.desk.follow(doc.id);
        this.desk.say(follows ? 'You do not follow this page any more.' : 'You hear it when this page changes.');
      }),
      { separator: true },
      this.item('Copy the link', 'link', () => this.copy(doc)),
      ...(this.pages.mayAdd(doc.space) ? [this.item('Make a copy', 'copy', () => this.shelf.copy(doc))] : []),
      ...(writes && !front ? [this.item('Move…', 'arrows-alt', () => this.desk.moving.set([doc.id]))] : []),
      ...(writes ? [this.item('Who can see it…', 'lock', () => this.desk.sharing.set(doc.id)), this.item('Use as a template…', 'clone', () => this.shaping.set(doc.id))] : []),
      this.item('Earlier versions', 'history', () => this.desk.page(doc.id, { mode: 'history' })),
      { separator: true },
      this.item('Save as Markdown', 'download', () => this.save(doc, 'md')),
      this.item('Save as a web page', 'globe', () => this.save(doc, 'html')),
      this.item('Print or save as PDF', 'print', () => void import('./export').then(({ printPage }) => printPage(doc))),
      ...(manages && !front ? [{ separator: true }, this.item('Archive', 'box', () => this.shelf.archive([doc.id])), this.item('Move to the bin', 'trash', () => this.remove([doc.id]))] : []),
    ];
  }
  /** Asks first when other pages would link to nothing. */
  remove(ids: readonly string[]): void {
    const from = this.shelf.linkedFrom(ids);
    if (from.length) this.leaving.set({ ids, from });
    else this.shelf.remove(ids);
  }
  private item(label: string, icon: string, command: () => void): MenuItem {
    return { label, icon: `pi pi-${icon}`, command };
  }
  copy(doc: Doc): void {
    void navigator.clipboard?.writeText(`${location.href.split('#')[0]}${hrefOf({ route: 'page', page: doc.id })}`).catch(() => undefined);
    this.desk.say('The link is copied.');
  }
  /** Writing Markdown needs the editor's code, so it comes when it is asked for. */
  private save(doc: Doc, kind: 'md' | 'html'): void {
    void import('./export').then(({ download }) => (download(doc, kind), this.desk.say(`${doc.title} is saved.`)));
  }
}
