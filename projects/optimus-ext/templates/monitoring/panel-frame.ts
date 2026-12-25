import { Component, computed, inject, input, output } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { Arrange } from './arrange';
import { Clock } from './clock';
import { Current } from './current';
import type { Shown } from './grid';
import { PanelActions } from './panel-actions';
import { PanelBody } from './panel-body';

/** A panel with its title and its menu. While you change the dashboard you can drag it by its title and at its corner. */
@Component({
  selector: 'ox-monitoring-panel',
  imports: [Button, PanelBody, Tooltip],
  template: `
    @let own = shown().panel;
    <section [attr.aria-label]="title()" (pointerenter)="actions.over.set(shown())" (focusin)="actions.over.set(shown())" (pointerleave)="left()">
      <header [class.grab]="movable()" (pointerdown)="movable() && arrange.start($event, own, row(), 'move')">
        @if (movable()) { <button type="button" class="handle" [attr.aria-label]="'Move ' + title() + ' with the arrow keys; with Shift they change its size'" title="Drag, or use the arrow keys" (keydown)="arrange.key($event, own, row())"><i class="pi pi-ellipsis-v" aria-hidden="true"></i><i class="pi pi-ellipsis-v" aria-hidden="true"></i></button> }
        <h3 [title]="title()">{{ own.title ? title() : '' }}</h3>
        @if (own.note) { <button type="button" class="note" [attr.aria-label]="'About ' + title() + ': ' + own.note" [pTooltip]="own.note" tooltipPosition="top"><i class="pi pi-info-circle" aria-hidden="true"></i></button> }
        <span class="grow"></span>
        @if (own.repeat && current.editing()) { <span class="repeat" [title]="'There is one for each ' + own.repeat"><i class="pi pi-clone" aria-hidden="true"></i>{{ shown().of?.value }}</span> }
        <p-button class="more" size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-ellipsis-h" [ariaLabel]="'Menu of ' + title()" (onClick)="menu.emit({ event: $event, shown: shown() })" (pointerdown)="$event.stopPropagation()" />
      </header>
      <div class="body"><ox-monitoring-body [panel]="own" [span]="clock.span()" [values]="values()" [marks]="current.marks()" [zone]="clock.zone()" (zoomed)="clock.zoom($event.from, $event.to)" /></div>
      @if (movable()) { <span class="corner" aria-hidden="true" (pointerdown)="arrange.start($event, own, row(), 'size')"></span> }
    </section>
  `,
  styles: `
    :host { display: grid; grid-template: minmax(0, 1fr) / minmax(0, 1fr); min-width: 0; min-height: 0; }
    section { position: relative; display: flex; flex-direction: column; box-sizing: border-box; min-width: 0; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: var(--p-content-background); overflow: clip; }
    header { display: flex; align-items: center; gap: 0.375rem; min-width: 0; height: 2.25rem; flex: none; padding: 0 0.75rem; }
    header.grab { cursor: grab; touch-action: none; user-select: none; }
    h3 { margin: 0; overflow: hidden; font-size: 0.875rem; font-weight: 600; line-height: 1.25rem; text-overflow: ellipsis; white-space: nowrap; }
    .grow { flex: 1; }
    .note, .handle { display: inline-flex; flex: none; padding: 0.25rem; border: 0; border-radius: var(--p-content-border-radius); background: none; color: var(--p-text-muted-color); cursor: default; outline-color: transparent; }
    .handle { margin-inline-start: -0.375rem; cursor: grab; }
    .handle i { width: 0.375rem; font-size: 0.75rem; }
    :is(.note, .handle):focus-visible { outline: var(--p-focus-ring-width) var(--p-focus-ring-style) var(--p-focus-ring-color); box-shadow: var(--p-focus-ring-shadow); }
    .note i { font-size: 0.8125rem; }
    .repeat { display: inline-flex; align-items: center; gap: 0.25rem; color: var(--p-text-muted-color); font-size: 0.75rem; }
    .repeat i { font-size: 0.6875rem; }
    .more { position: absolute; top: 0; inset-inline-end: 0; display: flex; align-items: center; height: 2.25rem; padding-inline: 0.75rem 0.25rem; background: linear-gradient(to right, transparent, var(--p-content-background) 0.75rem); }
    @media (hover: hover) { section:not(:hover, :focus-within) .more { opacity: 0; } }
    @media (hover: none) { header { padding-inline-end: 2.25rem; } }
    .body { flex: 1; min-height: 0; padding: 0 0.75rem 0.5rem; }
    .corner { position: absolute; inset-block-end: 0; inset-inline-end: 0; width: 1.25rem; height: 1.25rem; cursor: nwse-resize; touch-action: none; }
    .corner::after { content: ''; position: absolute; inset-block-end: 0.25rem; inset-inline-end: 0.25rem; width: 0.5rem; height: 0.5rem; border: solid var(--p-text-muted-color); border-width: 0 2px 2px 0; }
  `,
  host: { '[attr.data-panel]': 'shown().key' },
})
export class PanelFrame {
  protected readonly actions = inject(PanelActions);
  protected readonly arrange = inject(Arrange);
  protected readonly clock = inject(Clock);
  protected readonly current = inject(Current);
  readonly shown = input.required<Shown>();
  readonly row = input.required<string>();
  /** Alone on the screen it cannot be moved. */
  readonly fixed = input(false);
  readonly menu = output<{ readonly event: Event; readonly shown: Shown }>();
  protected readonly movable = computed(() => this.current.editing() && !this.fixed() && this.shown().key === this.shown().panel.id);
  protected readonly values = computed(() => this.actions.valuesFor(this.shown()));
  protected readonly title = computed(() => this.actions.titleOf(this.shown()));

  protected left(): void {
    if (this.actions.over()?.key === this.shown().key) this.actions.over.set(null);
  }
}
