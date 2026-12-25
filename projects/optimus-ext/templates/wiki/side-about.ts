import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AutoComplete } from '@openng/optimus-ui/autocomplete';
import { Button } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { OxSparkline } from 'optimus-ext/sparkline';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { readsOf } from './data-talk';
import { Desk } from './desk';
import { LOOK } from './look';
import type { Doc } from './model';
import { Pages } from './pages';
import { PersonName, STATUSES } from './parts';
import { Shelf } from './shelf';
import { count, longDay, sum } from './words';

/** Everything about a page that is not on it: who looks after it, how far it is, its labels, how often it is read. */
@Component({
  selector: 'ox-wiki-side-about',
  imports: [AutoComplete, Button, FormsModule, OxSparkline, OxTimeAgo, PersonName, Select, ToggleSwitch],
  template: `
    @let own = doc();
    <dl>
      <div><dt id="about-owner">Looks after it</dt><dd>
        @if (writes()) {
          <p-select size="small" fluid appendTo="body" ariaLabelledBy="about-owner" optionLabel="name" optionValue="id" [options]="writers()" [ngModel]="own.owner" (ngModelChange)="shelf.give([own.id], $event)" />
        } @else { <ox-wiki-person small [id]="own.owner" /> }
      </dd></div>
      <div><dt id="about-status">How far</dt><dd>
        @if (writes()) { <p-select size="small" fluid showClear placeholder="Nothing" appendTo="body" ariaLabelledBy="about-status" optionLabel="name" optionValue="id" [options]="statuses" [ngModel]="own.status" (ngModelChange)="shelf.status([own.id], $event)" /> }
        @else { {{ status() }} }
      </dd></div>
      <div><dt id="about-labels">Labels</dt><dd>
        @if (writes()) { <p-autocomplete multiple fluid size="small" inputId="about-label" appendTo="body" ariaLabelledBy="about-labels" [typeahead]="true" [addOnBlur]="true" [addOnTab]="true" [suggestions]="found()" [ngModel]="own.labels" (ngModelChange)="shelf.relabel(own.id, $event ?? [])" (completeMethod)="look($event.query)" /> }
        @else { {{ own.labels.join(', ') || 'None' }} }
      </dd></div>
    </dl>
    <dl class="facts">
      <div><dt>Made</dt><dd [title]="day(own.made)"><ox-time-ago [at]="own.made" /></dd></div>
      <div><dt>Changed</dt><dd><ox-time-ago [at]="own.changed" /> by <ox-wiki-person bare first [id]="own.by" /></dd></div>
      <div><dt>Versions</dt><dd><p-button size="small" [link]="true" [label]="versions()" (onClick)="desk.page(own.id, { mode: 'history' })" /></dd></div>
      <div><dt>Followed by</dt><dd>{{ followers() }}</dd></div>
    </dl>
    <section>
      <h3>Read</h3>
      <p class="line"><strong class="number big">{{ total() }}</strong><span class="muted small">times in 30 days</span></p>
      <ox-sparkline [values]="reads()" label="How often the page was read on each of the last thirty days" />
    </section>
    @if (writes()) {
      <section class="stack tight">
        <label class="line"><p-toggleswitch [ngModel]="own.full" (ngModelChange)="pages.change(own.id, { full: $event })" /><span>Use the whole width</span></label>
        <label class="line"><p-toggleswitch [ngModel]="own.talk" (ngModelChange)="pages.change(own.id, { talk: $event })" /><span>People can comment</span></label>
      </section>
    }
  `,
  styles: [
    LOOK,
    `
      :host { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 1.5rem; }
      h3 { margin-bottom: 0.25rem; font-size: 0.875rem; }
      dl { display: grid; gap: 0.75rem; }
      dl > div { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.25rem; }
      dt { font-size: 0.875rem; font-weight: 500; }
      .facts { gap: 0.375rem; }
      .facts > div { grid-template-columns: 6rem minmax(0, 1fr); align-items: baseline; }
      .facts dt { color: var(--p-text-muted-color); font-weight: 400; }
      .facts p-button { --p-button-padding-x: 0; --p-button-padding-y: 0; --p-button-sm-padding-x: 0; --p-button-sm-padding-y: 0; }
      .big { font-size: 1.25rem; }
      ox-sparkline { display: block; height: 2.5rem; }
    `,
  ],
})
export class SideAbout {
  protected readonly desk = inject(Desk);
  protected readonly pages = inject(Pages);
  protected readonly shelf = inject(Shelf);
  readonly doc = input.required<Doc>();
  protected readonly statuses = [...STATUSES];
  protected readonly day = longDay;
  protected readonly found = signal<string[]>([]);
  protected readonly writes = computed(() => this.pages.may(this.doc(), 'write') && this.doc().state === 'live');
  protected readonly writers = computed(() => this.desk.people.filter(({ id }) => this.pages.may(this.doc(), 'write', id)).map(({ id, name }) => ({ id, name })));
  protected readonly status = computed(() => STATUSES.find(({ id }) => id === this.doc().status)?.name ?? 'Nothing');
  protected readonly versions = computed(() => count(this.pages.versionsOf(this.doc().id).length, 'version'));
  protected readonly followers = computed(() => count(Object.values(this.desk.followed()).filter((own) => own.includes(this.doc().id)).length, 'person', 'people'));
  protected readonly reads = computed(() => readsOf(this.doc().id));
  protected readonly total = computed(() => sum(this.reads()));

  /** The labels there are; a new one can just be typed. */
  protected look(words: string): void {
    const typed = words.trim().toLowerCase();
    const known = this.pages.labels().filter((own) => own.includes(typed) && !this.doc().labels.includes(own));
    this.found.set(typed && !known.includes(typed) ? [typed, ...known] : known);
  }
}
