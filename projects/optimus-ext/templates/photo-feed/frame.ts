import { Component, DestroyRef, ElementRef, inject, input, model, signal, viewChild } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { PhotoStore } from './store';
import type { Post } from './types';

/** The pictures of a post, to swipe or step through; a double click likes, a click shows who is in it. */
@Component({
  selector: 'ox-photo-frame',
  imports: [Button],
  template: `
    @let own = post();
    <div class="strip" #strip [style.aspect-ratio]="fit() ? null : own.ratio" (scroll)="scrolled()" (click)="tap()" (dblclick)="love()">
      @for (picture of own.pictures; track $index) {
        <img [src]="picture.src" [alt]="picture.alt" [style.filter]="picture.filter || null" />
      }
    </div>
    @if (own.pictures.length > 1) {
      @if (at() > 0) {<p-button class="before" size="small" severity="secondary" [rounded]="true" icon="pi pi-chevron-left" ariaLabel="The picture before" (onClick)="step(-1)" />}
      @if (at() < own.pictures.length - 1) {<p-button class="next" size="small" severity="secondary" [rounded]="true" icon="pi pi-chevron-right" ariaLabel="Next picture" (onClick)="step(1)" />}
      <span class="dots" role="img" [attr.aria-label]="'Picture ' + (at() + 1) + ' of ' + own.pictures.length">@for (picture of own.pictures; track $index) {<i [class.on]="$index === at()"></i>}</span>
    }
    @if (own.people.length) {
      @if (named()) {
        <span class="people">@for (id of own.people; track id) {<button type="button" (click)="store.visit(id)">{{ store.person(id).name }}</button>}</span>
      }
      <p-button class="who" size="small" severity="secondary" [rounded]="true" icon="pi pi-user" ariaLabel="Who is in it" [pt]="{ root: { 'aria-pressed': named() } }" (onClick)="named.set(!named())" />
    }
    @if (heart()) {<i class="pi pi-heart-fill heart" aria-hidden="true"></i>}
  `,
  styles: `
    :host { position: relative; display: block; min-width: 0; overflow: hidden; }
    .strip { display: flex; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; }
    img { display: block; flex: none; width: 100%; height: 100%; object-fit: cover; scroll-snap-align: start; user-select: none; }
    .before, .next { position: absolute; top: calc(50% - 1rem); opacity: 0; transition: opacity var(--p-transition-duration); }
    :host(:hover) :is(.before, .next), :is(.before, .next):focus-within { opacity: 0.9; }
    .before { left: 0.75rem; }
    .next { right: 0.75rem; }
    .dots { position: absolute; bottom: 0.75rem; left: 50%; display: flex; gap: 0.25rem; transform: translateX(-50%); }
    .dots i { width: 0.375rem; height: 0.375rem; border-radius: 50%; background: rgb(255 255 255 / 0.55); }
    .dots .on { background: #fff; }
    .who { position: absolute; bottom: 0.5rem; left: 0.75rem; opacity: 0.9; }
    .people { position: absolute; bottom: 3rem; left: 0.75rem; display: flex; flex-wrap: wrap; gap: 0.25rem; }
    .people button { padding: 0.25rem 0.625rem; border: 0; border-radius: var(--p-content-border-radius); background: rgb(0 0 0 / 0.72); color: #fff; font: inherit; font-size: 0.875rem; cursor: pointer; }
    .heart { position: absolute; top: calc(50% - 2.5rem); left: calc(50% - 2.5rem); color: #fff; font-size: 5rem; pointer-events: none; animation: heart 0.8s both; }
    @keyframes heart { 0% { opacity: 0; transform: scale(0.4); } 30% { opacity: 1; transform: scale(1.1); } 70% { opacity: 1; transform: scale(1); } 100% { opacity: 0; } }
    @media (hover: none) { .before, .next { display: none; } }
    @media (prefers-reduced-motion: reduce) { .heart { animation: none; } }
  `,
})
export class PhotoFrame {
  protected readonly store = inject(PhotoStore);
  readonly post = input.required<Post>();
  /** Fills the height it gets, in place of the ratio of the post. */
  readonly fit = input(false);
  readonly at = model(0);
  protected readonly named = signal(false);
  protected readonly heart = signal(false);
  private readonly strip = viewChild.required<ElementRef<HTMLElement>>('strip');
  private readonly timer = signal<ReturnType<typeof setTimeout> | undefined>(undefined);
  private readonly wait = signal<ReturnType<typeof setTimeout> | undefined>(undefined);

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.timer());
      clearTimeout(this.wait());
    });
  }

  protected step(by: number): void {
    const strip = this.strip().nativeElement;
    strip.scrollTo({ left: (this.at() + by) * strip.clientWidth, behavior: 'smooth' });
  }

  protected scrolled(): void {
    const strip = this.strip().nativeElement;
    this.at.set(Math.round(strip.scrollLeft / Math.max(1, strip.clientWidth)));
  }

  /** One click shows the names, unless a second one follows. */
  protected tap(): void {
    clearTimeout(this.wait());
    if (this.post().people.length) this.wait.set(setTimeout(() => this.named.update((named) => !named), 260));
  }

  protected love(): void {
    clearTimeout(this.wait());
    clearTimeout(this.timer());
    this.store.like(this.post(), true);
    this.heart.set(true);
    this.timer.set(setTimeout(() => this.heart.set(false), 800));
  }
}
