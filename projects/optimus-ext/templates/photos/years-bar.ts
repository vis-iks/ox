import { Component, DestroyRef, ElementRef, computed, inject, input, signal } from '@angular/core';
import type { OxJustifiedGrid } from 'optimus-ext/justified-grid';
import { monthName } from './words';

/** The bar beside the timeline: every year at its own height. Press or drag to run through the years, or use the arrow keys. */
@Component({
  selector: 'ox-photos-years-bar',
  template: `
    @for (year of years(); track year.name) { @if (year.shown) { <span class="year" [style.top.%]="year.top" aria-hidden="true">{{ year.name }}</span> } @else { <span class="dot" [style.top.%]="year.top" aria-hidden="true"></span> } }
    <span class="thumb" [style.top.%]="at()" aria-hidden="true"></span>
    @if (shown() !== null) { <span class="flag" [style.top.%]="shown()" aria-hidden="true">{{ monthAt(shown()!) }}</span> }
  `,
  styles: `
    :host { position: relative; display: block; flex: none; width: 3.25rem; margin-block: 1.25rem; cursor: ns-resize; touch-action: none; user-select: none; outline: none; }
    .year, .dot, .thumb, .flag { position: absolute; inset-inline-end: 0.75rem; transform: translateY(-50%); pointer-events: none; }
    .year { color: var(--p-text-muted-color); font-size: 0.75rem; font-variant-numeric: tabular-nums; }
    .dot { inset-inline-end: 1.25rem; width: 3px; height: 3px; border-radius: 50%; background: var(--p-text-muted-color); }
    .thumb { inset-inline-end: 0; width: 0.5rem; height: 3px; border-radius: 2px; background: var(--p-primary-color); }
    .flag { inset-inline-end: 3.25rem; padding: 0.25rem 0.625rem; border-radius: var(--p-content-border-radius); background: var(--p-tooltip-background); color: var(--p-tooltip-color); font-size: 0.875rem; white-space: nowrap; z-index: 3; }
    :host(:focus-visible) .thumb { outline: var(--p-focus-ring-width) var(--p-focus-ring-style) var(--p-focus-ring-color); outline-offset: 3px; }
    @media (max-width: 40rem) { :host { width: 1.5rem; } .year { display: none; } .dot { inset-inline-end: 0.5rem; } .thumb { width: 0.875rem; height: 4px; } .flag { inset-inline-end: 1.75rem; } }
  `,
  host: {
    role: 'slider', tabindex: '0', 'aria-label': 'Go through the years', 'aria-orientation': 'vertical', 'aria-valuemin': '0', 'aria-valuemax': '100',
    '[attr.aria-valuenow]': 'round(at())', '[attr.aria-valuetext]': 'monthAt(at())',
    '(pointerdown)': 'press($event)', '(pointermove)': 'hover.set(share($event))', '(pointerleave)': 'hover.set(null)', '(keydown)': 'key($event)',
  },
})
export class YearsBar {
  readonly grid = input.required<Pick<OxJustifiedGrid, 'months' | 'scrollTop' | 'contentHeight' | 'viewportHeight' | 'scrollTo'>>();
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly hover = signal<number | null>(null);
  private readonly dragging = signal(false);
  protected readonly round = Math.round;
  private readonly long = computed(() => Math.max(1, this.grid().contentHeight() - this.grid().viewportHeight()));
  protected readonly at = computed(() => Math.min(100, (this.grid().scrollTop() / this.long()) * 100));
  protected readonly shown = computed(() => (this.dragging() ? this.at() : this.hover()));
  /** Where each year begins. A name that would touch the one above it becomes a dot. */
  protected readonly years = computed(() => {
    const all = new Map<string, number>();
    for (const { at, top } of this.grid().months()) { const name = String(new Date(at).getFullYear()); if (!all.has(name)) all.set(name, Math.min(100, (top / this.long()) * 100)); }
    let last = -100;
    return [...all].map(([name, top]) => { const shown = top - last > 3.2; if (shown) last = top; return { name, top, shown }; });
  });
  private readonly stop = signal((): void => undefined);

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stop()());
  }
  protected monthAt(share: number): string {
    const top = (share / 100) * this.long();
    const month = this.grid().months().filter((own) => own.top <= top + 60).at(-1) ?? this.grid().months()[0];
    return month ? monthName(new Date(month.at)) : '';
  }
  protected share(event: PointerEvent): number {
    const box = this.host.getBoundingClientRect();
    return Math.min(100, Math.max(0, ((event.clientY - box.top) / box.height) * 100));
  }
  protected press(event: PointerEvent): void {
    if (event.button) return;
    event.preventDefault();
    this.host.focus({ preventScroll: true });
    const go = (own: PointerEvent): void => this.grid().scrollTo((this.share(own) / 100) * this.long());
    this.dragging.set(true);
    go(event);
    const end = (): void => this.stop()();
    this.stop.set(() => { this.dragging.set(false); window.removeEventListener('pointermove', go); window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end); });
    window.addEventListener('pointermove', go);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  }
  /** A month up or down, or a year with Page Up and Page Down. */
  protected key(event: KeyboardEvent): void {
    const months = this.grid().months();
    const now = months.filter(({ top }) => top <= this.grid().scrollTop() + 1).length - 1;
    const year = (way: number): number => { const own = new Date(months[Math.max(0, now)].at).getFullYear() - way; const found = months.findIndex(({ at }) => new Date(at).getFullYear() === own); return found < 0 ? (way > 0 ? months.length - 1 : 0) : found; };
    const next = { ArrowDown: now + 1, ArrowUp: now - 1, PageDown: year(1), PageUp: year(-1), Home: 0, End: months.length - 1 }[event.key];
    if (next === undefined || !months.length) return;
    event.preventDefault();
    this.grid().scrollTo(next <= 0 ? 0 : months[Math.min(months.length - 1, next)].top);
  }
}
