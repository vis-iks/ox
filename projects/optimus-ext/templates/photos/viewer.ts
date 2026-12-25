import { Component, computed, effect, inject, linkedSignal, signal, untracked } from '@angular/core';
import { type LightboxItem, OxLightbox, OxLightboxActions, OxLightboxInfo, OxLightboxMedia, OxLightboxPlayer } from 'optimus-ext/lightbox';
import { OxVideoPlayer, OxVideoPlayerStill } from 'optimus-ext/video-player';
import { Desk } from './desk';
import { Film } from './film';
import { InfoPanel } from './info-panel';
import { isForPage } from './jump';
import { Library, tileOf } from './library';
import type { Photo } from './model';
import { labelOf } from './parts';
import { PhotoStage } from './photo-stage';
import { StackStrip } from './stack-strip';
import { ViewerActions } from './viewer-actions';
import { longDay } from './words';

const known = new WeakMap<Photo, LightboxItem>();
/** A photo as the viewer wants it, made once. */
function itemOf(photo: Photo): LightboxItem {
  const { width, height } = tileOf(photo);
  const own = known.get(photo) ?? { id: photo.id, title: photo.about || longDay(photo.at), alt: labelOf(photo), width, height, playable: photo.kind === 'video', preload: false, data: photo };
  known.set(photo, own);
  return own;
}

/** One photo as large as it gets: the arrow keys and swiping go on, the wheel zooms, and everything you can do with it is at hand. */
@Component({
  selector: 'ox-photos-viewer',
  imports: [Film, InfoPanel, OxLightbox, OxLightboxActions, OxLightboxInfo, OxLightboxMedia, OxLightboxPlayer, OxVideoPlayer, OxVideoPlayerStill, PhotoStage, StackStrip, ViewerActions],
  template: `
    <ox-lightbox darkClass="app-dark" [items]="items()" [index]="at()" (indexChange)="to($event)" [open]="!!photo()" (openChange)="$event || desk.viewing.set(null)" [(infoOpen)]="info">
      <ng-template oxLightboxMedia let-view><ox-photos-stage [photo]="$any(view.item.data)" [playing]="moving()" [faces]="info()" (loaded)="view.markLoaded()" /></ng-template>
      <ng-template oxLightboxPlayer let-item>
        @let own = photo();
        @if (own) {
          @if (own.film) { <ox-video-player class="film" [src]="own.film" [ratio]="own.width / own.height" [ariaLabel]="item.alt ?? item.title" /> }
          @else {
            <ox-video-player class="film" autoplay [duration]="own.seconds" [ratio]="item.width / item.height" [ariaLabel]="item.alt ?? item.title" [(playing)]="playing" [(time)]="time"><ng-template oxVideoPlayerStill let-time let-running="playing"><ox-photos-film [photo]="own" [playing]="running" [time]="time" /></ng-template></ox-video-player>
          }
        }
      </ng-template>
      <ng-template oxLightboxInfo>@if (photo(); as own) { <ox-photos-info [photo]="own" [album]="desk.viewing()?.album" [guest]="guest()" /> }</ng-template>
      <ng-template oxLightboxActions>@if (photo(); as own) { <ox-photos-viewer-actions [photo]="own" [(moving)]="moving" (show)="play()" /> }</ng-template>
    </ox-lightbox>
    @if (photo(); as own) { @if (own.stack && !guest() && !info()) { <ox-photos-stack-strip [photo]="own" (chosen)="member.set($event)" /> } }
  `,
  styles: `:host { display: contents; } ox-photos-stage, .film, ox-photos-film { display: block; width: 100%; height: 100%; }`,
  host: { '(document:keydown)': 'key($event)' },
})
export class Viewer {
  protected readonly desk = inject(Desk);
  private readonly library = inject(Library);
  protected readonly info = signal(false);
  protected readonly moving = linkedSignal({ source: this.desk.viewing, computation: () => false });
  protected readonly playing = signal(false);
  protected readonly time = linkedSignal({ source: this.desk.viewing, computation: () => 0 });
  /** Another one of the same stack, seen in the place of the top one. */
  protected readonly member = linkedSignal<unknown, string | null>({ source: this.desk.viewing, computation: () => null });
  protected readonly guest = computed(() => this.desk.viewing()?.from === 'link');

  /** What there is to go through: without what went to the bin or the locked folder since. */
  private readonly photos = computed(() => {
    const viewing = this.desk.viewing();
    if (!viewing) return [];
    return this.library.of(viewing.ids).filter(({ binned, locked }) => !!binned === (viewing.from === 'bin') && locked === (viewing.from === 'locked' || (viewing.from === 'bin' && locked)));
  });
  protected readonly at = computed(() => this.photos().findIndex(({ id }) => id === this.desk.viewing()?.id));
  protected readonly photo = computed(() => { const own = this.photos()[this.at()]; const other = this.library.photo(this.member()); return other && own?.stack === other.stack && !other.binned ? other : own; });
  protected readonly items = computed(() => { const at = this.at(); const own = this.photo(); return this.photos().map((photo, index) => itemOf(index === at && own ? own : photo)); });

  constructor() {
    let before = 0;
    // When the photo you look at goes away, the next one takes its place.
    effect(() => {
      const [viewing, at, photos] = [this.desk.viewing(), this.at(), this.photos()];
      if (!viewing) return;
      if (at >= 0) before = at;
      else untracked(() => (photos.length ? this.to(Math.min(before, photos.length - 1)) : this.desk.viewing.set(null)));
    });
    effect(() => { if (!this.desk.viewing()) this.info.set(false); });
  }

  protected to(index: number): void {
    const own = this.photos()[index];
    if (own) this.desk.viewing.update((viewing) => viewing && { ...viewing, id: own.id });
  }
  /** A slideshow from here on. */
  protected play(): void {
    const photos = this.photos().slice(this.at());
    this.desk.playing.set({ id: 'show', title: '', about: '', photos: photos.map(({ id }) => id) });
  }
  protected key(event: KeyboardEvent): void {
    const own = this.photo();
    if (!own || this.guest() || this.desk.editing() || this.desk.playing() || event.repeat || !isForPage(event)) return;
    const [mine, from] = [own.owner === 'me', this.desk.viewing()!.from];
    if (event.key === 's') this.play();
    else if (from === 'bin' || !mine) return;
    else if (event.key === 'Delete' || event.key === 'Backspace') this.library.toBin([own.id]);
    else if (from === 'locked') return;
    else if (event.key === 'f') this.library.favourite([own.id], !own.favourite);
    else if (event.key === 'a') this.library.toArchive([own.id], !own.archived);
    else if (event.key === 'l') this.desk.collecting.set([own.id]);
    else if (event.key === 'e' && own.kind !== 'video') this.desk.editing.set(own.id);
    else return;
    event.preventDefault();
  }
}
