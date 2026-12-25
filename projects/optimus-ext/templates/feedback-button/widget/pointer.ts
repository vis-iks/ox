import { Component, ElementRef, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Draft } from './draft';
import { nameOf, partAt, partOf, partsInOrder } from './parts-of-page';

/** Lies over the page while somebody points at a part of it. A click takes the part under it and does nothing on the page; Tab goes through the parts. */
@Component({
  selector: 'ox-feedback-pointer',
  imports: [Button],
  template: `
    <div #ground class="ground" tabindex="0" role="application" aria-label="Point at a part of the page. Tab for the next part, Enter to take it, Escape to stop." (pointermove)="over($event.clientX, $event.clientY)" (pointerdown)="over($event.clientX, $event.clientY)" (click)="take()" (wheel)="scroll($event)" (keydown)="keys($event)"></div>
    @if (box(); as own) { <div class="frame" [style.left.px]="own.left" [style.top.px]="own.top" [style.width.px]="own.width" [style.height.px]="own.height"></div> }
    <div class="bar" [class.low]="low()">
      <span class="name" role="status">{{ name() || 'Point at what it is about' }}</span>
      <p-button size="small" severity="secondary" [text]="true" label="Stop" (onClick)="draft.pointing.set(false)" />
    </div>
  `,
  styles: `
    .ground { position: fixed; inset: 0; z-index: 2000; outline: none; cursor: crosshair; touch-action: none; }
    .frame { position: fixed; z-index: 2001; box-sizing: border-box; border: 2px solid var(--p-primary-color); border-radius: var(--p-content-border-radius); background: color-mix(in srgb, var(--p-primary-color), transparent 88%); box-shadow: 0 0 0 100vmax color-mix(in srgb, var(--p-surface-900), transparent 70%); pointer-events: none; clip-path: inset(-100vmax); }
    .bar { position: fixed; top: 1rem; left: 50%; z-index: 2002; display: flex; align-items: center; gap: 0.75rem; box-sizing: border-box; max-width: calc(100vw - 2rem); padding: 0.375rem 0.5rem 0.375rem 1rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-overlay-popover-border-radius); background: var(--p-overlay-popover-background); color: var(--p-overlay-popover-color); box-shadow: var(--p-overlay-popover-shadow); transform: translateX(-50%); }
    .bar.low { top: auto; bottom: 1rem; }
    .name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  `,
})
export class Pointer {
  protected readonly draft = inject(Draft);
  private readonly ground = viewChild.required<ElementRef<HTMLElement>>('ground');
  private readonly part = signal<HTMLElement | null>(null);
  protected readonly box = signal<DOMRect | null>(null);
  protected readonly name = computed(() => (this.part() ? nameOf(this.part()!) : ''));
  /** The bar goes to the other side when what you point at is under it. */
  protected readonly low = computed(() => !!this.box() && this.box()!.top < 72);

  constructor() {
    afterNextRender(() => this.ground().nativeElement.focus());
  }
  private choose(part: HTMLElement | null): void {
    this.part.set(part);
    this.box.set(part?.getBoundingClientRect() ?? null);
  }
  protected over(x: number, y: number): void {
    const part = partAt(x, y);
    if (part !== this.part()) this.choose(part);
  }
  protected take(): void {
    if (this.part()) this.draft.part.set(partOf(this.part()!));
    this.draft.pointing.set(false);
  }
  /** What lies under it still scrolls. */
  protected scroll(event: WheelEvent): void {
    for (let own: Element | null = partAt(event.clientX, event.clientY); own; own = own.parentElement) {
      if (own.scrollHeight > own.clientHeight && /auto|scroll/.test(getComputedStyle(own).overflowY)) {
        own.scrollBy({ top: event.deltaY });
        break;
      }
    }
    this.part.set(null);
    this.over(event.clientX, event.clientY);
  }
  protected keys(event: KeyboardEvent): void {
    if (event.key === 'Escape') this.draft.pointing.set(false);
    else if (event.key === 'Enter' || event.key === ' ') this.take();
    else if (event.key === 'Tab') {
      const all = partsInOrder();
      const at = this.part() ? all.indexOf(this.part()!) : event.shiftKey ? all.length : -1;
      const next = all[(at + (event.shiftKey ? -1 : 1) + all.length) % all.length];
      next?.scrollIntoView({ block: 'nearest' });
      this.choose(next ?? null);
    } else return;
    event.preventDefault();
    event.stopPropagation();
  }
}
