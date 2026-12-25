import { Component, computed, inject, input, signal } from '@angular/core';
import { type Axis, pulled } from './axis';
import { Issues } from './issues';
import type { Issue } from './model';
import { Project } from './project';
import { count, daysBetween, shortDay } from './words';

/** An epic on the timeline. Pull it, or one end of it; with the keyboard the arrows move it a day and Shift pulls the end. */
@Component({
  selector: 'ox-tracker-epic-bar',
  template: `
    @let own = shown();
    <button
      type="button" class="bar" [class.busy]="!!drag()" [style.--color]="epic().color" [style.left.px]="left()" [style.width.px]="width()"
      [attr.aria-label]="epic().title + ', ' + day(own.from) + ' to ' + day(own.to) + ', ' + share() + ' percent finished'" [title]="day(own.from) + ' to ' + day(own.to) + ', ' + length()"
      (pointerdown)="grab($event)" (pointermove)="pull($event)" (pointerup)="release()" (pointercancel)="drag.set(null)" (click)="open()"
      (keydown.arrowLeft)="step($event, -1)" (keydown.arrowRight)="step($event, 1)" (keydown.shift.arrowLeft)="step($event, -1, 'to')" (keydown.shift.arrowRight)="step($event, 1, 'to')"
    >
      <span class="done" [style.width.%]="share()"></span><span class="text">{{ epic().title }}</span>
      <span class="end first" data-part="from"></span><span class="end last" data-part="to"></span>
    </button>
    @if (drag()) { <span class="days" [style.left.px]="left()">{{ day(own.from) }} to {{ day(own.to) }}</span> }
  `,
  styles: `
    :host { display: block; }
    .bar { position: absolute; top: 0.375rem; display: flex; align-items: center; height: 1.75rem; box-sizing: border-box; padding: 0 0.625rem; border: 0; border-radius: var(--p-content-border-radius); background: color-mix(in srgb, var(--color) 22%, var(--p-content-background)); color: var(--p-text-color); font: inherit; font-size: 0.8125rem; font-weight: 500; text-align: start; cursor: grab; touch-action: none; overflow: clip; }
    .bar.busy { z-index: 1; cursor: grabbing; box-shadow: var(--p-overlay-popover-shadow); }
    .bar:focus-visible { outline: var(--p-focus-ring-width) var(--p-focus-ring-style) var(--p-focus-ring-color); outline-offset: var(--p-focus-ring-offset); box-shadow: var(--p-focus-ring-shadow); }
    .done { position: absolute; inset: 0 auto 0 0; background: color-mix(in srgb, var(--color) 32%, transparent); }
    /* The name stays in view when the bar began before what you see. */
    .text { position: sticky; inset-inline-start: calc(var(--names) + 0.625rem); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; pointer-events: none; }
    .end { position: absolute; inset-block: 0; width: 0.5rem; cursor: ew-resize; }
    .end.first { left: 0; }
    .end.last { right: 0; }
    .bar:hover .end::after { position: absolute; inset: 0.4375rem 0.1875rem; border-radius: 1px; background: var(--color); content: ''; }
    .days { position: absolute; top: -1.375rem; z-index: 2; padding: 0.125rem 0.5rem; border-radius: var(--p-content-border-radius); background: var(--p-tooltip-background, var(--p-surface-700)); color: var(--p-tooltip-color, var(--p-surface-0)); font-size: 0.75rem; white-space: nowrap; }
  `,
})
export class EpicBar {
  private readonly issues = inject(Issues);
  private readonly project = inject(Project);
  readonly epic = input.required<Issue>();
  readonly axis = input.required<Axis>();
  protected readonly day = shortDay;
  protected readonly drag = signal<{ readonly part: 'all' | 'from' | 'to'; readonly x: number; readonly days: number } | null>(null);
  private readonly moved = signal(false);
  private readonly own = computed(() => ({ from: this.epic().from!, to: this.epic().to! }));
  protected readonly shown = computed(() => (this.drag() ? pulled(this.own(), this.drag()!.part, this.drag()!.days) : this.own()));
  protected readonly left = computed(() => daysBetween(this.axis().from, this.shown().from) * this.axis().perDay);
  protected readonly width = computed(() => (daysBetween(this.shown().from, this.shown().to) + 1) * this.axis().perDay);
  protected readonly length = computed(() => count(daysBetween(this.shown().from, this.shown().to) + 1, 'day'));
  protected readonly share = computed(() => {
    const own = this.issues.under(this.epic().key);
    return own.length ? Math.round((own.filter((issue) => this.issues.isDone(issue)).length / own.length) * 100) : 0;
  });

  protected grab(event: PointerEvent): void {
    if (event.button) return;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    this.moved.set(false);
    this.drag.set({ part: ((event.target as HTMLElement).dataset['part'] as 'from' | 'to' | undefined) ?? 'all', x: event.clientX, days: 0 });
  }
  protected pull(event: PointerEvent): void {
    const drag = this.drag();
    if (!drag) return;
    const days = Math.round((event.clientX - drag.x) / this.axis().perDay);
    if (days) this.moved.set(true);
    if (days !== drag.days) this.drag.set({ ...drag, days });
  }
  protected release(): void {
    const next = this.shown();
    const { days } = this.drag() ?? { days: 0 };
    this.drag.set(null);
    if (days) this.issues.set([this.epic().key], next, `${this.epic().title}: ${shortDay(next.from)} to ${shortDay(next.to)}`);
  }
  /** Letting go after pulling is a click for the browser, but not for you. */
  protected open(): void {
    if (!this.moved()) this.project.open(this.epic().key);
    this.moved.set(false);
  }
  protected step(event: Event, days: number, part: 'all' | 'to' = 'all'): void {
    event.preventDefault();
    this.issues.change([this.epic().key], pulled(this.own(), part, days));
  }
}
