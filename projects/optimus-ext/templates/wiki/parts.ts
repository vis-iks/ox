import { Component, Directive, booleanAttribute, computed, inject, input } from '@angular/core';
import { Tag } from '@openng/optimus-ui/tag';
import { OxHoverCard } from 'optimus-ext/hover-card';
import { OxPersonAvatar, type PersonAvatarSize } from 'optimus-ext/person-avatar';
import { richTextToPlain } from 'optimus-ext/rich-text';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { coverOf } from './covers';
import { Desk } from './desk';
import type { Place, StatusId } from './model';
import { Pages } from './pages';

/** The address of a place: with a router this is your `routerLink`. */
export const hrefOf = ({ route, page, mode, space, tab, words }: Place): string => `#/${[route, page ?? space, mode ?? tab].filter(Boolean).join('/')}${words ? `?words=${encodeURIComponent(words)}` : ''}`;

/** A link to another place in the app. With Shift a page opens beside the one you read. */
@Directive({ selector: 'a[oxPlace]', host: { '[attr.href]': 'href()', '(click)': 'go($event)' } })
export class PlaceLink {
  private readonly desk = inject(Desk);
  readonly oxPlace = input.required<Place>();
  protected readonly href = computed(() => hrefOf(this.oxPlace()));

  protected go(event: MouseEvent): void {
    if (event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    const { page, mode } = this.oxPlace();
    if (event.shiftKey && page && !mode && this.desk.place().route === 'page') this.desk.beside(page);
    else this.desk.go(this.oxPlace());
  }
}

/** Somebody who writes here. */
@Component({
  selector: 'ox-wiki-face',
  imports: [OxPersonAvatar],
  template: `<ox-person-avatar decorative [name]="name()" [size]="size()" />`,
  styles: `:host { display: inline-flex; flex: none; }`,
})
export class Face {
  private readonly desk = inject(Desk);
  readonly id = input.required<string>();
  readonly size = input<PersonAvatarSize>('normal');
  protected readonly name = computed(() => this.desk.person(this.id()).name);
}

/** Who somebody is, and what they wrote last. */
@Component({
  selector: 'ox-wiki-person-card',
  imports: [Face, OxTimeAgo, PlaceLink],
  template: `
    <div class="who"><ox-wiki-face size="large" [id]="id()" /><div><strong>{{ own().name }}</strong><span>{{ own().role }}</span></div></div>
    @if (wrote().length) {
      <ul>@for (page of wrote(); track page.id) { <li><a [oxPlace]="{ route: 'page', page: page.id }"><span aria-hidden="true">{{ page.icon }}</span><span class="title">{{ page.title }}</span></a><ox-time-ago [at]="page.changed" /></li> }</ul>
    }
  `,
  styles: `
    :host { display: grid; gap: 0.75rem; min-width: min(17rem, 80vw); }
    .who { display: flex; align-items: center; gap: 0.75rem; }
    .who div { display: grid; }
    .who span, ox-time-ago { color: var(--p-text-muted-color); font-size: 0.875rem; }
    ul { display: grid; gap: 0.375rem; margin: 0; padding: 0.75rem 0 0; border-top: 1px solid var(--p-content-border-color); list-style: none; }
    li, a { display: flex; align-items: center; gap: 0.5rem; min-width: 0; }
    a { flex: 1; color: inherit; text-decoration: none; }
    a:hover .title { color: var(--p-primary-color); text-decoration: underline; text-underline-offset: 0.2em; }
    .title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  `,
})
export class PersonCard {
  private readonly desk = inject(Desk);
  private readonly pages = inject(Pages);
  readonly id = input.required<string>();
  protected readonly own = computed(() => this.desk.person(this.id()));
  protected readonly wrote = computed(() => this.pages.latest(null, Infinity).filter(({ by }) => by === this.id()).slice(0, 3));
}

/** Somebody's name; rest on it for a card. */
@Component({
  selector: 'ox-wiki-person',
  imports: [Face, OxHoverCard, PersonCard],
  template: `
    <span class="who" [oxHoverCard]="card">
      @if (!bare()) { <ox-wiki-face [size]="small() ? 'small' : 'normal'" [id]="id()" /> }
      @if (mute()) { <span class="hidden">{{ own().name }}</span> } @else { <span class="name">{{ first() ? own().name.split(' ')[0] : own().name }}</span> }
    </span>
    <ng-template #card><ox-wiki-person-card [id]="id()" /></ng-template>
  `,
  styles: `
    :host { display: inline-flex; min-width: 0; max-width: 100%; vertical-align: middle; }
    .who { display: inline-flex; align-items: center; gap: 0.5rem; min-width: 0; }
    .name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 500; }
    .hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    /* Without letters it is a word in a sentence. */
    :host(.bare), :host(.bare) :is(.who, .name) { display: inline; vertical-align: baseline; white-space: normal; }
  `,
  host: { '[class.bare]': 'bare()' },
})
export class PersonName {
  private readonly desk = inject(Desk);
  readonly id = input.required<string>();
  readonly small = input(false, { transform: booleanAttribute });
  readonly bare = input(false, { transform: booleanAttribute });
  /** Only the letters; the name is for a screen reader. */
  readonly mute = input(false, { transform: booleanAttribute });
  readonly first = input(false, { transform: booleanAttribute });
  protected readonly own = computed(() => this.desk.person(this.id()));
}

type Severity = 'secondary' | 'info' | 'warn' | 'success';
export const STATUSES: readonly { readonly id: StatusId; readonly name: string; readonly severity: Severity }[] = [
  { id: 'rough', name: 'Rough', severity: 'secondary' },
  { id: 'busy', name: 'Being written', severity: 'info' },
  { id: 'look', name: 'To look at', severity: 'warn' },
  { id: 'ready', name: 'Ready', severity: 'success' },
];
/** How far a page is. */
@Component({ selector: 'ox-wiki-status', imports: [Tag], template: `@if (own(); as own) { <p-tag [value]="own.name" [severity]="own.severity" /> }`, styles: `:host { display: inline-flex; white-space: nowrap; --p-tag-font-weight: 500; --p-tag-font-size: 0.8125rem; }` })
export class StatusTag {
  readonly status = input.required<StatusId | null>();
  protected readonly own = computed(() => STATUSES.find(({ id }) => id === this.status()));
}

/** What a page is about, without opening it. */
@Component({
  selector: 'ox-wiki-page-card',
  imports: [OxTimeAgo, StatusTag],
  template: `
    @if (doc(); as doc) {
      @if (cover(); as src) { <img [src]="src" alt="" /> }
      <strong><span aria-hidden="true">{{ doc.icon }}</span> {{ doc.title }}</strong>
      <p>{{ begin() }}</p>
      <span class="under"><span>{{ who() }}, <ox-time-ago [at]="doc.changed" /></span><ox-wiki-status [status]="doc.status" /></span>
    }
  `,
  styles: `
    :host { display: grid; gap: 0.5rem; width: min(19rem, 80vw); }
    img { width: 100%; height: 4.5rem; border-radius: var(--p-border-radius-sm); object-fit: cover; }
    p { margin: 0; color: var(--p-text-muted-color); font-size: 0.875rem; overflow-wrap: anywhere; }
    .under { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; font-size: 0.875rem; }
  `,
})
export class PageCard {
  private readonly desk = inject(Desk);
  private readonly pages = inject(Pages);
  readonly id = input.required<string>();
  protected readonly doc = computed(() => this.pages.doc(this.id()));
  protected readonly cover = computed(() => coverOf(this.doc()?.cover ?? null));
  protected readonly who = computed(() => this.desk.person(this.doc()!.by).name);
  protected readonly begin = computed(() => cut(richTextToPlain(this.doc()!.html).replace(/\n/g, ' '), 170));
}
export const cut = (text: string, most: number): string => (text.length <= most ? text : `${text.slice(0, text.lastIndexOf(' ', most))}…`);

/** A link to a page with its icon and the title it has now; rest on it to see what is on it. A page that you may not read says so. */
@Component({
  selector: 'ox-wiki-link',
  imports: [OxHoverCard, PageCard, PlaceLink],
  template: `
    @if (doc(); as doc) {
      <a [oxPlace]="{ route: 'page', page: id() }" [oxHoverCard]="card"><span class="icon extra" aria-hidden="true">{{ doc.icon }}</span><span class="title">{{ doc.title || 'Page without a name' }}</span></a>
      <ng-template #card><ox-wiki-page-card [id]="id()" /></ng-template>
    } @else { <span class="lost" title="It is deleted, or not for you"><i class="pi pi-lock extra" aria-hidden="true"></i>A page you cannot open</span> }
  `,
  styles: `
    /* Inside a text the links of that text would win. */
    :host a:is(a, .none) { border-radius: var(--p-border-radius-sm); color: inherit; font-weight: 500; text-decoration: none; }
    .title { text-decoration: underline; text-decoration-color: color-mix(in srgb, currentColor, transparent 65%); text-underline-offset: 0.2em; }
    a:hover .title { color: var(--p-primary-color); text-decoration-color: currentColor; }
    .icon { margin-inline-end: 0.25em; }
    .lost { color: var(--p-text-muted-color); }
    .lost i { margin-inline-end: 0.25em; font-size: 0.875em; }
    /* In a list the title is cut, in a text it is a word. */
    :host(.row) { display: block; min-width: 0; }
    :host(.row) a { display: flex; align-items: center; gap: 0.5rem; min-width: 0; }
    :host(.row) .title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-decoration-color: transparent; }
    :host(.row) .icon { flex: none; width: 1.25rem; margin: 0; text-align: center; }
    :host(.row) a:hover .title { text-decoration-color: currentColor; }
  `,
})
export class PageRef {
  private readonly pages = inject(Pages);
  readonly id = input.required<string>();
  protected readonly doc = computed(() => {
    const own = this.pages.doc(this.id());
    return own && own.state !== 'gone' && this.pages.may(own) ? own : null;
  });
}
