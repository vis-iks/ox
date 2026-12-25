import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { changesIn, compare } from './compare';
import { Desk } from './desk';
import { fresh } from './html';
import { LOOK } from './look';
import type { Doc } from './model';
import { PageText } from './page-text';
import { Pages } from './pages';
import { Face } from './parts';
import { count, fullDate } from './words';
import { Writing } from './writing';

/** How a page was: choose a version to see what changed in it, or how the whole page looked, and bring it back. */
@Component({
  selector: 'ox-wiki-history',
  imports: [Button, Face, FormsModule, OxTimeAgo, PageText, SelectButton],
  template: `
    <article tabindex="-1" aria-label="The version you chose">
      <div class="paper">
        @if (version(); as own) {
          <div class="line wrap top">
            <p-selectbutton size="small" ariaLabel="What to show" [allowEmpty]="false" optionLabel="name" optionValue="id" [options]="ways()" [ngModel]="way()" (ngModelChange)="way.set($event)" />
            @if (way() !== 'whole') { <span class="muted small" role="status">{{ counted() }}</span> }
            <span class="grow"></span>
            @if (writes() && !newest()) { <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-history" label="Go back to this version" (onClick)="writing.restore(doc().id, own.id)" /> }
          </div>
          <h1>{{ own.title }}</h1>
          <ox-wiki-text [page]="'then-' + own.id" [html]="text()" />
        }
      </div>
    </article>
    <aside aria-label="Versions">
      <header><h2 class="sub grow">Versions</h2><p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" ariaLabel="Back to the page" title="Back to the page" (onClick)="desk.page(doc().id)" /></header>
      <ol>
        @for (own of versions(); track own.id) {
          <li><button type="button" [attr.aria-current]="own.id === version().id ? 'true' : null" (click)="chosen.set(own.id)">
            <ox-wiki-face size="small" [id]="own.by" />
            <span class="grow"><span class="line"><span class="strong grow">Version {{ own.number }}</span><span class="muted small" [title]="full(own.at)"><ox-time-ago [at]="own.at" /></span></span><span class="muted small text">{{ desk.person(own.by).name }}</span>@if (own.note) { <span class="small text">{{ own.note }}</span> }</span>
          </button></li>
        }
      </ol>
    </aside>
  `,
  styles: [
    LOOK,
    `
      :host { display: flex; height: 100%; min-height: 0; }
      article { flex: 1; min-width: 0; overflow: auto; outline: none; }
      .paper { container-type: inline-size; box-sizing: border-box; max-width: 52rem; margin-inline: auto; padding: 1.25rem 2rem 4rem; }
      .top { gap: 0.5rem 0.75rem; }
      h1 { margin: 1.25rem 0 1rem; font-size: 1.875rem; font-weight: 700; line-height: 1.25; }
      aside { display: flex; flex: none; flex-direction: column; width: 20rem; min-height: 0; border-inline-start: 1px solid var(--p-content-border-color); }
      aside header { display: flex; align-items: center; min-height: 3rem; padding: 0.25rem 0.5rem 0.25rem 1rem; }
      aside ol { flex: 1; min-height: 0; padding: 0 0.5rem 1rem; overflow: auto; }
      li button { display: flex; align-items: flex-start; gap: 0.625rem; width: 100%; padding: 0.625rem 0.5rem; border: 0; border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
      li button:hover { background: var(--p-content-hover-background); }
      li button[aria-current] { background: var(--p-highlight-background); color: var(--p-highlight-color); }
      li button[aria-current] .muted { color: inherit; }
      li button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: -2px; }
      .text { display: block; }
      @container (max-width: 52rem) { :host { flex-direction: column; overflow: auto; } article { flex: none; order: 2; overflow: visible; } .paper { padding: 1rem; } aside { width: 100%; max-height: 40%; border: 0; border-bottom: 1px solid var(--p-content-border-color); } }
    `,
  ],
})
export class HistoryPage {
  protected readonly desk = inject(Desk);
  private readonly pages = inject(Pages);
  protected readonly writing = inject(Writing);
  readonly doc = input.required<Doc>();
  protected readonly full = fullDate;
  protected readonly versions = computed(() => this.pages.versionsOf(this.doc().id));
  protected readonly chosen = linkedSignal(() => this.pages.versionsOf(this.doc().id)[0]?.id ?? '');
  protected readonly version = computed(() => this.versions().find(({ id }) => id === this.chosen()) ?? this.versions()[0]);
  protected readonly newest = computed(() => this.version() === this.versions()[0]);
  protected readonly writes = computed(() => this.pages.may(this.doc(), 'write') && this.doc().state === 'live');
  protected readonly way = signal('change');
  protected readonly ways = computed(() => [{ id: 'change', name: 'What changed' }, ...(this.newest() ? [] : [{ id: 'since', name: 'Since then' }]), { id: 'whole', name: 'The whole page' }]);
  private readonly before = computed(() => this.versions()[this.versions().indexOf(this.version()) + 1]);
  protected readonly text = computed(() => {
    const html = (own: string) => fresh(own, (id) => this.pages.titleIfSeen(id));
    const now = html(this.version().html);
    if (this.way() === 'whole') return now;
    return this.way() === 'since' && !this.newest() ? compare(now, html(this.versions()[0].html)) : this.before() ? compare(html(this.before().html), now) : now;
  });
  protected readonly counted = computed(() => (this.way() === 'change' && !this.before() ? 'The first version' : changesIn(this.text()) ? count(changesIn(this.text()), 'change') : 'Nothing in the text changed'));
}
