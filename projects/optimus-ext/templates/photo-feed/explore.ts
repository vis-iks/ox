import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OX_ROW_LIST_IMPORTS } from 'optimus-ext/row-list';
import { PhotoAvatar } from './person';
import { PhotoStore, tagsOf } from './store';
import { type Post, short } from './types';

/** Photos as tiles; on Explore some are large. */
@Component({
  selector: 'ox-photo-tiles',
  template: `
    @for (post of posts(); track post.id; let i = $index) {
      <button type="button" [class.large]="mixed() && i % 10 === 2" [attr.aria-label]="post.pictures[0].alt + ', by ' + store.person(post.by).name" (click)="store.openId.set(post.id)">
        <img [src]="post.pictures[0].src" alt="" loading="lazy" [style.filter]="post.pictures[0].filter || null" />
        @if (post.reel) {<i class="pi pi-video kind" aria-hidden="true"></i>} @else if (post.pictures.length > 1) {<i class="pi pi-clone kind" aria-hidden="true"></i>}
        <span aria-hidden="true"><b><i class="pi pi-heart-fill"></i> {{ short(post.likes) }}</b><b><i class="pi pi-comment"></i> {{ post.comments.length }}</b></span>
      </button>
    }
  `,
  styles: `
    :host { display: grid; grid-auto-flow: dense; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.25rem; width: 100%; }
    button { position: relative; min-width: 0; padding: 0; overflow: hidden; border: 0; background: none; font: inherit; aspect-ratio: 1; cursor: pointer; }
    .large { grid-area: span 2 / span 2; }
    img { display: block; width: 100%; height: 100%; object-fit: cover; }
    .kind { position: absolute; top: 0.625rem; right: 0.625rem; color: #fff; filter: drop-shadow(0 0 3px rgb(0 0 0 / 0.6)); }
    span { position: absolute; inset: 0; display: flex; gap: 1.25rem; align-items: center; justify-content: center; background: var(--p-mask-background); color: #fff; opacity: 0; transition: opacity var(--p-transition-duration); }
    button:is(:hover, :focus-visible) span { opacity: 1; }
    button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; z-index: 1; }
    @media (hover: none) { span { display: none; } }
  `,
})
export class PhotoTiles {
  protected readonly store = inject(PhotoStore);
  readonly posts = input.required<readonly Post[]>();
  readonly mixed = input(false);
  protected readonly short = short;
}

/** Search people, tags and places, and photos of people you do not follow. */
@Component({
  selector: 'ox-photo-explore',
  imports: [Button, FormsModule, IconField, InputIcon, InputText, OX_ROW_LIST_IMPORTS, OxEmptyState, PhotoAvatar, PhotoTiles],
  template: `
    <div class="search">
      <p-iconfield><p-inputicon styleClass="pi pi-search" /><input pInputText type="text" role="searchbox" [fluid]="true" placeholder="Search people, tags and places" aria-label="Search" autocomplete="off" [(ngModel)]="text" (focus)="busy.set(true)" /></p-iconfield>
      @if (busy()) {<p-button severity="secondary" [text]="true" label="Cancel" (onClick)="stop()" />}
    </div>
    @if (busy()) {
      @if (!text().trim() && recent().length) {
        <div class="head"><h2>Looked for before</h2><p-button size="small" [text]="true" severity="secondary" label="Clear" (onClick)="recent.set([])" /></div>
      }
      <ul oxRowList>
        @for (one of results(); track one.id) {
          <li>
            <button type="button" oxRow [name]="one.name" [meta]="one.detail" (click)="pick(one)">
              @if (one.kind === 'person') {<ox-photo-avatar oxRowStart [who]="one.key" inert />} @else {<span oxRowStart class="mark"><i [class]="one.kind === 'tag' ? 'pi pi-hashtag' : 'pi pi-map-marker'" aria-hidden="true"></i></span>}
            </button>
          </li>
        }
      </ul>
      @if (text().trim() && !results().length) {<ox-empty-state compact icon="pi pi-search" title="Nothing found" text="Try another name or tag." />}
    } @else {
      <div class="tags">@for (tag of store.tags().slice(0, 8); track tag.tag) {<p-button size="small" severity="secondary" [rounded]="true" [label]="'#' + tag.tag" (onClick)="store.go('tag', tag.tag)" />}</div>
      <ox-photo-tiles [posts]="posts()" [mixed]="true" />
    }
  `,
  styles: `
    :host { display: grid; gap: 1rem; max-width: 58rem; margin: 0 auto; padding: 1.25rem; }
    .search { display: flex; gap: 0.5rem; width: min(32rem, 100%); margin: 0 auto; }
    p-iconfield { flex: 1; }
    .head { display: flex; align-items: center; justify-content: space-between; }
    h2 { margin: 0; font-size: 1rem; font-weight: 600; }
    ul { width: min(32rem, 100%); margin: 0 auto; }
    .head { width: min(32rem, 100%); margin: 0 auto; }
    .mark { display: grid; place-items: center; width: 2rem; height: 2rem; border-radius: 50%; background: var(--p-content-hover-background); color: var(--p-text-muted-color); }
    .tags { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.5rem; }
    @media (max-width: 40rem) { :host { padding: 0.75rem 0; } .search, .head, ul { padding-inline: 1rem; box-sizing: border-box; } .tags { flex-wrap: nowrap; justify-content: start; overflow-x: auto; padding-inline: 1rem; scrollbar-width: none; } .tags p-button { flex: none; } }
  `,
})
export class PhotoExplore {
  protected readonly store = inject(PhotoStore);
  protected readonly text = signal('');
  protected readonly busy = signal(false);
  protected readonly recent = signal<readonly string[]>(['person/mei', 'tag/harbour']);
  /** What you do not follow first, then the rest, by likes. */
  protected readonly posts = computed(() => this.store.visible().filter((post) => post.by !== this.store.me).sort((a, b) => Number(this.store.following().includes(a.by)) - Number(this.store.following().includes(b.by)) || b.likes - a.likes));
  private readonly all = computed(() => [
    ...this.store.people().filter((person) => person.id !== this.store.me).map((person) => ({ id: `person/${person.id}`, kind: 'person', key: person.id, name: person.name, detail: `${person.handle}, ${short(person.followers)} followers` })),
    ...this.store.tags().map(({ tag, count }) => ({ id: `tag/${tag}`, kind: 'tag', key: tag, name: `#${tag}`, detail: `${count} ${count === 1 ? 'photo' : 'photos'}` })),
    ...this.store.places().map(({ name, count }) => ({ id: `place/${name}`, kind: 'place', key: name, name, detail: `${count} ${count === 1 ? 'photo' : 'photos'}` })),
  ]);
  protected readonly results = computed(() => {
    const text = this.text().trim().toLowerCase().replace(/^[@#]/, '');
    if (!text) return this.recent().flatMap((id) => this.all().find((one) => one.id === id) ?? []);
    return this.all().filter((one) => `${one.name} ${one.detail}`.toLowerCase().includes(text)).slice(0, 12);
  });

  protected pick(one: { readonly id: string; readonly kind: string; readonly key: string }): void {
    this.recent.update((ids) => [one.id, ...ids.filter((id) => id !== one.id)].slice(0, 6));
    if (one.kind === 'person') this.store.visit(one.key);
    else this.store.go(one.kind as 'tag' | 'place', one.key);
  }

  protected stop(): void {
    this.busy.set(false);
    this.text.set('');
  }
}

/** All photos with a tag, or from a place. */
@Component({
  selector: 'ox-photo-topic',
  imports: [OxEmptyState, PhotoTiles],
  template: `
    <h1><i [class]="store.place().page === 'tag' ? 'pi pi-hashtag' : 'pi pi-map-marker'" aria-hidden="true"></i>{{ store.place().id }}</h1>
    <span class="muted">{{ posts().length }} {{ posts().length === 1 ? 'photo' : 'photos' }}</span>
    @if (posts().length) {<ox-photo-tiles [posts]="posts()" />} @else {<ox-empty-state icon="pi pi-images" title="No photos yet" text="Be the first." />}
  `,
  styles: `
    :host { display: grid; gap: 0.25rem; max-width: 58rem; margin: 0 auto; padding: 1.25rem; }
    h1 { display: flex; align-items: center; gap: 0.5rem; margin: 0; font-size: 1.375rem; font-weight: 600; }
    h1 i { color: var(--p-text-muted-color); font-size: 1.125rem; }
    .muted { margin-bottom: 1rem; color: var(--p-text-muted-color); font-size: 0.875rem; }
  `,
})
export class PhotoTopic {
  protected readonly store = inject(PhotoStore);
  protected readonly posts = computed(() => {
    const { page, id } = this.store.place();
    return this.store.visible().filter((post) => (page === 'tag' ? tagsOf(post).includes(id!) : post.place === id));
  });
}
