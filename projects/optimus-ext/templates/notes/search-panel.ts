import { Component, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Button } from '@openng/optimus-ui/button';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Menu } from '@openng/optimus-ui/menu';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { Bookmarks } from './bookmarks';
import { Desk } from './desk';
import { Finder, SEARCH_ORDERS } from './finder';
import { FoundText } from './found-line';
import { LOOK } from './look';
import { iconOf, titleOf } from './paths';
import type { Hit } from './search';
import { whereOf } from './walk';
import { count } from './words';

const WAYS: readonly { readonly text: string; readonly says: string }[] = [
  { text: '"end grain"', says: 'these words together' },
  { text: 'tag:#boats', says: 'notes with a tag' },
  { text: 'path:Shed', says: 'in a folder' },
  { text: 'file:Wim', says: 'in the name of the file' },
  { text: 'task-todo:""', says: 'tasks that are open' },
  { text: 'line:(Wim roves)', says: 'words on one line' },
  { text: 'section:(gloves mask)', says: 'words under one heading' },
  { text: '[status:reading]', says: 'a property and its value' },
  { text: 'rating:>=4', says: 'a property that is more' },
  { text: 'larch -oak', says: 'one and not the other' },
  { text: 'larch OR oak', says: 'one or the other' },
  { text: '/rivet(s|ing)/', says: 'a pattern' },
];
/** So many notes at first; the rest after a press. */
const MANY = 40;

/** The search over all notes: each with the lines on which the words are. */
@Component({
  selector: 'ox-notes-search',
  imports: [Button, FormsModule, FoundText, IconField, InputIcon, InputText, Menu, OxEmptyState, Tooltip],
  template: `
    <div class="panel-head">
      <h2 class="cut">Search</h2>
      <p-button size="small" severity="secondary" [text]="true" icon="pi pi-bookmark" ariaLabel="Bookmark this search" pTooltip="Bookmark this search" tooltipPosition="bottom" [disabled]="!finder.query().trim()" (onClick)="bookmarks.toggle({ kind: 'search', query: finder.query().trim() })" />
      <p-button size="small" severity="secondary" [text]="true" icon="pi pi-ellipsis-v" ariaLabel="More for the search" (onClick)="more.toggle($event)" />
      <p-menu #more [model]="orders()" [popup]="true" appendTo="body" />
    </div>
    <div class="ask">
      <p-iconfield>
        <p-inputicon styleClass="pi pi-search" />
        <input #field pInputText pSize="small" type="search" class="p-inputtext-fluid" placeholder="Words, tag: or path:" aria-label="Search in all notes" [ngModel]="finder.query()" (ngModelChange)="finder.query.set($event); many.set(first)" (change)="finder.remember()" (keydown.arrowdown)="down($event)" (keydown.escape)="empty($event)" />
      </p-iconfield>
    </div>
    <div class="scroll">
      @if (finder.query().trim()) {
        <p class="muted tiny said" role="status">{{ said() }}</p>
        @for (hit of shown(); track hit.file.id) {
          <section [attr.aria-label]="title(hit.file)">
            <div class="line head">
              @if (hit.lines.length) { <button type="button" class="fold focus" [attr.aria-expanded]="!folded().has(hit.file.id)" [attr.aria-label]="'Lines of ' + title(hit.file)" (click)="fold(hit.file.id)"><i class="pi pi-chevron-right" aria-hidden="true"></i></button> } @else { <span class="fold"></span> }
              <button type="button" class="plain focus file" (click)="desk.openFile(hit.file.id, whereOf($event), { line: hit.lines[0]?.line })"><i [class]="icon(hit.file)" aria-hidden="true"></i><span class="cut">{{ title(hit.file) }}</span></button>
              <span class="muted tiny number">{{ hit.count }}</span>
            </div>
            @if (!folded().has(hit.file.id)) {
              @for (line of lines(hit); track line.line) {
                <button type="button" class="plain focus found" (click)="desk.openFile(hit.file.id, whereOf($event), { line: line.line })"><ox-notes-found [line]="line" [room]="long() ? 600 : 130" /></button>
              }
              @if (hit.lines.length > 5 && !whole().has(hit.file.id)) { <button type="button" class="plain focus found muted" (click)="open(hit.file.id)">{{ hit.lines.length - 5 }} more</button> }
            }
          </section>
        } @empty { <ox-empty-state kind="no-results" title="Nothing found" text="Try fewer words, or one of the other ways to search." [showActionButton]="false" /> }
        @if (finder.hits().length > shown().length) { <p-button size="small" severity="secondary" [text]="true" [label]="'Show ' + (finder.hits().length - shown().length) + ' more'" (onClick)="many.set(many() + first)" /> }
      } @else {
        @if (finder.before().length) {
          <h3 class="muted">Asked before</h3>
          @for (query of finder.before(); track query) { <button type="button" class="plain focus way" (click)="use(query)"><i class="pi pi-history" aria-hidden="true"></i><span class="cut">{{ query }}</span></button> }
        }
        <h3 class="muted">Ways to search</h3>
        @for (way of ways; track way.text) { <button type="button" class="plain focus way" (click)="use(way.text)"><code>{{ way.text }}</code><span class="cut muted">{{ way.says }}</span></button> }
      }
    </div>
  `,
  styles: [LOOK, `
    :host { display: flex; flex-direction: column; min-height: 0; height: 100%; }
    .ask { padding: 0 0.75rem 0.5rem; }
    .scroll { flex: 1; min-height: 0; padding: 0 0.5rem 2rem; overflow: auto; }
    .said { padding: 0.125rem 0.5rem 0.5rem; }
    h3 { padding: 0.75rem 0.5rem 0.25rem; }
    .head { gap: 0.25rem; padding-inline-end: 0.5rem; border-radius: var(--p-content-border-radius); }
    .head:hover, .found:hover, .way:hover { background: var(--p-content-hover-background); }
    .fold { display: grid; flex: none; place-items: center; width: 1.5rem; height: 1.75rem; padding: 0; border: 0 none; border-radius: var(--p-content-border-radius); background: transparent; color: var(--p-text-muted-color); cursor: pointer; }
    .fold .pi { font-size: 0.6875rem; transition: transform var(--p-transition-duration); }
    .fold[aria-expanded=true] .pi { transform: rotate(90deg); }
    .file { display: flex; flex: 1; align-items: center; gap: 0.5rem; min-height: 1.875rem; font-weight: 500; }
    .file .pi { color: var(--p-text-muted-color); font-size: 0.875rem; }
    .found { margin-inline-start: 1.5rem; width: calc(100% - 1.5rem); padding: 0.25rem 0.5rem; border-radius: var(--p-content-border-radius); font-size: 0.8125rem; line-height: 1.5; color: var(--p-text-color); }
    section { margin-block-end: 0.375rem; }
    .way { display: flex; align-items: center; gap: 0.625rem; min-height: 1.875rem; padding: 0.1875rem 0.5rem; border-radius: var(--p-content-border-radius); font-size: 0.875rem; }
    .way .pi { color: var(--p-text-muted-color); font-size: 0.875rem; }
    code { flex: none; padding: 0.0625rem 0.375rem; border-radius: var(--p-border-radius-sm); background: var(--p-content-hover-background); font-size: 0.8125rem; }
    @media (prefers-reduced-motion: reduce) { .fold .pi { transition: none; } }
  `],
})
export class SearchPanel {
  protected readonly desk = inject(Desk);
  protected readonly finder = inject(Finder);
  protected readonly bookmarks = inject(Bookmarks);
  protected readonly ways = WAYS;
  protected readonly first = MANY;
  protected readonly whereOf = whereOf;
  protected readonly title = titleOf;
  protected readonly icon = iconOf;
  protected readonly many = signal(MANY);
  protected readonly long = signal(false);
  protected readonly folded = signal<ReadonlySet<string>>(new Set());
  /** Of these every line shows. */
  protected readonly whole = signal<ReadonlySet<string>>(new Set());
  protected readonly shown = computed(() => this.finder.hits().slice(0, this.many()));
  protected readonly said = computed(() => {
    const hits = this.finder.hits();
    return hits.length ? `${count(hits.reduce((sum, hit) => sum + hit.count, 0), 'time')} in ${count(hits.length, 'note')}` : '';
  });
  protected readonly orders = computed<MenuItem[]>(() => [
    { label: 'Order', items: SEARCH_ORDERS.map(({ value, label }) => ({ label, icon: this.finder.order() === value ? 'pi pi-check' : 'pi', command: () => this.finder.order.set(value) })) },
    { label: 'Results', items: [
      { label: 'Longer lines', icon: this.long() ? 'pi pi-check' : 'pi', command: () => this.long.update((on) => !on) },
      { label: 'Fold all', icon: 'pi pi-angle-double-up', command: () => this.folded.set(new Set(this.finder.hits().map(({ file }) => file.id))) },
      { label: 'Unfold all', icon: 'pi pi-angle-double-down', command: () => this.folded.set(new Set()) },
    ] },
  ]);
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');

  constructor() {
    effect(() => {
      if (this.finder.asked()) setTimeout(() => this.field().nativeElement.select(), 30);
    });
  }
  protected lines(hit: Hit): Hit['lines'] {
    return this.whole().has(hit.file.id) ? hit.lines : hit.lines.slice(0, 5);
  }
  protected fold(id: string): void {
    this.folded.update((all) => (all.has(id) ? new Set([...all].filter((own) => own !== id)) : new Set([...all, id])));
  }
  protected open(id: string): void {
    this.whole.update((all) => new Set([...all, id]));
  }
  protected use(query: string): void {
    this.finder.ask(query);
  }
  /** Escape empties the field first. */
  protected empty(event: Event): void {
    if (!this.finder.query()) return;
    event.stopPropagation();
    this.finder.query.set('');
  }
  /** From the field to the first note that was found. */
  protected down(event: Event): void {
    event.preventDefault();
    (event.target as Element).closest('ox-notes-search')?.querySelector<HTMLElement>('.scroll button')?.focus();
  }
}
