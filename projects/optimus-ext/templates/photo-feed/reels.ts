import { Component, ElementRef, afterRenderEffect, inject, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxRichTextView } from 'optimus-ext/rich-text';
import { PhotoFollow, PhotoPerson } from './person';
import { PhotoStore } from './store';
import { PhotoMore } from './talk';
import { short } from './types';

/**
 * Short films, one under the other: the one in view plays. The films here are drawings that move, so there
 * is nothing to load; put a `<video>` where the `<img>` is and play it when `now()` is its id.
 */
@Component({
  selector: 'ox-photo-reels',
  imports: [Button, OxRichTextView, PhotoFollow, PhotoMore, PhotoPerson],
  host: { tabindex: '0', 'aria-label': 'Reels', role: 'region', '(keydown.space)': 'paused.set(!paused()); $event.preventDefault()', '(keydown.m)': 'sound.set(!sound())' },
  template: `
    @for (reel of store.reels(); track reel.id) {
      <article [attr.data-reel]="reel.id" [attr.aria-label]="'Reel by ' + store.person(reel.by).name">
        <div class="film" [class.playing]="now() === reel.id && !paused()" (click)="paused.set(!paused())" (dblclick)="store.like(reel, true)">
          <img [src]="reel.pictures[0].src" [alt]="reel.pictures[0].alt" />
          @if (now() === reel.id && paused()) {<i class="pi pi-play big" aria-hidden="true"></i>}
          <span class="bar" aria-hidden="true"></span>
        </div>
        <p-button class="sound" size="small" severity="secondary" [rounded]="true" [icon]="sound() ? 'pi pi-volume-up' : 'pi pi-volume-off'" [ariaLabel]="sound() ? 'Sound off' : 'Sound on'" (onClick)="sound.set(!sound())" />
        <div class="words">
          <ox-photo-person [who]="reel.by" [detail]="short(reel.plays ?? 0) + ' plays'"><ox-photo-follow [who]="reel.by" /></ox-photo-person>
          <ox-rich-text-view mentionLinks [html]="reel.caption" (onMention)="store.openMention($event)" />
        </div>
        <div class="acts">
          <span><p-button [text]="true" [rounded]="true" [severity]="reel.liked ? 'danger' : 'secondary'" [icon]="reel.liked ? 'pi pi-heart-fill' : 'pi pi-heart'" [ariaLabel]="reel.liked ? 'Take your like back' : 'Like'" (onClick)="store.like(reel)" />{{ short(reel.likes) }}</span>
          <span><p-button [text]="true" [rounded]="true" severity="secondary" icon="pi pi-comment" ariaLabel="Comments" (onClick)="paused.set(true); store.openId.set(reel.id)" />{{ reel.comments.length }}</span>
          <p-button [text]="true" [rounded]="true" severity="secondary" icon="pi pi-send" ariaLabel="Send to somebody" (onClick)="store.sharing.set(reel)" />
          <p-button [text]="true" [rounded]="true" severity="secondary" [icon]="store.saved().includes(reel.id) ? 'pi pi-bookmark-fill' : 'pi pi-bookmark'" [ariaLabel]="store.saved().includes(reel.id) ? 'No longer save' : 'Save'" (onClick)="store.save(reel)" />
          <ox-photo-more [post]="reel" />
        </div>
      </article>
    }
  `,
  styles: `
    :host { display: block; height: 100%; overflow-y: auto; outline: none; scroll-snap-type: y mandatory; scrollbar-width: none; }
    article { position: relative; display: grid; grid-template-columns: auto auto; justify-content: center; gap: 0 0.75rem; box-sizing: border-box; height: 100%; padding: 1.25rem 0; scroll-snap-align: start; }
    .film { position: relative; height: 100%; aspect-ratio: 9 / 16; min-height: 0; overflow: hidden; border-radius: var(--p-border-radius-lg); grid-area: 1 / 1; cursor: pointer; }
    .film img { display: block; width: 100%; height: 100%; object-fit: cover; animation: drift 9s ease-in-out infinite alternate paused; }
    .film::after { position: absolute; inset: 45% 0 0; background: linear-gradient(transparent, rgb(0 0 0 / 0.65)); content: ''; pointer-events: none; }
    .bar { position: absolute; z-index: 1; bottom: 0; left: 0; width: 100%; height: 0.1875rem; background: #fff; transform-origin: 0 0; animation: run 9s linear infinite paused; }
    .playing :is(img, .bar) { animation-play-state: running; }
    @keyframes drift { from { transform: scale(1.02); } to { transform: scale(1.22) translate(4%, -3%); } }
    @keyframes run { from { transform: scaleX(0); } to { transform: scaleX(1); } }
    .big { position: absolute; z-index: 1; top: calc(50% - 1.75rem); left: calc(50% - 1.75rem); color: #fff; font-size: 3.5rem; }
    .sound { z-index: 1; margin: 0.75rem; align-self: start; justify-self: end; grid-area: 1 / 1; opacity: 0.9; }
    .words { z-index: 1; display: grid; align-self: end; gap: 0.5rem; min-width: 0; padding: 1rem; color: #fff; grid-area: 1 / 1; line-height: 1.5; pointer-events: none; }
    .words > * { pointer-events: auto; }
    .words ::ng-deep :is(.muted, .ox-rich-text-mention) { background: none; color: inherit; }
    .acts { display: grid; align-self: end; justify-items: center; gap: 0.5rem; }
    .acts span { display: grid; justify-items: center; color: var(--p-text-muted-color); font-size: 0.875rem; }
    :host(:focus-visible) article { outline: 2px solid var(--p-primary-color); outline-offset: -2px; }
    @media (max-width: 40rem) {
      article { grid-template-columns: minmax(0, 1fr); padding: 0; }
      .film { width: 100%; aspect-ratio: auto; border-radius: 0; }
      .words { padding-inline-end: 4.5rem; }
      .acts { z-index: 1; padding: 0.75rem 0.5rem; color: #fff; grid-area: 1 / 1; justify-self: end; }
      .acts span, .acts ::ng-deep .p-button-secondary { color: #fff; }
    }
    @media (prefers-reduced-motion: reduce) { .film img { animation: none; } }
  `,
})
export class PhotoReels {
  protected readonly store = inject(PhotoStore);
  protected readonly short = short;
  /** The reel in view. */
  protected readonly now = signal<string | null>(null);
  protected readonly paused = signal(false);
  protected readonly sound = signal(false);

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterRenderEffect((onCleanup) => {
      this.store.reels();
      const watch = new IntersectionObserver(
        (entries) => {
          const seen = entries.find((entry) => entry.isIntersecting);
          if (!seen) return;
          this.now.set((seen.target as HTMLElement).dataset['reel']!);
          this.paused.set(false);
        },
        { root: host, threshold: 0.6 },
      );
      host.querySelectorAll('[data-reel]').forEach((article) => watch.observe(article));
      onCleanup(() => watch.disconnect());
    });
  }
}
