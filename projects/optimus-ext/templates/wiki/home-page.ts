import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { richTextToPlain } from 'optimus-ext/rich-text';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { coverOf } from './covers';
import { Desk } from './desk';
import { EventList } from './event-list';
import { LOOK } from './look';
import type { Doc } from './model';
import { Pages } from './pages';
import { PageRef, PlaceLink, StatusTag, cut } from './parts';
import { TodoRow } from './todo-row';
import { longDay, today } from './words';
import { Writing } from './writing';

/** Where you begin: the pages you had open, what happened to those you follow, and what waits for you. */
@Component({
  selector: 'ox-wiki-home',
  imports: [Button, EventList, FormsModule, OxTimeAgo, PageRef, PlaceLink, SelectButton, StatusTag, TodoRow],
  template: `
    <section aria-labelledby="home-recent">
      <h2 class="sub" id="home-recent">Go on where you were</h2>
      <ul class="cards">
        @for (own of recent(); track own.id) {
          <li><a class="card" [oxPlace]="{ route: 'page', page: own.id }">
            <span class="top" [style.background-image]="own.cover ? 'url(&quot;' + coverOf(own.cover) + '&quot;)' : null"></span>
            <span class="icon" aria-hidden="true">{{ own.icon }}</span>
            <strong class="cut">{{ own.title }}</strong>
            <span class="muted small begin">{{ begin(own) }}</span>
            <span class="muted small cut">{{ pages.space(own.space).name }}, <ox-time-ago [at]="own.changed" /></span>
          </a></li>
        }
      </ul>
    </section>
    <div class="two">
      <section class="box" aria-labelledby="home-happened">
        <header><h2 class="sub grow" id="home-happened">What happened</h2><p-selectbutton size="small" ariaLabel="Which pages" [allowEmpty]="false" optionLabel="name" optionValue="id" [options]="ways" [ngModel]="way()" (ngModelChange)="way.set($event)" /></header>
        <ox-wiki-events class="in" [events]="happened()" none="Follow a page to hear when it changes." />
      </section>
      <div class="stack">
        <section class="box" aria-labelledby="home-tasks">
          <header><h2 class="sub grow" id="home-tasks">For you to do</h2>@if (pages.mine().length > 5) { <p-button size="small" [link]="true" label="All" (onClick)="desk.show('tasks')" /> }</header>
          <div class="in rows">@for (own of pages.mine().slice(0, 5); track own.page.id + own.at) { <ox-wiki-todo [todo]="own" /> } @empty { <p class="muted">Nothing left to do.</p> }</div>
        </section>
        @if (pages.unfinished().length) {
          <section class="box" aria-labelledby="home-drafts">
            <header><h2 class="sub grow" id="home-drafts">Not published yet</h2></header>
            <ul class="in rows">@for (own of pages.unfinished(); track own.id) { <li class="line"><a class="link line grow" [oxPlace]="{ route: 'page', page: own.id, mode: 'write' }"><span aria-hidden="true">{{ own.draft?.icon ?? own.icon }}</span><span class="cut strong">{{ own.draft?.title || own.title || 'Page without a name' }}</span></a><span class="muted small"><ox-time-ago [at]="own.draft?.at ?? own.changed" /></span><p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" [ariaLabel]="'Discard ' + own.title" title="Discard" (onClick)="discard(own)" /></li> }</ul>
          </section>
        }
        @if (late().length) {
          <section class="box" aria-labelledby="home-late">
            <header><h2 class="sub grow" id="home-late">Is this still right?</h2></header>
            <ul class="in rows">@for (own of late(); track own.id) { <li class="line"><ox-wiki-link class="row grow" [id]="own.id" /><span class="muted small">{{ own.checked ? 'until ' + day(own.checked.until) : '' }}</span><ox-wiki-status [status]="own.checked ? null : own.status" /></li> }</ul>
          </section>
        }
        <section class="box" aria-labelledby="home-spaces">
          <header><h2 class="sub grow" id="home-spaces">Spaces</h2>@if (desk.me().keeper) { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="New" (onClick)="desk.spacing.set('')" /> }</header>
          <ul class="in rows">@for (own of pages.mySpaces(); track own.id) { <li><a class="link line space" [oxPlace]="{ route: 'space', space: own.id }"><span class="big" aria-hidden="true">{{ own.icon }}</span><span class="grow"><span class="strong">{{ own.name }}</span>@if (own.open === null) { <i class="pi pi-lock small muted" aria-label="Closed"></i> }<span class="muted small text">{{ own.text }}</span></span></a></li> }</ul>
        </section>
      </div>
    </div>
  `,
  styles: [
    LOOK,
    `
      :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.5rem; max-width: 80rem; margin-inline: auto; }
      .cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr)); gap: 1rem; margin-top: 0.75rem; }
      .card { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; box-sizing: border-box; height: 100%; padding: 0 1rem 0.875rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); color: inherit; text-decoration: none; overflow: clip; }
      .card:hover { background: var(--p-content-hover-background); }
      .card:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
      .top { height: 3.5rem; margin-inline: -1rem; background: var(--p-content-hover-background) center / cover; }
      .card .icon { margin-top: -1rem; font-size: 1.75rem; line-height: 1.25; }
      .card strong { margin-top: 0.25rem; font-weight: 600; }
      .begin { display: -webkit-box; min-height: 2.5em; margin-block: 0.125rem 0.5rem; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; }
      .two { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); align-items: start; gap: 1.5rem; }
      .box { container-type: inline-size; }
      .in { display: block; padding: 0.5rem 1rem; }
      .rows > * + * { border-top: 1px solid var(--p-content-border-color); }
      .rows > li { min-height: 2.75rem; }
      .rows > p { padding-block: 0.625rem; }
      .space { min-height: 3.25rem; gap: 0.75rem; }
      .big { font-size: 1.375rem; }
      .text { display: block; }
      li.line { gap: 0.75rem; }
      @container (max-width: 56rem) { .two { grid-template-columns: minmax(0, 1fr); } }
      @container (max-width: 34rem) { .cards { grid-template-columns: none; grid-auto-columns: 14rem; grid-auto-flow: column; margin-inline: -1rem; padding: 2px 1rem 0.5rem; overflow-x: auto; } }
    `,
  ],
})
export class HomePage {
  protected readonly desk = inject(Desk);
  protected readonly pages = inject(Pages);
  private readonly writing = inject(Writing);
  protected readonly coverOf = coverOf;
  protected readonly day = longDay;
  protected readonly ways = [{ id: 'mine', name: 'You follow' }, { id: 'all', name: 'Everything' }];
  protected readonly way = signal('mine');
  protected readonly recent = computed(() => this.desk.opened().map((id) => this.pages.doc(id)).filter((own): own is Doc => own?.state === 'live' && this.pages.may(own)).slice(0, 5));
  protected readonly happened = computed(() => this.pages.happened().filter(({ page, by }) => this.way() === 'all' || (by !== this.desk.viewer() && this.desk.follows().includes(page))).slice(0, 12));
  /** Your pages that nobody checked in time, or that wait for a look. */
  protected readonly late = computed(() => this.pages.live().filter(({ owner, checked, status }) => owner === this.desk.viewer() && ((checked && checked.until < today()) || status === 'look')));

  protected begin(doc: Doc): string {
    return cut(richTextToPlain(doc.html).replace(/\n/g, ' '), 90);
  }
  protected discard(doc: Doc): void {
    const place = this.desk.place();
    this.writing.discard(doc);
    this.desk.place.set(place);
  }
}
