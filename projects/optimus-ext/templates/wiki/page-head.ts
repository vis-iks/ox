import { Component, booleanAttribute, computed, inject, input } from '@angular/core';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { coverOf } from './covers';
import { Desk } from './desk';
import { minutes } from './html';
import { LOOK } from './look';
import type { Doc } from './model';
import { Pages } from './pages';
import { PersonName, PlaceLink, StatusTag } from './parts';
import { Shelf } from './shelf';
import { firstName, listed, longDay, today } from './words';

/** The top of a page: its picture, title, who wrote it and when, how far it is, and its labels. */
@Component({
  selector: 'ox-wiki-page-head',
  imports: [OxTimeAgo, PersonName, PlaceLink, StatusTag, Tooltip],
  template: `
    @let own = doc();
    @if (cover(); as src) { <img [src]="src" alt="" /> }
    <h1 [class.first]="cover()"><span class="icon" aria-hidden="true">{{ own.icon }}</span><span>{{ own.title || 'Page without a name' }}</span></h1>
    <div class="by">
      <span class="line"><ox-wiki-person small [id]="own.by" /><span class="muted"><ox-time-ago [at]="own.changed" /></span></span>
      <span class="muted">{{ time() }}</span>
      <ox-wiki-status [status]="own.status" />
      @if (right()) { <span class="line good" [pTooltip]="right()" tooltipPosition="bottom" tabindex="0"><i class="pi pi-verified" aria-hidden="true"></i>Checked</span> }
      @if (closed(); as why) { <button type="button" class="line closed" [title]="why" (click)="desk.sharing.set(own.id)"><i class="pi pi-lock" aria-hidden="true"></i>{{ own.only.read ? 'Only for some' : 'Some can write' }}</button> }
      @for (label of own.labels; track label) { <a class="label" [oxPlace]="{ route: 'search', words: 'label:' + quoted(label) }">{{ label }}</a> }
    </div>
  `,
  styles: [
    LOOK,
    `
      :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.75rem; }
      img { width: 100%; height: clamp(6rem, 18cqi, 10.5rem); border-radius: var(--p-content-border-radius); object-fit: cover; }
      h1 { display: flex; align-items: baseline; gap: 0.75rem; margin: 0.25rem 0 0; font-size: 1.875rem; font-weight: 700; line-height: 1.25; overflow-wrap: anywhere; }
      .icon { flex: none; font-size: 0.9em; }
      .first .icon { position: relative; align-self: end; display: grid; place-items: center; width: 4.25rem; height: 4.25rem; margin-top: -2.75rem; border-radius: var(--p-border-radius-xl); background: var(--p-content-background); font-size: 2.5rem; line-height: 1; }
      .first { align-items: center; }
      .by { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 1rem; font-size: 0.875rem; }
      .line { gap: 0.375rem; }
      .good i { color: var(--p-green-500); }
      .closed { padding: 0; border: 0; background: none; color: var(--p-text-muted-color); font: inherit; cursor: pointer; }
      .closed:hover { color: var(--p-text-color); }
      :is(.closed, .good, .label):focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; border-radius: var(--p-border-radius-sm); }
      .label { padding: 0 0.5rem; border: 1px solid var(--p-content-border-color); border-radius: 1rem; color: var(--p-text-muted-color); text-decoration: none; white-space: nowrap; }
      .label:hover { background: var(--p-content-hover-background); color: var(--p-content-hover-color); }
      .label + .label { margin-inline-start: -0.625rem; }
    `,
  ],
})
export class PageHead {
  protected readonly desk = inject(Desk);
  protected readonly pages = inject(Pages);
  protected readonly shelf = inject(Shelf);
  readonly doc = input.required<Doc>();
  readonly plain = input(false, { transform: booleanAttribute });
  protected readonly cover = computed(() => (this.plain() ? null : coverOf(this.doc().cover)));
  protected readonly time = computed(() => `${minutes(this.doc().html)} min to read`);
  protected readonly right = computed(() => {
    const { checked } = this.doc();
    return checked && checked.until >= today() ? `${firstName(this.desk.person(checked.by).name)} checked it on ${longDay(checked.at)}. That counts until ${longDay(checked.until)}.` : '';
  });
  protected readonly closed = computed(() => {
    const { read, write } = this.doc().only;
    const names = (ids: readonly string[]) => listed(ids.map((id) => firstName(this.desk.person(id).name)));
    return read ? `Only ${names(read)} can read this page` : write ? `Only ${names(write)} can change this page` : '';
  });
  protected quoted(label: string): string {
    return label.includes(' ') ? `"${label}"` : label;
  }
}
