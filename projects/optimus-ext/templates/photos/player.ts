import { CdkTrapFocus } from '@angular/cdk/a11y';
import { Component, DestroyRef, computed, effect, inject, linkedSignal, signal, untracked } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Albums } from './albums';
import { Desk } from './desk';
import { Film } from './film';
import { HoldsKeyboard } from './keyboard';
import { Library } from './library';
import { Picture } from './parts';
import { longDay, number } from './words';

/** How long one photo stays. */
const STAY = 4500;
const calm = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A memory or a slideshow, over the whole screen: photos follow each other, videos play, and you can stop, go back or go on. */
@Component({
  selector: 'ox-photos-player',
  imports: [Button, CdkTrapFocus, Film, HoldsKeyboard, Picture],
  template: `
    @if (desk.playing(); as show) {
      <div class="app-dark show" role="dialog" aria-modal="true" oxPhotosHold cdkTrapFocus cdkTrapFocusAutoCapture [attr.aria-label]="show.title || 'Slideshow'" (keydown)="key($event)" (pointermove)="wake()">
        @for (own of current(); track own.id) {
          <div class="picture" [class.slow]="!calm" [class.turn]="at() % 2" [style.animation-play-state]="running() ? 'running' : 'paused'">
            @if (own.kind !== 'photo') { <ox-photos-film [photo]="own" [playing]="running()" /> } @else { <ox-photos-picture whole [photo]="own" /> }
          </div>
        }
        <button type="button" class="side" aria-label="Photo before this" (click)="step(-1)"></button>
        <button type="button" class="side next" aria-label="Next photo" (click)="step(1)"></button>
        <div class="top" [class.away]="idle()">
          @if (photos().length <= 24) { <div class="parts" aria-hidden="true">@for (own of photos(); track own.id) { <span><b [style.width.%]="$index < at() ? 100 : $index === at() ? part() * 100 : 0"></b></span> }</div> }
          <div class="line">
            <div class="grow"><strong>{{ show.title || day() }}</strong><span>{{ show.title ? day() : place() }}</span></div>
            @if (photos().length > 24) { <span class="number">{{ number(at() + 1) }} of {{ number(photos().length) }}</span> }
            <p-button size="small" severity="secondary" [text]="true" [rounded]="true" [icon]="running() ? 'pi pi-pause' : 'pi pi-play'" [ariaLabel]="running() ? 'Pause' : 'Play'" [title]="running() ? 'Pause (Space)' : 'Play (Space)'" (onClick)="running.set(!running())" />
            @if (mine()) { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" [icon]="photo().favourite ? 'pi pi-heart-fill' : 'pi pi-heart'" [ariaLabel]="photo().favourite ? 'Take out of favourites' : 'Add to favourites'" title="Favourite" (onClick)="love()" /> }
            @if (show.title && show.id !== 'show') { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-book" ariaLabel="Keep as an album" title="Keep as an album" (onClick)="keep()" /> }
            <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" ariaLabel="Close" title="Close (Escape)" (onClick)="desk.playing.set(null)" />
          </div>
        </div>
        @if (over()) { <div class="end"><p-button icon="pi pi-replay" label="Watch again" (onClick)="again()" /><p-button severity="secondary" label="Close" (onClick)="desk.playing.set(null)" /></div> }
      </div>
    }
  `,
  styles: `
    .show { position: fixed; inset: 0; z-index: 1200; overflow: hidden; background: #000; color: #fff; color-scheme: dark; outline: none; }
    .picture { position: absolute; inset: 0; animation: appear 0.7s ease-out; }
    .picture.slow { animation: appear 0.7s ease-out, closer 6s linear forwards; }
    .picture.slow.turn { animation: appear 0.7s ease-out, further 6s linear forwards; }
    ox-photos-picture, ox-photos-film { display: block; width: 100%; height: 100%; --fit: contain; }
    @keyframes appear { from { opacity: 0; } }
    @keyframes closer { from { transform: scale(1); } to { transform: scale(1.05); } }
    @keyframes further { from { transform: scale(1.05); } to { transform: scale(1); } }
    .side { position: absolute; inset: 0 auto 0 0; width: 35%; padding: 0; border: 0; background: none; cursor: pointer; }
    .side.next { inset: 0 0 0 auto; width: 65%; }
    .side:focus-visible { outline: 2px solid #fff; outline-offset: -4px; }
    .top { position: absolute; inset: 0 0 auto; display: grid; gap: 0.75rem; padding: 0.75rem 1rem 3rem; background: linear-gradient(rgb(0 0 0 / 0.66), transparent); pointer-events: none; transition: opacity 0.2s; }
    .top p-button { pointer-events: auto; --p-button-text-secondary-color: #fff; --p-button-text-secondary-hover-background: rgb(255 255 255 / 0.16); }
    .away:not(:focus-within) { opacity: 0; }
    .parts { display: flex; gap: 0.25rem; }
    .parts span { flex: 1; height: 3px; border-radius: 2px; background: rgb(255 255 255 / 0.35); overflow: clip; }
    .parts b { display: block; height: 100%; background: #fff; }
    .line { display: flex; align-items: center; gap: 0.25rem; }
    .grow { display: grid; flex: 1; min-width: 0; text-shadow: 0 1px 3px rgb(0 0 0 / 0.6); }
    .grow > * { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .grow strong { font-size: 1.125rem; font-weight: 600; }
    .grow span { font-size: 0.875rem; opacity: 0.9; }
    .number { margin-inline-end: 0.5rem; font-size: 0.875rem; font-variant-numeric: tabular-nums; }
    .end { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; gap: 0.75rem; background: rgb(0 0 0 / 0.6); }
  `,
})
export class Player {
  protected readonly desk = inject(Desk);
  private readonly library = inject(Library);
  private readonly albums = inject(Albums);
  protected readonly calm = calm();
  protected readonly number = number;
  protected readonly photos = computed(() => this.library.of(this.desk.playing()?.photos ?? []));
  protected readonly at = linkedSignal<unknown, number>({ source: () => this.desk.playing()?.id, computation: () => 0 });
  protected readonly photo = computed(() => this.photos()[Math.min(this.at(), this.photos().length - 1)]);
  protected readonly current = computed(() => { const own = this.photo(); return own ? [own] : []; });
  protected readonly running = signal(true);
  /** How far the photo you see is, from 0 to 1. */
  protected readonly part = signal(0);
  protected readonly over = signal(false);
  protected readonly idle = signal(false);
  protected readonly day = computed(() => { const own = this.photo(); return own ? longDay(own.at) : ''; });
  protected readonly place = computed(() => this.photo()?.spot?.name ?? '');
  protected readonly mine = computed(() => this.photo()?.owner === 'me' && !this.desk.place().link);
  private readonly resting = signal<ReturnType<typeof setTimeout> | undefined>(undefined);

  constructor() {
    let ticking: ReturnType<typeof setInterval> | undefined;
    inject(DestroyRef).onDestroy(() => { clearInterval(ticking); clearTimeout(this.resting()); });
    // One clock for all: it only runs while something plays.
    effect(() => {
      const on = !!this.desk.playing() && this.running() && !this.over();
      clearInterval(ticking);
      if (!on) return;
      let last = performance.now();
      ticking = setInterval(() => {
        const now = performance.now();
        const own = this.photo();
        const stay = own?.kind === 'video' ? Math.min(own.seconds * 1000, 12_000) : STAY;
        this.part.update((part) => part + (now - last) / stay);
        last = now;
        if (this.part() >= 1) this.step(1);
      }, 60);
    });
    effect(() => { if (this.desk.playing()) untracked(() => this.again()); });
  }

  protected step(by: number): void {
    const next = this.at() + by;
    this.part.set(0);
    if (next >= this.photos().length) this.over.set(true);
    else { this.over.set(false); this.at.set(Math.max(0, next)); }
  }
  protected again(): void {
    this.at.set(0);
    this.part.set(0);
    this.over.set(false);
    this.running.set(true);
    this.wake();
  }
  /** The bar goes away while the pointer rests. */
  protected wake(): void {
    this.idle.set(false);
    clearTimeout(this.resting());
    this.resting.set(setTimeout(() => this.idle.set(true), 3000));
  }
  protected love(): void {
    const own = this.photo();
    if (own) this.library.favourite([own.id], !own.favourite);
  }
  protected keep(): void {
    const show = this.desk.playing()!;
    const album = this.albums.create(show.title, show.photos);
    this.desk.say(`Kept as the album ${show.title}`, { label: 'Open', run: () => { this.desk.playing.set(null); this.desk.go({ page: 'albums', album }); } });
  }
  protected key(event: KeyboardEvent): void {
    const onButton = (event.target as Element).closest('p-button');
    if (event.key === 'Escape') this.desk.playing.set(null);
    else if (event.key === 'ArrowRight') this.step(1);
    else if (event.key === 'ArrowLeft') this.step(-1);
    else if (event.key === ' ' && !onButton) this.running.update((on) => !on);
    else if (event.key === 'f' && this.mine()) this.love();
    else return;
    this.wake();
    event.preventDefault();
    event.stopPropagation();
  }
}
