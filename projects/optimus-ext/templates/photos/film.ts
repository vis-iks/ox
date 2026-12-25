import { Component, DestroyRef, ElementRef, effect, inject, input, untracked, viewChild } from '@angular/core';
import type { Photo } from './model';
import { originalOf, pictureOf, render } from './pictures';

/** How many times a second a drawn video gets a new picture. */
const RATE = 14;

/**
 * A video that is drawn: at each moment the scene a little later. A frame is only shown once the browser has it ready,
 * so it never flickers. With a real file, put a `<video>` here.
 */
@Component({
  selector: 'ox-photos-film',
  template: `<img #screen alt="" draggable="false" [src]="still()" />`,
  styles: `:host { display: block; } img { display: block; width: 100%; height: 100%; object-fit: var(--fit, cover); }`,
})
export class Film {
  readonly photo = input.required<Photo>();
  readonly playing = input(true);
  /** Where it is, in seconds. Without it the film plays by itself and begins again. */
  readonly time = input<number | null>(null);
  protected readonly still = (): string => (this.photo().edit ? pictureOf(this.photo()) : originalOf(this.photo()));
  private readonly screen = viewChild.required<ElementRef<HTMLImageElement>>('screen');

  constructor() {
    let timer: ReturnType<typeof setInterval> | undefined;
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
    effect(() => {
      const [photo, playing, own] = [this.photo(), this.playing(), this.time() === null];
      clearInterval(timer);
      if (!photo.sketch) return;
      const began = performance.now();
      let busy = false;
      const show = async (time: number): Promise<void> => {
        if (busy) return;
        busy = true;
        const next = new Image();
        next.src = render(photo, time);
        await next.decode().catch(() => undefined);
        busy = false;
        const screen = untracked(this.screen).nativeElement;
        if (screen.isConnected) screen.src = next.src;
      };
      if (playing) timer = setInterval(() => void show(0.01 + (own ? ((performance.now() - began) / 1000) % Math.max(2, photo.seconds) : untracked(this.time)!)), 1000 / RATE);
      else if (!own) void show(Math.max(0.01, this.time()!));
    });
  }
}
