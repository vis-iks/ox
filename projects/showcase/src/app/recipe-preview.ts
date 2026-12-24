import { Component, DestroyRef, ElementRef, afterNextRender, computed, inject, input, signal } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { Theme } from './theme';

/** The width that a page is drawn at before it is made small. */
const WIDTH = 1120;

/** A recipe's page, running, made as small as a picture. It is loaded when it comes near the screen. */
@Component({
  selector: 'sc-recipe-preview',
  template: `@if (near()) { <iframe tabindex="-1" [src]="page()" [title]="title()" [style.transform]="'scale(' + scale() + ')'"></iframe> }`,
  styles: `
    :host { display: block; aspect-ratio: 16 / 10; overflow: hidden; background: var(--p-content-background); }
    iframe { display: block; width: 1120px; height: 700px; border: 0; transform-origin: 0 0; }
    :host-context([dir='rtl']) iframe { transform-origin: 100% 0; }
  `,
  host: { inert: '' },
})
export class RecipePreview {
  private readonly sanitizer = inject(DomSanitizer);
  private readonly dark = inject(Theme).dark;
  readonly recipe = input.required<string>();
  readonly title = input.required<string>();
  protected readonly near = signal(false);
  protected readonly scale = signal(0.25);
  // One of our own addresses: a fixed path and an id from our own list.
  protected readonly page = computed(() => this.sanitizer.bypassSecurityTrustResourceUrl(`frame/recipe-${this.recipe()}?dark=${this.dark()}`));

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    // Out of sight it goes again: a browser draws about 16 maps at once, and some of these pages keep moving.
    const seen = new IntersectionObserver((entries) => this.near.set(entries.at(-1)!.isIntersecting), { rootMargin: '400px' });
    const sized = new ResizeObserver(() => this.scale.set(host.clientWidth / WIDTH));
    afterNextRender(() => {
      seen.observe(host);
      sized.observe(host);
    });
    inject(DestroyRef).onDestroy(() => {
      seen.disconnect();
      sized.disconnect();
    });
  }
}
