import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { OxKpi } from 'optimus-ext/kpi';
import { OxSparkline } from 'optimus-ext/sparkline';
import { SEARCHES, readsOf } from './data-talk';
import { Desk } from './desk';
import { LOOK } from './look';
import type { Doc } from './model';
import { Pages } from './pages';
import { PageRef, PersonName } from './parts';
import { Shelf } from './shelf';
import { count, daysAgo, groupBy, longDay, since, sum, today } from './words';

/** How the wiki is doing: what is read, what grows old, what people look for and do not find. */
@Component({
  selector: 'ox-wiki-reports',
  imports: [Button, FormsModule, OxKpi, OxSparkline, PageRef, PersonName, Select],
  template: `
    <p-select class="where" size="small" ariaLabel="Which space" optionLabel="name" optionValue="id" [options]="spaces()" [ngModel]="space()" (ngModelChange)="space.set($event)" />
    <div class="numbers">
      <ox-kpi label="Pages" [value]="'' + docs().length" [note]="fresh() + ' new in 90 days'" />
      <ox-kpi label="Read in 30 days" [value]="number(reads())" note="All pages together" [trend]="perDay()" />
      <ox-kpi label="Changed in 30 days" [value]="share() + '%'" [note]="count(changed(), 'page')" />
      <ox-kpi label="Not checked in time" [value]="'' + late().length" [note]="late().length ? 'Ask who looks after them' : 'Everything is up to date'" />
    </div>
    <div class="two">
      <div class="stack">
        <section class="box" aria-labelledby="report-read">
          <header><h2 class="sub" id="report-read">Read the most</h2></header>
          <ul>@for (own of most(); track own.doc.id) { <li><ox-wiki-link class="row grow" [id]="own.doc.id" /><ox-sparkline class="spark" [values]="own.reads" [label]="own.doc.title + ', reads per day'" /><span class="number many">{{ number(own.total) }}</span></li> }</ul>
        </section>
        <section class="box" aria-labelledby="report-late">
          <header><div><h2 class="sub" id="report-late">Is it still right?</h2><p class="muted small">Not checked in time, or not changed for more than a year.</p></div></header>
          <ul>@for (own of old(); track own.id) { <li><ox-wiki-link class="row grow" [id]="own.id" /><span class="muted small when">{{ age(own) }}</span>@if (own.owner === desk.viewer()) { <p-button size="small" severity="secondary" [outlined]="true" label="Still right" [ariaLabel]="own.title + ' is still right'" (onClick)="shelf.check(own, 365)" /> } @else { <p-button size="small" severity="secondary" [text]="true" [label]="'Ask ' + first(own.owner)" (onClick)="shelf.ask(own, own.owner, 'Is it still right?')" /> }</li> } @empty { <li class="muted">Everything was looked at.</li> }</ul>
        </section>
        <section class="box" aria-labelledby="report-alone">
          <header><div><h2 class="sub" id="report-alone">Hard to find</h2><p class="muted small">No other page links to these, and they have no label.</p></div></header>
          <ul>@for (own of alone(); track own.id) { <li><ox-wiki-link class="row grow" [id]="own.id" /><span class="muted small">{{ total(own) }} reads</span></li> } @empty { <li class="muted">Every page has a way to it.</li> }</ul>
        </section>
      </div>
      <div class="stack">
        <section class="box" aria-labelledby="report-lost">
          <header><div><h2 class="sub" id="report-lost">Looked for and not found</h2><p class="muted small">Each is a page that somebody misses.</p></div></header>
          <ul>@for (own of lost; track own.words) { <li><span class="grow strong">{{ own.words }}</span><span class="muted small">{{ own.times }} times</span>@if (pages.writable().length) { <p-button size="small" severity="secondary" [outlined]="true" label="Write it" [ariaLabel]="'Write a page about ' + own.words" (onClick)="write(own.words)" /> }</li> }</ul>
        </section>
        <section class="box" aria-labelledby="report-who">
          <header><div><h2 class="sub" id="report-who">Who writes</h2><p class="muted small">Versions published, all time.</p></div></header>
          <ul>@for (own of writers(); track own.id) { <li><ox-wiki-person class="grow" small [id]="own.id" /><span class="bar" aria-hidden="true"><span [style.width.%]="(own.many / writers()[0].many) * 100"></span></span><span class="number many">{{ own.many }}</span></li> }</ul>
        </section>
      </div>
    </div>
  `,
  styles: [
    LOOK,
    `
      :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.25rem; max-width: 80rem; margin-inline: auto; }
      .where { justify-self: start; }
      .numbers { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(13rem, 45%), 1fr)); gap: 1rem; }
      .two { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(26rem, 100%), 1fr)); align-items: start; gap: 1.25rem; }
      .stack { gap: 1.25rem; }
      ul { padding: 0.25rem 1rem; }
      li { display: flex; align-items: center; gap: 0.75rem; min-height: 2.75rem; }
      li + li { border-top: 1px solid var(--p-content-border-color); }
      .spark { width: 6rem; height: 1.5rem; }
      .many { min-width: 2.5rem; text-align: end; }
      .bar { width: 8rem; height: 0.375rem; border-radius: 1rem; background: var(--p-content-border-color); overflow: clip; }
      .bar span { display: block; height: 100%; background: var(--p-primary-color); }
      .when { white-space: nowrap; }
    `,
  ],
})
export class ReportsPage {
  protected readonly desk = inject(Desk);
  protected readonly pages = inject(Pages);
  protected readonly shelf = inject(Shelf);
  protected readonly count = count;
  protected readonly lost = SEARCHES.filter(({ found }) => !found);
  protected readonly space = signal('');
  protected readonly spaces = computed(() => [{ id: '', name: 'All spaces' }, ...this.pages.mySpaces().map(({ id, name }) => ({ id, name }))]);
  protected readonly docs = computed(() => this.pages.live().filter(({ space }) => !this.space() || space === this.space()));
  protected readonly fresh = computed(() => this.docs().filter(({ made }) => made >= daysAgo(90)).length);
  protected readonly changed = computed(() => this.docs().filter(({ changed }) => changed >= daysAgo(30)).length);
  protected readonly share = computed(() => Math.round((this.changed() / Math.max(this.docs().length, 1)) * 100));
  protected readonly late = computed(() => this.docs().filter(({ checked }) => checked && checked.until < today()));
  protected readonly old = computed(() => [...this.late(), ...this.docs().filter(({ checked, changed }) => !checked && changed < daysAgo(365))]);
  protected readonly perDay = computed(() => Array.from({ length: 30 }, (_, at) => sum(this.docs().map(({ id }) => readsOf(id)[at]))));
  protected readonly reads = computed(() => sum(this.perDay()));
  protected readonly most = computed(() => this.docs().map((doc) => ({ doc, reads: readsOf(doc.id), total: this.total(doc) })).sort((a, b) => b.total - a.total).slice(0, 6));
  protected readonly alone = computed(() => this.docs().filter((own) => !own.labels.length && own.id !== this.pages.space(own.space).front && !this.pages.linking(own.id).length).slice(0, 6));
  protected readonly writers = computed(() => {
    const ids = new Set(this.docs().map(({ id }) => id));
    return groupBy(this.pages.versions().filter(({ page }) => ids.has(page)), ({ by }) => by).map(([id, all]) => ({ id, many: all.length })).sort((a, b) => b.many - a.many).slice(0, 6);
  });

  protected number(value: number): string {
    return new Intl.NumberFormat('en').format(value);
  }
  protected total(doc: Doc): number {
    return sum(readsOf(doc.id));
  }
  protected first(id: string): string {
    return this.desk.person(id).name.split(' ')[0];
  }
  protected age({ checked, changed }: Doc): string {
    return checked ? `until ${longDay(checked.until)}` : `changed ${since(changed)}`;
  }
  protected write(words: string): void {
    this.desk.making.set({ title: words[0].toUpperCase() + words.slice(1) });
  }
}
