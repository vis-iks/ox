import { CdkDropListGroup } from '@angular/cdk/drag-drop';
import { Component, DestroyRef, ElementRef, afterNextRender, computed, inject, signal } from '@angular/core';
import { type DockSplitterChange, OxDockSplitter } from 'optimus-ext/dock-splitter';
import { Desk } from './desk';
import { PaneView } from './pane-view';
import { type Box, type PlacedSplit, placeAll } from './panes';

/** All panes, each in its place, with a line to drag between them. On a phone only the one you work in. */
@Component({
  selector: 'ox-notes-work',
  imports: [CdkDropListGroup, OxDockSplitter, PaneView],
  template: `
    <div class="area" cdkDropListGroup>
      @for (own of panes(); track own.pane.id) {
        <section class="pane" [class.active]="own.pane.id === desk.pane().id && panes().length > 1" [hidden]="desk.phone() && own.pane.id !== desk.pane().id" aria-label="Pane" [style.left.%]="own.box.x * 100" [style.top.%]="own.box.y * 100" [style.width.%]="own.box.width * 100" [style.height.%]="own.box.height * 100" (pointerdown)="desk.focus(own.pane.id)" (focusin)="desk.focus(own.pane.id)">
          <ox-notes-pane [pane]="own.pane" [corner]="!desk.phone() && own.box.y === 0 && own.box.x + own.box.width > 0.999" />
        </section>
      }
      @if (!desk.phone()) {
        @for (own of placed().splits; track own.split.id) {
          <ox-dock-splitter [axis]="own.split.way === 'row' ? 'x' : 'y'" [collapsible]="false" [size]="length(own) * own.split.share" [min]="length(own) * 0.15" [max]="length(own) * 0.85" label="Width of the panes" [valueText]="percent(own.split.share)" (onChange)="share(own, $event)" [style.left.px]="line(own).x" [style.top.px]="line(own).y" [style.width.px]="own.split.way === 'row' ? null : own.box.width * size().width" [style.height.px]="own.split.way === 'row' ? own.box.height * size().height : null" />
        }
      }
    </div>
  `,
  styles: `
    :host { display: block; position: relative; flex: 1; min-width: 0; min-height: 0; }
    .area { position: absolute; inset: 0; overflow: clip; }
    .pane { position: absolute; box-sizing: border-box; min-width: 0; overflow: clip; }
    ox-dock-splitter { position: absolute; z-index: 3; }
  `,
})
export class WorkArea {
  protected readonly desk = inject(Desk);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly size = signal({ width: 0, height: 0 });
  protected readonly placed = computed(() => placeAll(this.desk.layout()));
  protected readonly panes = computed(() => (this.desk.phone() ? this.placed().panes.map(({ pane }) => ({ pane, box: { x: 0, y: 0, width: 1, height: 1 } satisfies Box })) : this.placed().panes));

  constructor() {
    const gone = inject(DestroyRef);
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      const watch = new ResizeObserver(([{ contentRect: { width, height } }]) => this.size.set({ width, height }));
      watch.observe(this.element);
      gone.onDestroy(() => watch.disconnect());
    });
  }
  /** How long the two parts of a split are together. */
  protected length({ split, box }: PlacedSplit): number {
    return split.way === 'row' ? box.width * this.size().width : box.height * this.size().height;
  }
  protected line({ split, box }: PlacedSplit): { readonly x: number; readonly y: number } {
    const { width, height } = this.size();
    return split.way === 'row' ? { x: (box.x + box.width * split.share) * width, y: box.y * height } : { x: box.x * width, y: (box.y + box.height * split.share) * height };
  }
  protected percent(share: number): string {
    return `${Math.round(share * 100)} percent`;
  }
  protected share(own: PlacedSplit, change: DockSplitterChange): void {
    if (this.length(own)) this.desk.share(own.split.id, change.size / this.length(own));
  }
}
