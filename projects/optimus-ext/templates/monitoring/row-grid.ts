import { Component, DestroyRef, ElementRef, afterNextRender, computed, inject, input, output, viewChild } from '@angular/core';
import { Arrange } from './arrange';
import { Current } from './current';
import { type Shown, spread } from './grid';
import type { Section } from './model';
import { PanelFrame } from './panel-frame';

/** The panels of one row, on a grid of 24 columns. In a narrow place they are under each other. */
@Component({
  selector: 'ox-monitoring-grid',
  imports: [PanelFrame],
  template: `
    <div #grid class="grid" [class.empty]="!all().length">
      @for (own of all(); track own.key) {
        @let held = moving()?.id === own.panel.id;
        @if (held) { <div class="landing" [style.grid-area]="areaOf(own)"></div> }
        <ox-monitoring-panel [class]="'cell ' + own.panel.kind" [class.held]="held && moving()!.way === 'move'" [style.grid-area]="areaOf(own)" [style.--rows]="own.spot.h" [style.translate]="held ? moving()!.float.x + 'px ' + moving()!.float.y + 'px' : null" [shown]="own" [row]="section().id" (menu)="menu.emit($event)" />
      } @empty { <p>{{ current.editing() ? 'Drag a panel here, or add one' : 'Nothing in this row yet' }}</p> }
    </div>
  `,
  styles: `
    :host { display: block; container-type: inline-size; }
    .grid { display: grid; grid-template-columns: repeat(24, minmax(0, 1fr)); grid-auto-rows: 24px; gap: 8px; }
    .landing { border: 1px dashed var(--p-primary-color); border-radius: var(--p-content-border-radius); background: color-mix(in srgb, var(--p-primary-color) 8%, transparent); }
    .held { z-index: 5; box-shadow: var(--p-overlay-popover-shadow); opacity: 0.92; pointer-events: none; }
    p { grid-column: 1 / -1; grid-row: span 2; margin: 0; padding: 1rem; color: var(--p-text-muted-color); }
    @container (max-width: 44rem) {
      .cell { grid-area: auto / 1 / span var(--rows) / -1 !important; }
      .cell.number { grid-area: span 4 / span 12 !important; }
      .cell.gauge { grid-area: span 7 / span 12 !important; }
    }
  `,
})
export class RowGrid {
  private readonly arrange = inject(Arrange);
  protected readonly current = inject(Current);
  readonly section = input.required<Section>();
  readonly menu = output<{ readonly event: Event; readonly shown: Shown }>();
  private readonly grid = viewChild.required<ElementRef<HTMLElement>>('grid');
  protected readonly moving = this.arrange.moving;
  protected readonly all = computed(() => spread(this.arrange.panelsOf(this.section()), this.current.values()));

  constructor() {
    const gone = inject(DestroyRef);
    afterNextRender(() => gone.onDestroy(this.arrange.add(this.section().id, this.grid().nativeElement)));
  }
  protected areaOf({ spot: { x, y, w, h } }: Shown): string {
    return `${y + 1} / ${x + 1} / span ${h} / span ${w}`;
  }
}
