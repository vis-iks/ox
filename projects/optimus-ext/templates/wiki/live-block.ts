import { ApplicationRef, Component, EnvironmentInjector, type Injector, type Signal, type Type, computed, createComponent, inject, input, inputBinding } from '@angular/core';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { type LiveKind, outline } from './html';
import { LOOK } from './look';
import { Pages } from './pages';
import { Face, PageRef, StatusTag } from './parts';
import { TodoRow } from './todo-row';

export const LIVE: Readonly<Record<LiveKind, { readonly name: string; readonly icon: string; readonly none: string }>> = {
  under: { name: 'Pages under this one', icon: 'pi pi-sitemap', none: 'There are no pages under this one yet.' },
  contents: { name: 'Contents', icon: 'pi pi-list', none: 'This page has no headings yet.' },
  tasks: { name: 'Open tasks', icon: 'pi pi-check-square', none: 'Nothing left to do here.' },
  labelled: { name: 'Pages with a label', icon: 'pi pi-tag', none: 'No page has this label.' },
  latest: { name: 'Changed lately', icon: 'pi pi-history', none: 'Nothing changed yet.' },
};
/** Where a heading of a page is on the screen. */
export const anchorOf = (page: string, heading: string): string => `at-${page}-${heading}`;
export const toHeading = (page: string, heading: string): void => document.getElementById(anchorOf(page, heading))?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });

/** A block on a page that fills itself. It stands in the text as its name only, so it is never out of date. */
@Component({
  selector: 'ox-wiki-live',
  imports: [Face, OxTimeAgo, PageRef, StatusTag, TodoRow],
  template: `
    @switch (kind()) {
      @case ('contents') {
        <ul class="contents">@for (own of headings(); track own.id) { <li [style.--deep]="own.level"><a [href]="'#' + anchorOf(page(), own.id)" (click)="$event.preventDefault(); toHeading(page(), own.id)">{{ own.text }}</a></li> }</ul>
      }
      @case ('tasks') { @for (own of todos(); track own.page.id + own.at) { <ox-wiki-todo [todo]="own" /> } }
      @default {
        <ul class="pages">
          @for (own of pagesShown(); track own.id) {
            <li><ox-wiki-link class="row grow" [id]="own.id" /><span class="muted small when"><ox-time-ago [at]="own.changed" /></span>@if (kind() !== 'latest') { <ox-wiki-status class="status" [status]="own.status" /> }<ox-wiki-face size="small" [id]="own.by" /></li>
          }
        </ul>
      }
    }
    @if (empty()) { <p class="muted">{{ about().none }}</p> }
  `,
  styles: [
    LOOK,
    `
      :host { display: block; padding: 0.375rem 0.75rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); font-size: 0.9375rem; line-height: 1.5; }
      .pages li { display: flex; align-items: center; gap: 0.75rem; min-height: 2.25rem; }
      .pages li + li, ox-wiki-todo + ox-wiki-todo { border-top: 1px solid var(--p-content-border-color); }
      .status { display: inline-flex; justify-content: flex-end; min-width: 6.5rem; }
      .contents { padding-block: 0.25rem; }
      .contents li { padding: 0.1875rem 0 0.1875rem calc((var(--deep) - 2) * 1.25rem); }
      .contents a { color: inherit; text-decoration: none; }
      .contents a:hover { color: var(--p-primary-color); text-decoration: underline; text-underline-offset: 0.2em; }
      p { padding-block: 0.375rem; }
      @container (max-width: 30rem) { .when, .status { display: none; } }
    `,
  ],
})
export class LiveBlock {
  private readonly pages = inject(Pages);
  readonly kind = input.required<LiveKind>();
  /** The label, for `labelled`. */
  readonly label = input('');
  readonly page = input.required<string>();
  /** The text it stands in, for its contents. */
  readonly html = input('');
  protected readonly anchorOf = anchorOf;
  protected readonly toHeading = toHeading;
  protected readonly about = computed(() => LIVE[this.kind()]);
  protected readonly headings = computed(() => (this.kind() === 'contents' ? outline(this.html()) : []));
  /** The tasks of this page's own pages; its own are on it already. */
  protected readonly todos = computed(() => {
    const below = new Set(this.pages.branch(this.page()).map(({ id }) => id));
    return this.kind() === 'tasks' ? this.pages.todos().filter(({ page, done }) => !done && page.id !== this.page() && below.has(page.id)) : [];
  });
  protected readonly pagesShown = computed(() => {
    const space = this.pages.doc(this.page())?.space ?? null;
    return this.kind() === 'under' ? this.pages.under(this.page()) : this.kind() === 'labelled' ? this.pages.labelled(this.label()).filter(({ id }) => id !== this.page()) : this.kind() === 'latest' ? this.pages.latest(space, 6).filter(({ id }) => id !== this.page()).slice(0, 5) : [];
  });
  protected readonly empty = computed(() => !this.headings().length && !this.todos().length && !this.pagesShown().length);
}

/** Puts a component somewhere in a text that Angular did not make, and gives the way to take it away. */
export function mounter(injector: Injector): <T>(type: Type<T>, place: HTMLElement, inputs: Readonly<Record<string, unknown>>) => () => void {
  const [app, environment] = [injector.get(ApplicationRef), injector.get(EnvironmentInjector)];
  return (type, place, inputs) => {
    const made = createComponent(type, { environmentInjector: environment, elementInjector: injector, bindings: Object.entries(inputs).map(([name, value]) => inputBinding(name, typeof value === 'function' ? (value as Signal<unknown>) : () => value)) });
    app.attachView(made.hostView);
    place.append(made.location.nativeElement);
    return () => made.destroy();
  };
}
