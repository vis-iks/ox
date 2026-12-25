import { Component, computed, inject, input, signal, afterRenderEffect } from '@angular/core';
import { injectScreen } from 'optimus-ext/app-shell';
import { Desk } from './desk';
import { outline } from './html';
import { anchorOf, toHeading } from './live-block';
import { LOOK } from './look';
import type { Doc } from './model';
import { Pages } from './pages';
import { PageRef } from './parts';

/** The headings of the page with the one you are at, the pages under it, and those that link to it. */
@Component({
  selector: 'ox-wiki-side-contents',
  imports: [PageRef],
  template: `
    @if (headings().length) {
      <nav aria-label="On this page">
        <h3>On this page</h3>
        <ul class="toc">@for (own of headings(); track own.id) { <li><a [href]="'#' + anchorOf(doc().id, own.id)" [class.deep]="own.level === 3" [attr.aria-current]="own.id === at() ? 'location' : null" (click)="$event.preventDefault(); go(own.id)">{{ own.text }}</a></li> }</ul>
      </nav>
    }
    @if (under().length) { <section><h3>Under this page</h3><ul>@for (own of under(); track own.id) { <li><ox-wiki-link class="row" [id]="own.id" /></li> }</ul></section> }
    <section>
      <h3>Links to this page</h3>
      <ul>@for (own of linking(); track own.id) { <li><ox-wiki-link class="row" [id]="own.id" /></li> } @empty { <li class="muted small">No page links here yet.</li> }</ul>
    </section>
  `,
  styles: [
    LOOK,
    `
      :host { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 1.5rem; }
      h3 { margin-bottom: 0.5rem; font-size: 0.875rem; }
      li { display: flex; min-width: 0; min-height: 1.875rem; align-items: center; }
      .toc { border-inline-start: 1px solid var(--p-content-border-color); }
      .toc a { display: block; margin-inline-start: -1px; padding: 0.1875rem 0.75rem; border-inline-start: 2px solid transparent; color: var(--p-text-muted-color); text-decoration: none; overflow-wrap: anywhere; }
      .toc a:hover { color: var(--p-text-color); }
      .toc a[aria-current] { border-color: var(--p-primary-color); color: var(--p-text-color); font-weight: 500; }
      .toc a:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: -2px; }
      .toc .deep { padding-inline-start: 1.5rem; }
    `,
  ],
})
export class SideContents {
  private readonly desk = inject(Desk);
  private readonly pages = inject(Pages);
  private readonly screen = injectScreen();
  readonly doc = input.required<Doc>();
  protected readonly anchorOf = anchorOf;
  protected readonly headings = computed(() => outline(this.doc().html));
  protected readonly under = computed(() => this.pages.under(this.doc().id));
  protected readonly linking = computed(() => this.pages.linking(this.doc().id));
  /** The heading you are reading under: the last one that passed the top. */
  protected readonly at = signal<string | null>(null);

  constructor() {
    afterRenderEffect((onCleanup) => {
      const [headings, page] = [this.headings(), this.doc().id];
      const find = () => {
        const passed = headings.filter(({ id }) => (document.getElementById(anchorOf(page, id))?.getBoundingClientRect().top ?? Infinity) < 180);
        this.at.set((passed.at(-1) ?? headings[0])?.id ?? null);
      };
      find();
      document.addEventListener('scroll', find, { capture: true, passive: true });
      onCleanup(() => document.removeEventListener('scroll', find, { capture: true }));
    });
  }

  /** On a phone the contents lie over the text, so they make room for it. */
  protected go(heading: string): void {
    if (this.screen.phone()) this.desk.side.set(null);
    toHeading(this.doc().id, heading);
  }
}
