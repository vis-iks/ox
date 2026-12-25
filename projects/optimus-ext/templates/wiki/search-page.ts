import { Component, ElementRef, afterNextRender, computed, inject, linkedSignal, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { type FacetSelection, OxFacets, facetValues, matchesFacets } from 'optimus-ext/facets';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { Desk } from './desk';
import { asked, find, pieces } from './finding';
import { LOOK } from './look';
import type { Doc } from './model';
import { Pages } from './pages';
import { PlaceLink, STATUSES, StatusTag } from './parts';
import { count, daysAgo } from './words';

const WHEN: readonly { readonly id: string; readonly days: number }[] = [{ id: 'In the last week', days: 7 }, { id: 'In the last month', days: 30 }, { id: 'In the last year', days: 365 }, { id: 'Longer ago', days: Infinity }];

/** Looks through the text of every page you may read. What you can narrow it to is at the side. */
@Component({
  selector: 'ox-wiki-search',
  imports: [Button, FormsModule, IconField, InputIcon, InputText, OxEmptyState, OxFacets, OxTimeAgo, PlaceLink, Select, StatusTag],
  template: `
    <p-iconfield class="field"><p-inputicon class="pi pi-search" /><input #field pInputText type="search" pSize="large" fluid aria-label="Search in all pages" placeholder="Search in all pages" [ngModel]="words()" (ngModelChange)="look($event)" /></p-iconfield>
    <div class="two">
      <aside aria-label="Narrow it down"><ox-facets [groups]="facets()" [(selected)]="chosen" /></aside>
      <section class="stack" aria-label="What was found">
        <div class="line"><p class="muted grow" role="status">{{ counted() }}</p><p-select size="small" appendTo="body" ariaLabel="Order" optionLabel="name" optionValue="id" [options]="orders" [ngModel]="order()" (ngModelChange)="order.set($event)" /></div>
        @for (own of shown(); track own.doc.id) {
          <article>
            <h2><span class="icon" aria-hidden="true">{{ own.doc.icon }}</span><a class="link" [oxPlace]="{ route: 'page', page: own.doc.id }">@for (piece of titled(own.doc); track $index) { @if (piece.hit) { <mark>{{ piece.text }}</mark> } @else { <ng-container>{{ piece.text }}</ng-container> } }</a><ox-wiki-status [status]="own.doc.status" /></h2>
            <p class="text">@for (piece of own.excerpt; track $index) { @if (piece.hit) { <mark>{{ piece.text }}</mark> } @else { <ng-container>{{ piece.text }}</ng-container> } }</p>
            <p class="muted small">{{ where(own.doc) }}, {{ desk.person(own.doc.by).name }}, <ox-time-ago [at]="own.doc.changed" />@if (own.heading; as heading) { <span>, under “{{ heading.text }}”</span> }</p>
          </article>
        } @empty {
          <ox-empty-state kind="no-results" title="No page has all of this" text="Use fewer words, or write the page that is missing." actionLabel="Clear everything" (onAction)="clear()" />
          @if (missing(); as title) { <div class="line new"><p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-plus" [label]="'Write a page about ' + title" (onClick)="desk.making.set({ title })" /></div> }
        }
      </section>
    </div>
  `,
  styles: [
    LOOK,
    `
      :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.25rem; max-width: 72rem; margin-inline: auto; }
      .field { display: block; }
      .two { display: grid; grid-template-columns: 15rem minmax(0, 1fr); align-items: start; gap: 2rem; }
      article { display: grid; gap: 0.25rem; padding-bottom: 1rem; border-bottom: 1px solid var(--p-content-border-color); }
      article h2 { display: flex; align-items: center; gap: 0.5rem; font-size: 1.0625rem; }
      article h2 a { min-width: 0; margin-inline-end: 0.25rem; }
      mark { padding: 0; background: color-mix(in srgb, var(--p-amber-400), transparent 60%); color: inherit; }
      .text { overflow-wrap: anywhere; }
      .new { justify-content: center; margin-top: -1.5rem; }
      @container (max-width: 48rem) { .two { grid-template-columns: minmax(0, 1fr); gap: 1rem; } aside { order: 2; } }
    `,
  ],
})
export class SearchPage {
  protected readonly desk = inject(Desk);
  private readonly pages = inject(Pages);
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');
  protected readonly orders = [{ id: 'best', name: 'Best first' }, { id: 'new', name: 'Newest first' }];
  protected readonly order = signal('best');
  /** What is typed; a link to a label brings its own. */
  protected readonly words = linkedSignal(() => this.desk.place().words ?? '');
  protected readonly chosen = signal<FacetSelection>({});
  private readonly found = computed(() => find(this.pages.live(), asked(this.words())));
  protected readonly shown = computed(() => {
    const found = this.found().filter(({ doc }) => matchesFacets(doc, this.chosen(), (own, key) => this.value(own, key)));
    return this.order() === 'new' ? [...found].sort((a, b) => b.doc.changed.localeCompare(a.doc.changed)) : found;
  });
  protected readonly facets = computed(() => {
    const docs = this.found().map(({ doc }) => doc);
    const all = [['space', 'Space'], ['label', 'Label'], ['by', 'Changed by'], ['when', 'Changed'], ['status', 'How far']] as const;
    const groups = all.map(([key, label]) => ({ key, label, values: facetValues(docs, (doc) => this.value(doc, key)) }));
    return groups.map((own) => (own.key === 'when' ? { ...own, values: WHEN.flatMap(({ id }) => own.values.filter(({ value }) => value === id)) } : own)).filter(({ values }) => values.length);
  });
  protected readonly counted = computed(() => (this.words() || Object.values(this.chosen()).some((own) => own?.length) ? count(this.shown().length, 'page') : `All ${count(this.shown().length, 'page')} that you can read`));
  protected readonly missing = computed(() => (this.pages.writable().length ? asked(this.words()).words.join(' ') : ''));

  constructor() {
    afterNextRender(() => this.field().nativeElement.focus());
  }
  private value(doc: Doc, key: string): unknown {
    switch (key) {
      case 'space': return this.pages.space(doc.space).name;
      case 'label': return doc.labels;
      case 'by': return this.desk.person(doc.by).name;
      case 'status': return STATUSES.find(({ id }) => id === doc.status)?.name ?? null;
      default: return WHEN.find(({ days }) => days === Infinity || doc.changed >= daysAgo(days))!.id;
    }
  }
  /** Keeps the words in the address, so that you can come back to them. */
  protected look(words: string): void {
    this.words.set(words);
    this.desk.place.update((place) => ({ ...place, words: words || undefined }));
  }
  protected clear(): void {
    this.chosen.set({});
    this.look('');
    this.field().nativeElement.focus();
  }
  protected titled(doc: Doc) {
    return pieces(doc.title, asked(this.words()).words);
  }
  protected where(doc: Doc): string {
    const { name, front } = this.pages.space(doc.space);
    return [name, ...[...this.pages.above(doc)].reverse().filter(({ id }) => id !== front).map(({ title }) => title)].join(' / ');
  }
}
