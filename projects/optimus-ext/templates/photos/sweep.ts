import { DestroyRef, Directive, ElementRef, inject, input, output, signal } from '@angular/core';
import { type OxJustifiedGrid, firstBelow } from 'optimus-ext/justified-grid';

/** How far a press has to move before it picks, and how long a finger has to rest. */
const [MOVE, REST] = [7, 380];

/** What scrolls: the grid itself, or the page around it when it is as high as its photos. */
const scrollerOf = (element: HTMLElement): HTMLElement => (element.parentElement && !(element.scrollHeight > element.clientHeight && /auto|scroll/.test(getComputedStyle(element).overflowY)) ? scrollerOf(element.parentElement) : element);

/**
 * Picks photos by dragging over them: from the photo you press to the one under the pointer. With a mouse at once, with a
 * finger after a short rest, so scrolling still scrolls. Near the edge the grid scrolls along. Starting on a photo that is
 * picked lets go of them instead.
 */
@Directive({ selector: '[oxPhotosSweep]', host: { '(pointerdown)': 'press($event)', '(dragstart)': '$event.preventDefault()', '(contextmenu)': 'held() && $event.preventDefault()' } })
export class Sweep {
  readonly oxPhotosSweep = input.required<Pick<OxJustifiedGrid, 'layout' | 'scrollTop'>>();
  readonly sweepIds = input.required<readonly string[]>();
  readonly sweepPicked = input.required<readonly string[]>();
  readonly sweepOff = input(false);
  readonly swept = output<readonly string[]>();
  protected readonly held = signal(false);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly stop = signal((): void => undefined);

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stop()());
  }

  protected press(event: PointerEvent): void {
    const tile = (event.target as Element).closest<HTMLElement>('.ox-justified-grid-tile');
    if (!tile || event.button || this.sweepOff()) return;
    this.stop()();
    const first = Number(tile.dataset['index']);
    const before = this.sweepPicked();
    const adding = !before.includes(this.sweepIds()[first]);
    const grid = tile.closest<HTMLElement>('.ox-justified-grid')!;
    const scroller = scrollerOf(grid);
    const touch = event.pointerType !== 'mouse';
    let [x, y, frame] = [event.clientX, event.clientY, 0];
    const pick = (): void => {
      const at = this.at(grid, x, y);
      const range = this.sweepIds().slice(Math.min(first, at), Math.max(first, at) + 1);
      this.swept.emit(adding ? [...before, ...range.filter((id) => !before.includes(id))] : before.filter((id) => !range.includes(id)));
    };
    const run = (): void => {
      const box = scroller.getBoundingClientRect();
      const by = y < box.top + 56 ? y - box.top - 56 : y > box.bottom - 56 ? y - box.bottom + 56 : 0;
      if (by) { scroller.scrollTop += by * 0.35; pick(); }
      frame = requestAnimationFrame(run);
    };
    const start = (): void => {
      this.held.set(true);
      pick();
      run();
    };
    const move = (next: PointerEvent): void => {
      if (next.pointerId !== event.pointerId) return;
      const far = Math.hypot(next.clientX - event.clientX, next.clientY - event.clientY) > MOVE;
      [x, y] = [next.clientX, next.clientY];
      if (this.held()) pick();
      else if (far && touch) this.stop()();
      else if (far) start();
    };
    const timer = touch ? setTimeout(start, REST) : undefined;
    // Once a finger picks, the page may not scroll under it.
    const still = (own: TouchEvent): void => { if (this.held()) own.preventDefault(); };
    const end = (): void => {
      // The click that follows a drag is not a click on a photo.
      const quiet = (click: Event): void => { click.stopPropagation(); click.preventDefault(); };
      if (this.held()) {
        window.addEventListener('click', quiet, true);
        setTimeout(() => window.removeEventListener('click', quiet, true), 40);
      }
      this.stop()();
    };
    this.stop.set((): void => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      this.held.set(false);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      this.host.removeEventListener('touchmove', still);
      this.stop.set(() => undefined);
    });
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    this.host.addEventListener('touchmove', still, { passive: false });
  }

  /** The photo under the pointer, or the nearest one in that row. */
  private at(grid: HTMLElement, x: number, y: number): number {
    const { tiles } = this.oxPhotosSweep().layout();
    const box = grid.querySelector('.ox-justified-grid-content')!.getBoundingClientRect();
    const [left, top] = [x - box.left, y - box.top];
    let at = Math.min(tiles.length - 1, firstBelow(tiles, top));
    while (tiles[at + 1] && tiles[at + 1].y === tiles[at].y && tiles[at].x + tiles[at].width < left) at++;
    return at;
  }
}
