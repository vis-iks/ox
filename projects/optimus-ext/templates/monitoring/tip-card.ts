import { Component, ElementRef, afterRenderEffect, computed, inject, signal, viewChild } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Clock } from './clock';
import { tipTime } from './chart';
import { Current } from './current';
import { Desk } from './desk';
import { Explorer } from './explorer';
import { Pointer } from './pointer';

/** The card at the pointer: the moment, what every line says then, and what happened. There is one for the page. */
@Component({
  selector: 'ox-monitoring-tip',
  imports: [Button],
  template: `
    @if (pointer.tip(); as tip) {
      <div #card class="card" [class.pinned]="tip.pinned" [attr.role]="tip.pinned ? 'dialog' : null" [attr.aria-label]="tip.pinned ? 'At ' + time() : null" [attr.aria-hidden]="tip.pinned ? null : true" [style.left.px]="spot().x" [style.top.px]="spot().y" (keydown.escape)="$event.stopPropagation(); pointer.unpin()">
        <header><strong>{{ time() }}</strong>@if (tip.pinned) { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" ariaLabel="Close" (onClick)="pointer.unpin()" /> }</header>
        @for (row of tip.rows; track row.id) { <div class="row"><i [style.background]="row.colour"></i><span class="name">{{ row.name }}</span><span class="value">{{ row.text }}</span></div> }
        @for (mark of tip.marks; track $index) { <div class="mark"><i [class]="mark.icon" aria-hidden="true"></i><span>{{ mark.text }}</span></div> }
        @if (tip.pinned) {
          <footer>
            @if (desk.edits()) { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-align-left" label="Log of this moment" (onClick)="log(tip.at, tip.service)" /> }
            @if (desk.edits() && current.board()) { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-flag" label="Add a mark" (onClick)="mark(tip.at)" /> }
          </footer>
        }
      </div>
    }
  `,
  styles: `
    :host { position: absolute; inset: 0; z-index: 1100; pointer-events: none; }
    .card { position: absolute; box-sizing: border-box; min-width: 9rem; max-width: min(22rem, 92vw); padding: 0.5rem 0.75rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-overlay-popover-border-radius); background: var(--p-overlay-popover-background); color: var(--p-overlay-popover-color); box-shadow: var(--p-overlay-popover-shadow); font-size: 0.8125rem; line-height: 1.375rem; pointer-events: none; }
    .pinned { pointer-events: auto; }
    header { display: flex; align-items: center; justify-content: space-between; gap: 1rem; font-variant-numeric: tabular-nums; }
    .row { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 0.5rem; }
    .row i { width: 0.625rem; height: 0.625rem; border-radius: 2px; }
    .name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .value { margin-inline-start: 0.75rem; font-weight: 600; font-variant-numeric: tabular-nums; }
    .mark { display: flex; align-items: baseline; gap: 0.5rem; margin-top: 0.25rem; color: var(--p-text-muted-color); }
    .mark i { font-size: 0.75rem; }
    footer { display: grid; justify-items: start; margin: 0.375rem -0.5rem -0.25rem; padding-top: 0.25rem; border-top: 1px solid var(--p-content-border-color); }
  `,
  host: { '(document:pointerdown)': 'away($event)' },
})
export class TipCard {
  protected readonly pointer = inject(Pointer);
  protected readonly desk = inject(Desk);
  protected readonly current = inject(Current);
  private readonly clock = inject(Clock);
  private readonly explorer = inject(Explorer);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly card = viewChild<ElementRef<HTMLElement>>('card');
  private readonly size = signal({ width: 200, height: 100 });
  protected readonly time = computed(() => tipTime(this.pointer.tip()?.at ?? 0, this.clock.zone()));
  /** Beside the pointer, on the side where there is room. */
  protected readonly spot = computed(() => {
    const tip = this.pointer.tip();
    if (!tip) return { x: 0, y: 0 };
    const { width, height } = this.size();
    const box = this.host.nativeElement.getBoundingClientRect();
    const [left, top] = [tip.left - box.left, tip.top - box.top];
    const x = left + 16 + width > box.width ? left - 16 - width : left + 16;
    return { x: Math.max(4, x), y: Math.max(4, Math.min(box.height - height - 4, top + 16)) };
  });

  constructor() {
    let before: Element | null = null;
    afterRenderEffect(() => {
      const card = this.card()?.nativeElement;
      const pinned = this.pointer.tip()?.pinned;
      if (card) this.size.set({ width: card.offsetWidth, height: card.offsetHeight });
      if (pinned && card && !before) {
        before = document.activeElement;
        card.querySelector<HTMLElement>('footer button, header button')?.focus({ preventScroll: true });
      } else if (!pinned && before) {
        if (!document.activeElement || document.activeElement === document.body) (before as HTMLElement).focus?.({ preventScroll: true });
        before = null;
      }
    });
  }
  protected away({ target }: PointerEvent): void {
    // A press on a chart is for the chart: it lets go of the card itself.
    if (this.pointer.tip()?.pinned && !this.host.nativeElement.contains(target as Node) && !(target as Element).closest?.('ox-monitoring-chart')) this.pointer.unpin();
  }
  protected log(at: number, service: string | null): void {
    this.pointer.unpin();
    this.explorer.showLog(at, service);
  }
  protected mark(at: number): void {
    this.pointer.unpin();
    this.current.marking.set({ at });
  }
}
