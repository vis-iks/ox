import { Component, ElementRef, afterRenderEffect, booleanAttribute, computed, inject, input, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxAvatarStack } from 'optimus-ext/avatar-stack';
import { type RichTextTaskEvent, checkRichTextTask } from 'optimus-ext/rich-text';
import { BelowTalk } from './below-talk';
import { Desk, type Side } from './desk';
import { fresh, todosOf } from './html';
import { LOOK } from './look';
import type { Doc } from './model';
import { PageHead } from './page-head';
import { PageNotes } from './page-notes';
import { type Chosen, PageText } from './page-text';
import { Pages } from './pages';
import { PageRef } from './parts';
import { Shelf } from './shelf';
import { SideAbout } from './side-about';
import { SideContents } from './side-contents';
import { SideTalk } from './side-talk';
import { Talk } from './talk';
import { firstName, listed } from './words';

/** A page to read, with its contents, comments and facts at the side. Choose a few words to say something about them. */
@Component({
  selector: 'ox-wiki-page-view',
  imports: [BelowTalk, Button, OxAvatarStack, PageHead, PageNotes, PageRef, PageText, SideAbout, SideContents, SideTalk],
  template: `
    @let own = doc();
    <article tabindex="-1" [class.full]="own.full" [attr.aria-label]="own.title" (scroll)="words.set(null)">
      <div class="paper">
        <ox-wiki-page-notes [doc]="own" />
        <ox-wiki-page-head [doc]="own" />
        <ox-wiki-text [page]="own.id" [html]="own.html" [checkable]="ticks()" [remarks]="open()" [active]="desk.place().page === own.id ? desk.place().remark ?? null : null" (ticked)="tick($event)" (remark)="show($event)" (chosen)="words.set($event)" />
        @if (own.state === 'live') {
          <footer>
            <div class="line wrap">
              <p-button size="small" severity="secondary" [outlined]="true" [icon]="liked() ? 'pi pi-thumbs-up-fill' : 'pi pi-thumbs-up'" [label]="liked() ? 'You like this' : 'Like'" [ariaPressed]="liked()" (onClick)="shelf.like(own)" />
              @if (own.likes.length) { <ox-avatar-stack decorative size="small" [people]="likers()" [max]="6" /><span class="muted small">{{ likes() }}</span> }
            </div>
            @if (next(); as id) { <div class="line next"><span class="muted small">Next</span><ox-wiki-link class="row" [id]="id" /></div> }
          </footer>
          <ox-wiki-below-talk [doc]="own" />
        }
      </div>
    </article>
    @if (words(); as words) {
      <div class="ask" [style.left.px]="words.box.left + words.box.width / 2" [style.top.px]="words.box.top"><p-button size="small" icon="pi pi-comment" label="Comment" (mousedown)="$event.preventDefault()" (onClick)="ask(words)" /></div>
    }
    @if (!alone() && desk.side(); as side) {
      <aside [attr.aria-label]="names[side]">
        <header><h2 class="sub grow">{{ names[side] }}</h2><p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" ariaLabel="Close" title="Close" (onClick)="desk.side.set(null)" /></header>
        <div class="inside">
          @switch (side) {
            @case ('contents') { <ox-wiki-side-contents [doc]="own" /> }
            @case ('talk') { <ox-wiki-side-talk [doc]="own" /> }
            @case ('about') { <ox-wiki-side-about [doc]="own" /> }
          }
        </div>
      </aside>
    }
  `,
  styles: [
    LOOK,
    `
      :host { position: relative; display: flex; min-width: 0; height: 100%; min-height: 0; container-type: inline-size; }
      article { flex: 1; min-width: 0; overflow: auto; outline: none; }
      .paper { container-type: inline-size; display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.5rem; box-sizing: border-box; max-width: 52rem; margin-inline: auto; padding: 1.5rem 2rem 4rem; }
      .full .paper { max-width: none; }
      ox-wiki-page-notes:empty { display: none; }
      footer { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem; margin-top: 1rem; padding-block: 1rem; border-block: 1px solid var(--p-content-border-color); }
      .next { gap: 0.75rem; }
      aside { display: flex; flex: none; flex-direction: column; box-sizing: border-box; width: 20rem; min-height: 0; border-inline-start: 1px solid var(--p-content-border-color); background: var(--p-content-background); }
      aside > header { display: flex; align-items: center; gap: 0.5rem; min-height: 3rem; padding: 0.25rem 0.5rem 0.25rem 1rem; }
      .inside { flex: 1; min-height: 0; padding: 0.25rem 1rem 2rem; overflow: auto; }
      .ask { position: fixed; z-index: 5; border-radius: var(--p-content-border-radius); box-shadow: var(--p-overlay-popover-shadow); transform: translate(-50%, calc(-100% - 0.5rem)); }
      @container (max-width: 62rem) { aside { position: absolute; z-index: 4; inset: 0 0 0 auto; box-shadow: var(--p-overlay-modal-shadow); } }
      @container (max-width: 36rem) { .paper { padding: 1rem 1rem 3rem; } aside { width: 100%; border: 0; } }
    `,
  ],
})
export class PageView {
  protected readonly desk = inject(Desk);
  private readonly pages = inject(Pages);
  protected readonly shelf = inject(Shelf);
  private readonly talk = inject(Talk);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly doc = input.required<Doc>();
  /** Without what is at the side: the second page of two. */
  readonly alone = input(false, { transform: booleanAttribute });
  protected readonly names: Readonly<Record<Side, string>> = { contents: 'Contents', talk: 'Comments on the text', about: 'About this page' };
  protected readonly words = signal<Chosen | null>(null);
  protected readonly liked = computed(() => this.doc().likes.includes(this.desk.viewer()));
  protected readonly likers = computed(() => this.doc().likes.map((id) => this.desk.person(id)));
  protected readonly likes = computed(() => {
    const names = this.doc().likes.filter((id) => id !== this.desk.viewer()).map((id) => firstName(this.desk.person(id).name));
    return names.length ? listed(names.length > 3 ? [...names.slice(0, 2), `${names.length - 2} others`] : names) : '';
  });
  protected readonly open = computed(() => this.talk.beside(this.doc()).map(({ id }) => id));
  /** Who may only read can still tick what is theirs. */
  protected readonly ticks = computed(() => this.doc().state === 'live' && (this.pages.may(this.doc(), 'write') || todosOf(this.doc().html).some(({ who }) => who === this.desk.viewer())));
  /** The page after this one, as in a book: the first under it, or the next neighbour, or that of the page above. */
  protected readonly next = computed(() => {
    const flat = this.flat(this.pages.tree(this.doc().space));
    return flat[flat.indexOf(this.doc().id) + 1] ?? null;
  });

  constructor() {
    // Another page starts at its top, and the keyboard goes on from there.
    let before = '';
    afterRenderEffect(() => {
      const { id } = this.doc();
      if (before && id !== before) {
        this.words.set(null);
        const article = this.host.querySelector('article')!;
        article.scrollTop = 0;
        if (!document.activeElement || document.activeElement === document.body) article.focus({ preventScroll: true });
      }
      before = id;
    });
  }
  private flat(nodes: ReturnType<Pages['tree']>): readonly string[] {
    return nodes.flatMap((own) => [...(own.data?.state === 'live' ? [own.id] : []), ...this.flat(own.children ?? [])]);
  }

  protected tick({ index, checked }: RichTextTaskEvent): void {
    const doc = this.doc();
    if (!this.pages.mayTick(doc, todosOf(doc.html)[index]?.who ?? null)) return this.desk.say('That task is for somebody else, and you may not change this page.');
    this.pages.change(doc.id, { html: checkRichTextTask(doc.html, index, checked) });
  }
  protected show(remark: string): void {
    this.desk.side.set('talk');
    this.desk.page(this.doc().id, { remark });
  }
  protected ask({ from, to, text }: Chosen): void {
    const doc = this.doc();
    // The places were counted in the text as it is on the screen, with the titles that pages have now.
    this.pages.change(doc.id, { html: fresh(doc.html, (id) => this.pages.titleIfSeen(id)) });
    this.desk.quoting.set({ page: doc.id, from, to, text });
    this.desk.side.set('talk');
    this.words.set(null);
    getSelection()?.removeAllRanges();
  }
}
