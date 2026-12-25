import { Component, ElementRef, computed, inject, input, output, viewChild } from '@angular/core';
import type { Tone } from './model';
import { Pointer } from './pointer';
import { HERE, clock, timeTicks } from './words';

export interface StateSpan {
  readonly from: number;
  readonly to: number;
  readonly text: string;
  readonly tone: Tone;
}
export interface StateRow {
  readonly id: string;
  readonly name: string;
  readonly spans: readonly StateSpan[];
}
const FILLS: Readonly<Record<Tone, string>> = { good: 'var(--p-green-500)', warn: 'var(--p-amber-500)', bad: 'var(--p-red-500)', info: 'var(--p-blue-500)', none: 'var(--p-surface-500)' };

/** What state something was in, and from when until when: a row for each. The line at the pointer is the one of the charts. */
@Component({
  selector: 'ox-monitoring-state-bars',
  template: `
    @for (row of rows(); track row.id) {
      <span class="name" [title]="row.name" [style.grid-row]="$index + 1">{{ row.name }}</span>
      <div class="track" role="img" [attr.aria-label]="spoken(row)" [style.grid-row]="$index + 1">
        @for (own of row.spans; track own.from) { <span class="span" [class.calm]="own.tone === 'good' || own.tone === 'none'" [style.left.%]="share(own.from)" [style.width.%]="share(own.to) - share(own.from)" [style.--fill]="fills[own.tone]"><span>{{ own.text }}</span></span> }
      </div>
    }
    <div #over class="over" [style.grid-row]="'1 / ' + (rows().length + 1)" (pointermove)="move($event)" (pointerleave)="pointer.leave()" (click)="pressed.emit(timeAt($event))">
      @if (line() !== null) { <i [style.left.%]="line()"></i> }
    </div>
    @if (axis()) { <div class="axis" aria-hidden="true" [style.grid-row]="rows().length + 1">@for (tick of ticks(); track tick.at) { <span [style.left.%]="share(tick.at)">{{ tick.text }}</span> }</div> }
  `,
  styles: `
    :host { container-type: inline-size; display: grid; grid-template-columns: fit-content(8rem) minmax(0, 1fr); grid-template-rows: repeat(var(--rows), minmax(1.375rem, 2.25rem)) auto; align-content: start; gap: 0.25rem 0.625rem; min-width: 0; font-size: 0.8125rem; }
    .name { grid-column: 1; align-self: center; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .track { position: relative; grid-column: 2; overflow: hidden; border-radius: var(--p-border-radius-sm); background: var(--p-content-hover-background); }
    .span { position: absolute; inset-block: 0; box-sizing: border-box; display: flex; align-items: center; container-type: inline-size; border-inline-start: 1px solid var(--p-content-background); background: light-dark(color-mix(in srgb, var(--fill) 78%, var(--p-surface-0)), color-mix(in srgb, var(--fill) 60%, var(--p-surface-950))); color: light-dark(var(--p-surface-950), var(--p-surface-0)); font-weight: 500; }
    .span.calm { background: color-mix(in srgb, var(--fill) 20%, var(--p-content-background)); color: var(--p-text-color); font-weight: 400; }
    .span > span { padding-inline: 0.375rem; overflow: hidden; white-space: nowrap; }
    @container (max-width: 2.5rem) { .span > span { display: none; } }
    .over { position: relative; z-index: 1; grid-column: 2; cursor: crosshair; }
    .over i { position: absolute; inset-block: 0; width: 1px; background: var(--p-text-muted-color); pointer-events: none; }
    .axis { position: relative; grid-column: 2; height: 1.25rem; overflow: hidden; color: var(--p-text-muted-color); font-size: 0.6875rem; }
    .axis span { position: absolute; transform: translateX(-50%); white-space: nowrap; }
  `,
  host: { '[style.--rows]': 'rows().length || 1' },
})
export class StateBars {
  protected readonly pointer = inject(Pointer);
  readonly rows = input.required<readonly StateRow[]>();
  readonly from = input.required<number>();
  readonly to = input.required<number>();
  readonly zone = input(HERE);
  readonly axis = input(true);
  /** A moment was pressed. */
  readonly pressed = output<number>();
  protected readonly fills = FILLS;
  private readonly over = viewChild.required<ElementRef<HTMLElement>>('over');
  protected readonly ticks = computed(() => timeTicks(this.from(), this.to(), 6, this.zone()).filter(({ at }) => this.share(at) > 4 && this.share(at) < 96));
  protected readonly line = computed(() => {
    const at = this.pointer.at();
    return at === null || at < this.from() || at > this.to() ? null : this.share(at);
  });

  protected share(at: number): number {
    return Math.min(100, Math.max(0, ((at - this.from()) / (this.to() - this.from())) * 100));
  }
  protected spoken({ name, spans }: StateRow): string {
    return `${name}: ${spans.slice(-6).map(({ text, from }) => `${text} since ${clock(from, this.zone())}`).join(', then ') || 'nothing known'}`;
  }
  protected timeAt(event: MouseEvent): number {
    const { left, width } = this.over().nativeElement.getBoundingClientRect();
    return this.from() + ((event.clientX - left) / width) * (this.to() - this.from());
  }
  protected move(event: PointerEvent): void {
    if (this.pointer.tip()?.pinned) return;
    const at = this.timeAt(event);
    const { top, height } = this.over().nativeElement.getBoundingClientRect();
    const row = this.rows()[Math.min(this.rows().length - 1, Math.floor(((event.clientY - top) / height) * this.rows().length))];
    const own = row?.spans.find(({ from, to }) => at >= from && at < to);
    this.pointer.at.set(at);
    this.pointer.tip.set(!own ? null : { at, left: event.clientX, top: event.clientY, pinned: false, service: null, marks: [], rows: [{ id: row.id, name: row.name, colour: this.fills[own.tone], text: own.text }, { id: 'time', name: `${clock(own.from, this.zone())} – ${clock(own.to, this.zone())}`, colour: 'transparent', text: '' }] });
  }
}
