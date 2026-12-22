import { Component, DestroyRef, ElementRef, afterNextRender, computed, inject, input, signal } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { Theme } from './theme';
import { SceneView } from './scene-view';
import { sceneOf } from './scenes';

/** These answer keys pressed anywhere on their page, or cover it, so each gets a page of its own. */
const FRAMED = new Set('app-shell command-palette frame-player lightbox map-draw map-measure map-shell map-tool-bar shortcuts tour'.split(' '));

/** A component in the catalogue: to look at, loaded when it comes near the screen. */
@Component({
  selector: 'sc-tile',
  imports: [SceneView],
  template: `
    @if (near()) {
      @if (frame(); as address) {
        <iframe [src]="address" [title]="name()" [style.height.px]="scene().height + (scene().page ? 0 : 64)"></iframe>
      } @else {
        <sc-scene-view [scene]="scene()" />
      }
    }
  `,
  styles: `
    :host { display: grid; align-content: center; min-width: 0; }
    iframe { display: block; width: 100%; border: 0; }
  `,
  host: { inert: '', '[style.min-height.px]': 'scene().height' },
})
export class Tile {
  private readonly sanitizer = inject(DomSanitizer);
  private readonly dark = inject(Theme).dark;
  readonly name = input.required<string>();
  protected readonly scene = computed(() => sceneOf(this.name()));
  protected readonly near = signal(false);
  protected readonly frame = computed(() =>
    // One of our own addresses: a fixed path and a name from our own list.
    FRAMED.has(this.name()) || this.scene().page ? this.sanitizer.bypassSecurityTrustResourceUrl(`frame/${this.name()}?dark=${this.dark()}`) : null,
  );

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    // A browser draws about 16 maps at once, so a map goes when it is out of sight. The rest stays.
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) this.near.set(true);
        else if (this.name().startsWith('map')) this.near.set(false);
      },
      { rootMargin: '300px' },
    );
    afterNextRender(() => seen.observe(host));
    inject(DestroyRef).onDestroy(() => seen.disconnect());
  }
}
