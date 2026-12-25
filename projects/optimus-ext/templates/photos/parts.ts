import { Component, DestroyRef, Directive, ElementRef, booleanAttribute, computed, effect, inject, input, signal } from '@angular/core';
import { OxPersonAvatar } from 'optimus-ext/person-avatar';
import { Desk } from './desk';
import { Film } from './film';
import type { Photo, Place } from './model';
import { whenNear } from './near-screen';
import { People } from './people';
import { drawSoon, isDrawn, pictureOf, toneOf } from './pictures';
import { fullDay, clock, length } from './words';

/** The address of a place: with a router this is your `routerLink`. */
export const hrefOf = ({ page, album, person, words, link }: Place): string => `#/${[page, album ?? person ?? link, words && encodeURIComponent(words)].filter(Boolean).join('/')}`;

/** A link to another place in the app. */
@Directive({ selector: 'a[oxPlace]', host: { '[attr.href]': 'href()', '(click)': 'go($event)' } })
export class PlaceLink {
  private readonly desk = inject(Desk);
  readonly oxPlace = input.required<Place>();
  protected readonly href = computed(() => hrefOf(this.oxPlace()));

  protected go(event: MouseEvent): void {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    this.desk.go(this.oxPlace());
  }
}

/** A photo that fills its box. It is drawn when it comes near the screen and there is time, and until then shows a colour. */
@Component({
  selector: 'ox-photos-picture',
  template: `@if (src(); as address) { <img [src]="address" [alt]="alt()" decoding="async" draggable="false" [class.whole]="whole()" /> }`,
  styles: `:host { display: block; min-width: 0; overflow: hidden; } img { display: block; width: 100%; height: 100%; object-fit: cover; } img.whole { object-fit: contain; }`,
  host: { '[style.background-color]': 'tone()' },
})
export class Picture {
  readonly photo = input.required<Photo>();
  readonly alt = input('');
  /** Shows all of it instead of filling the box. */
  readonly whole = input(false, { transform: booleanAttribute });
  protected readonly src = signal('');
  protected readonly tone = computed(() => (this.src() || this.whole() ? null : toneOf(this.photo())));

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    let cancel = (): unknown => undefined;
    inject(DestroyRef).onDestroy(() => cancel());
    effect(() => {
      const photo = this.photo();
      cancel();
      if (isDrawn(photo)) this.src.set(pictureOf(photo));
      else cancel = whenNear(host, () => { cancel = drawSoon(photo, (address) => this.src.set(address)); });
    });
  }
}

/** The face of somebody, cut from a photo, or the first letters of a name. */
@Component({
  selector: 'ox-photos-face',
  imports: [OxPersonAvatar],
  template: `<ox-person-avatar decorative size="var(--size)" [name]="name()" [image]="src()" />`,
  styles: `
    :host { display: inline-flex; flex: none; border-radius: 50%; --size: 2rem; }
    :host(.small) { --size: 1.5rem; }
    :host(.large) { --size: 3rem; }
  `,
})
export class Face {
  private readonly people = inject(People);
  /** Somebody in the photos. */
  readonly person = input<string | null>(null);
  /** Or somebody you share with. */
  readonly contact = input<string | null>(null);
  private readonly known = computed(() => (this.contact() ? this.people.contact(this.contact()!) : null));
  protected readonly name = computed(() => this.known()?.name ?? this.people.nameOf(this.person() ?? ''));
  protected readonly src = computed(() => { const id = this.person() ?? this.known()?.face; return id ? this.people.face(id) : null; });
}

/** The inside of a tile in the grid: the picture, and what it is. Videos and moving pictures play while the pointer rests on them. */
@Component({
  selector: 'ox-photos-tile',
  imports: [Face, Film, Picture],
  template: `
    @let own = photo();
    @if (playing()) { <ox-photos-film [photo]="own" /> } @else { <ox-photos-picture [photo]="own" /> }
    <span class="top">
      @if (own.kind === 'video') { <span class="number">{{ time() }}</span><i class="pi pi-play" aria-hidden="true"></i> }
      @if (own.kind === 'moving') { <i class="pi pi-bullseye" aria-hidden="true"></i> }
      @if (stack() > 1) { <span class="number">{{ stack() }}</span><i class="pi pi-clone" aria-hidden="true"></i> }
    </span>
    <span class="foot">
      @if (own.favourite) { <i class="pi pi-heart-fill" aria-hidden="true"></i> }
      @if (own.owner !== 'me' && !plain()) { <ox-photos-face class="small" [contact]="own.owner" /> }
    </span>
    <ng-content />
  `,
  styles: `
    :host { position: relative; display: block; width: 100%; height: 100%; overflow: hidden; }
    ox-photos-film, ox-photos-picture { width: 100%; height: 100%; }
    .top, .foot { position: absolute; display: flex; align-items: center; gap: 0.25rem; color: #fff; font-size: 0.75rem; font-weight: 600; filter: drop-shadow(0 0 2px rgb(0 0 0 / 0.75)); pointer-events: none; }
    .top { inset: 0.375rem 0.5rem auto auto; }
    .foot { inset: auto auto 0.375rem 0.5rem; }
    .foot ox-photos-face { --size: 1.25rem; box-shadow: 0 0 0 1.5px #fff; }
    i { font-size: 0.8125rem; }
  `,
  host: { '(pointerenter)': 'rest($event)', '(pointerleave)': 'leave()' },
})
export class PhotoTile {
  readonly photo = input.required<Photo>();
  /** How many there are in its stack. */
  readonly stack = input(0);
  /** Without whose it is. */
  readonly plain = input(false, { transform: booleanAttribute });
  protected readonly playing = signal(false);
  protected readonly time = computed(() => length(this.photo().seconds));
  private readonly timer = signal<ReturnType<typeof setTimeout> | undefined>(undefined);

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer()));
  }
  protected rest(event: PointerEvent): void {
    if (event.pointerType === 'mouse' && this.photo().kind !== 'photo') this.timer.set(setTimeout(() => this.playing.set(true), 350));
  }
  protected leave(): void {
    clearTimeout(this.timer());
    this.playing.set(false);
  }
}
/** What a photo is, for somebody who cannot see it: what it shows, where, and when. */
export function labelOf(photo: Photo): string {
  const kind = { photo: 'Photo', video: 'Video', moving: 'Moving picture' }[photo.kind];
  return [`${kind}${photo.things.length ? ` of ${photo.things.slice(0, 2).join(' and ')}` : ''}`, photo.spot?.town, `${fullDay(photo.at)} ${clock(photo.at)}`, photo.favourite ? 'favourite' : ''].filter(Boolean).join(', ');
}
