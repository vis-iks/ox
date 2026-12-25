import { Component, computed, inject, linkedSignal } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Button } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { injectScreen } from 'optimus-ext/app-shell';
import { OxInlineEdit } from 'optimus-ext/inline-edit';
import { Arrange } from './arrange';
import { Albums } from './albums';
import { Desk } from './desk';
import { PhotoGrid } from './grid';
import { LOOK } from './look';
import type { Album } from './model';
import { Nothing } from './nothing';
import { Face, Picture } from './parts';
import { People } from './people';
import { Talk } from './talk';
import { Uploads } from './uploads';
import { between, count, listed, longDay } from './words';

/** One album, as it reads: a cover, words, the photos in chapters, and what others say about it. */
@Component({
  selector: 'ox-photos-album',
  imports: [Arrange, Button, Face, Menu, Nothing, OxInlineEdit, PhotoGrid, Picture, Talk],
  template: `
    @if (album(); as own) {
      <header>
        @if (cover(); as photo) { <ox-photos-picture class="cover" [photo]="photo" /> }
        <div class="words">
          <h2>@if (mine()) { <ox-inline-edit ariaLabel="Name of the album" [value]="own.name" (onCommit)="rename('' + $event)" /> } @else { {{ own.name }} }</h2>
          @if (mine()) { <p><ox-inline-edit [pt]="wraps" ariaLabel="About the album" [value]="own.about" [display]="own.about || 'Write a few words about it'" (onCommit)="albums.change(own.id, { about: '' + ($event ?? '') })" /></p> } @else if (own.about) { <p>{{ own.about }}</p> }
          <p class="muted">{{ facts() }}</p>
          @if (own.members.length || !mine()) { <button type="button" class="plain line who" [disabled]="!mine()" [attr.aria-label]="'Shared with ' + names()" [title]="names()" (click)="desk.sharing.set({ album: own.id, photos: [] })">@for (id of who(); track id) { <ox-photos-face [contact]="id" /> }<span class="small muted">{{ names() }}</span></button> }
        </div>
        <div class="does">
          @if (arranging()) { <p-button icon="pi pi-check" label="Done" (onClick)="arranging.set(false)" /> }
          @else {
            @if (mine()) { <p-button icon="pi pi-share-alt" label="Share" (onClick)="desk.sharing.set({ album: own.id, photos: [] })" /> }
            @if (mayAdd()) { <p-button severity="secondary" [outlined]="true" icon="pi pi-plus" label="Add photos" (onClick)="desk.filling.set(own.id)" /> }
            @if (photos().length) { <p-button severity="secondary" [outlined]="true" icon="pi pi-play" [label]="phone() ? undefined : 'Slideshow'" ariaLabel="Slideshow" title="Slideshow" (onClick)="play()" /> }
            <p-button severity="secondary" [text]="true" [rounded]="true" icon="pi pi-ellipsis-v" ariaLabel="More to do with this album" title="More" (onClick)="more.toggle($event)" />
          }
        </div>
      </header>
      <p-menu #more appendTo="body" [popup]="true" [model]="actions()" />
      @if (arranging()) { <ox-photos-arrange [album]="own" /> }
      @else {
        @for (chapter of chapters(); track chapter.text?.id ?? 'start') {
          <section>
            @if (chapter.text; as text) { <p class="text">{{ text.text }}</p> }
            @if (chapter.photos.length) { <ox-photos-grid flow groupBy="none" [rowHeight]="210" [name]="chapter.text ? chapter.text.text.slice(0, 60) : own.name" [photos]="chapter.photos" [among]="ids()" [album]="own.id"><ng-template #over let-photo>@if (marks().get(photo.id); as mark) { <span class="marks">@if (mark.likes) { <span><i class="pi pi-thumbs-up" aria-hidden="true"></i>{{ mark.likes }}</span> }@if (mark.remarks) { <span><i class="pi pi-comment" aria-hidden="true"></i>{{ mark.remarks }}</span> }</span> }</ng-template></ox-photos-grid> }
          </section>
        } @empty { <ox-photos-nothing icon="pi pi-images" title="Nothing in this album yet" [text]="mayAdd() ? 'Choose photos from your library, or drop new ones here.' : ''">@if (mayAdd()) { <p-button icon="pi pi-plus" label="Add photos" (onClick)="desk.filling.set(own.id)" /> }</ox-photos-nothing> }
        <ox-photos-talk class="talk" [album]="own.id" />
      }
    } @else { <ox-photos-nothing icon="pi pi-book" title="This album is gone" text="It was deleted, or you are no longer in it."><p-button label="All albums" (onClick)="desk.show('albums')" /></ox-photos-nothing> }
  `,
  styles: [LOOK, `
    :host { display: block; height: 100%; overflow: auto; box-sizing: border-box; padding: 1.5rem 1.5rem 5rem; }
    header { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 1rem 1.5rem; margin-bottom: 1.5rem; }
    .cover { width: 11rem; aspect-ratio: 4 / 3; border-radius: var(--p-border-radius-xl); }
    .words { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.25rem; }
    .words:first-child { grid-column: span 2; }
    h2 { font-size: 1.625rem; }
    .does { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 0.5rem; }
    .who { justify-self: start; gap: 0.25rem; margin-top: 0.375rem; }
    .who:disabled { cursor: default; }
    .who span { margin-inline-start: 0.375rem; }
    section { margin-bottom: 0.25rem; }
    .text { max-width: 44rem; margin: 2rem 0 1rem; font-size: 1.125rem; line-height: 1.6; white-space: pre-line; overflow-wrap: anywhere; }
    .marks { position: absolute; inset: auto 0.5rem 0.375rem auto; display: flex; gap: 0.5rem; color: #fff; font-size: 0.75rem; font-weight: 600; filter: drop-shadow(0 0 2px rgb(0 0 0 / 0.8)); }
    .marks span { display: inline-flex; align-items: center; gap: 0.25rem; }
    .marks i { font-size: 0.8125rem; }
    .talk { max-width: 38rem; margin-top: 2.5rem; }
    @container (max-width: 60rem) { header { grid-template-columns: auto minmax(0, 1fr); } .does { grid-column: 1 / -1; justify-content: flex-start; } }
    @container (max-width: 40rem) { :host { padding: 1rem 1rem 5rem; } header { grid-template-columns: minmax(0, 1fr); } .cover { width: 100%; aspect-ratio: 16 / 9; } .words:first-child { grid-column: auto; } }
  `],
})
export class AlbumPage {
  protected readonly desk = inject(Desk);
  protected readonly albums = inject(Albums);
  private readonly people = inject(People);
  private readonly uploads = inject(Uploads);
  protected readonly album = computed(() => this.albums.album(this.desk.place().album));
  protected readonly arranging = linkedSignal<unknown, boolean>({ source: () => this.desk.place(), computation: () => false });
  protected readonly mine = computed(() => this.album()?.owner === 'me');
  protected readonly mayAdd = computed(() => !!this.album() && this.albums.mayAdd(this.album()!));
  protected readonly phone = injectScreen().phone;
  /** What the album is about may take more than one line. */
  protected readonly wraps = { text: { style: 'white-space: normal' } };
  protected readonly chapters = computed(() => (this.album() ? this.albums.chapters(this.album()!) : []));
  protected readonly photos = computed(() => this.chapters().flatMap(({ photos }) => photos));
  protected readonly ids = computed(() => this.photos().map(({ id }) => id));
  protected readonly cover = computed(() => (this.album() ? this.albums.cover(this.album()!) : undefined));
  protected readonly facts = computed(() => {
    const days = this.photos().map(({ at }) => at.getTime());
    if (!days.length) return 'Empty';
    const [first, last] = [new Date(Math.min(...days)), new Date(Math.max(...days))];
    return `${first.toDateString() === last.toDateString() ? longDay(first) : between(first, last)}, ${count(days.length, 'photo')}`;
  });
  protected readonly who = computed(() => { const own = this.album()!; return [...(own.owner === 'me' ? [] : [own.owner]), ...own.members.map(({ who }) => who).filter((who) => who !== 'me')]; });
  protected readonly names = computed(() => listed(this.who().map((id) => this.people.contact(id).name.split(' ')[0])));
  /** How often a photo was liked and written about. */
  protected readonly marks = computed(() => {
    const all = new Map<string, { likes: number; remarks: number }>();
    const own = this.album();
    const of = (id: string) => all.get(id) ?? all.set(id, { likes: 0, remarks: 0 }).get(id)!;
    own?.likes.forEach(({ photo }) => of(photo).likes++);
    own?.remarks.forEach(({ photo }) => { if (photo) of(photo).remarks++; });
    return all;
  });
  protected readonly actions = computed<MenuItem[]>(() => {
    const own = this.album()!;
    if (own.owner !== 'me') return [...(this.mayAdd() ? [{ label: 'Upload into this album', icon: 'pi pi-upload', command: () => this.uploads.open.set(true) }] : []), { label: 'Leave this album', icon: 'pi pi-sign-out', command: () => { this.albums.leave(own.id); this.desk.back(); } }];
    const order = (id: Album['order'], label: string): MenuItem => ({ label, icon: own.order === id ? 'pi pi-check-circle' : 'pi pi-circle', command: () => (id === 'own' ? this.albums.arrange(own.id) : this.albums.change(own.id, { order: id })) });
    return [
      { label: 'Arrange, and write between photos', icon: 'pi pi-pencil', command: () => { this.albums.arrange(own.id); this.arranging.set(true); } },
      { label: 'Upload into this album', icon: 'pi pi-upload', command: () => this.uploads.open.set(true) },
      { separator: true },
      order('oldest', 'Oldest first'), order('newest', 'Newest first'), order('own', 'In your own order'),
      { separator: true },
      { label: 'Delete the album', icon: 'pi pi-trash', command: () => { this.albums.remove(own.id); this.desk.back(); } },
    ];
  });

  protected rename(name: string): void {
    if (name.trim()) this.albums.change(this.album()!.id, { name: name.trim() });
  }
  protected play(): void {
    this.desk.playing.set({ id: 'show', title: this.album()!.name, about: '', photos: this.ids() });
  }
}
