import { Component, DestroyRef, ElementRef, afterRenderEffect, booleanAttribute, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { UIChart } from '@openng/optimus-ui/chart';
import { type ChartLine, type Heat, frameOf } from './chart-frame';
import { type Drawing, type Over, drawOver, drawUnder } from './chart-marks';
import { Ink, TONES } from './colours';
import type { Mark, MarkKind, Threshold, UnitId } from './model';
import { Pointer, type TipRow } from './pointer';
import { format } from './units';
import { HERE, clock, exactClock, listed, moment } from './words';

export const MARK_LOOKS: Readonly<Record<MarkKind, { readonly name: string; readonly icon: string; readonly colour: string }>> = {
  deploy: { name: 'Deploys', icon: 'pi pi-upload', colour: 'light-dark(var(--p-indigo-500), var(--p-indigo-400))' },
  incident: { name: 'Incidents', icon: 'pi pi-bolt', colour: 'light-dark(var(--p-red-500), var(--p-red-400))' },
  note: { name: 'Notes', icon: 'pi pi-comment', colour: 'light-dark(var(--p-teal-600), var(--p-teal-400))' },
};
/** So many rows fit in the card at the pointer. */
const ROWS = 10;

/**
 * Numbers over time, drawn by chart.js. The line at the pointer is shared with every other chart, dragging looks
 * closer at a part of the time, and the arrow keys go through the moments.
 */
@Component({
  selector: 'ox-monitoring-chart',
  imports: [UIChart],
  template: `
    <div #plot class="plot" role="slider" [attr.tabindex]="still() ? -1 : 0" [attr.aria-label]="label() + ', a chart. Arrow keys go through the moments'" aria-valuemin="0" [attr.aria-valuemax]="times().length - 1" [attr.aria-valuenow]="index() ?? times().length - 1" [attr.aria-valuetext]="spoken()"
      [class.grip]="gripped()" (pointermove)="move($event)" (pointerdown)="down($event)" (pointerup)="up($event)" (pointercancel)="drag.set(null)" (pointerleave)="leave()" (keydown)="keys($event)" (blur)="leave()">
      <p-chart aria-hidden="true" type="line" width="100%" height="100%" [data]="start" [options]="start" [plugins]="plugins" />
    </div>
  `,
  styles: `
    :host { display: block; position: relative; min-width: 0; min-height: 0; height: 100%; }
    .plot { position: absolute; inset: 0; border-radius: var(--p-content-border-radius); touch-action: pan-y; cursor: crosshair; outline-color: transparent; }
    .plot:focus-visible { outline: var(--p-focus-ring-width) var(--p-focus-ring-style) var(--p-focus-ring-color); box-shadow: var(--p-focus-ring-shadow); }
    .grip { cursor: ns-resize; }
    p-chart { pointer-events: none; }
  `,
})
export class TimeChart {
  private readonly ink = inject(Ink);
  private readonly pointer = inject(Pointer);
  readonly label = input.required<string>();
  readonly times = input.required<readonly number[]>();
  readonly from = input.required<number>();
  readonly to = input.required<number>();
  readonly lines = input<readonly ChartLine[]>([]);
  readonly heat = input<Heat | null>(null);
  readonly stack = input(false, { transform: booleanAttribute });
  readonly min = input<number | null>(null);
  readonly max = input<number | null>(null);
  readonly unit = input<UnitId>('plain');
  readonly decimals = input<number | null>(null);
  private readonly text = computed(() => (value: number): string => format(value, this.unit(), this.decimals()));
  readonly limits = input<readonly Threshold[]>([]);
  readonly limitStyle = input<'off' | 'line' | 'area'>('off');
  readonly marks = input<readonly Mark[]>([]);
  readonly zone = input(HERE);
  /** The service it is about, for the way to the log. */
  readonly service = input<string | null>(null);
  /** Nothing to press: a small chart in a list. */
  readonly still = input(false, { transform: booleanAttribute });
  /** The first limit can be dragged. */
  readonly movable = input(false, { transform: booleanAttribute });
  readonly zoomed = output<{ readonly from: number; readonly to: number }>();
  readonly limited = output<number>();

  protected readonly start = {};
  private readonly plot = viewChild.required<ElementRef<HTMLElement>>('plot');
  private readonly view = viewChild.required(UIChart);
  private readonly width = signal(500);
  /** The part that is being dragged over, in time. */
  protected readonly drag = signal<{ readonly from: number; readonly to: number; readonly x: number } | null>(null);
  protected readonly gripped = signal(false);
  private readonly holding = signal(false);
  protected readonly index = computed(() => {
    const [at, times] = [this.pointer.at(), this.times()];
    if (at === null || !times.length) return null;
    const own = Math.round((at - times[0]) / this.step());
    return own >= 0 && own < times.length ? own : null;
  });
  private readonly step = computed(() => (this.times().length > 1 ? this.times()[1] - this.times()[0] : 60_000));

  private readonly frame = computed(() => frameOf({
    times: this.times(), from: this.from(), to: this.to(), zone: this.zone(), lines: this.lines().map((own) => ({ ...own, colour: this.ink.of(own.colour) })), heat: this.heat(), stack: this.stack(), min: this.min(), max: this.max(), text: this.text(), unit: this.unit(), width: this.width(),
    reach: this.limitStyle() === 'off' || !this.limits().length ? null : this.movable() ? this.limits()[0].from * 1.15 : Math.max(...this.limits().map(({ from }) => from)) * 1.05,
    ink: { text: this.ink.of('var(--p-text-muted-color)'), grid: this.ink.of('var(--p-content-border-color)', 0.7), font: getComputedStyle(document.body).fontFamily, heat: (share) => this.ink.of('light-dark(var(--p-blue-700), var(--p-blue-400))', share) },
  }));
  private readonly over = computed<Over>(() => {
    const at = this.index();
    const limits = [...this.limits()].sort((a, b) => a.from - b.from);
    return {
      limits: limits.map(({ from, tone }, own) => ({ from, until: limits[own + 1]?.from ?? null, colour: this.ink.of(TONES[tone === 'none' ? (limits[own - 1]?.tone ?? tone) : tone]), fill: tone === 'none' ? 'transparent' : this.ink.of(TONES[tone], 0.12) })),
      limitStyle: this.limitStyle(),
      marks: this.still() ? [] : this.marks().filter(({ at: when, until }) => when <= this.to() && (until ?? when) >= this.from()).map(({ at: when, until, kind }) => ({ at: when, until, colour: this.ink.of(MARK_LOOKS[kind].colour), fill: this.ink.of(MARK_LOOKS[kind].colour, 0.1) })),
      at: at === null ? null : this.times()[at],
      dots: at === null || this.heat() ? [] : this.stacked(at),
      select: this.drag(),
      ink: { line: this.ink.of('var(--p-text-muted-color)'), ground: this.ink.of('var(--p-content-background)'), select: this.ink.of('var(--p-primary-color)', 0.18) },
    };
  });
  /** Before the first numbers are in there are no scales to draw on. */
  protected readonly plugins = [{ id: 'over', beforeDatasetsDraw: (chart: Drawing) => void (chart.scales['y'] && drawUnder(chart, this.over())), afterDatasetsDraw: (chart: Drawing) => void (chart.scales['y'] && drawOver(chart, this.over())) }];
  /** What a screen reader says: the moment the pointer is at, or how it is now. */
  protected readonly spoken = computed(() => {
    const at = this.index() ?? this.times().length - 1;
    if (at < 0) return 'Nothing to show';
    const rows = this.rowsAt(at, null);
    return `${clock(this.times()[at], this.zone())}: ${rows.length ? listed(rows.slice(0, 6).map(({ name, text }) => `${name} ${text}`)) : 'nothing'}`;
  });

  constructor() {
    const watch = new ResizeObserver(([{ contentRect }]) => this.width.set(Math.round(contentRect.width / 20) * 20));
    afterRenderEffect(() => watch.observe(this.plot().nativeElement));
    inject(DestroyRef).onDestroy(() => watch.disconnect());
    // The chart that is there takes the new numbers: making another one with every refresh would flicker.
    afterRenderEffect(() => {
      const chart = this.view().chart as Drawing | null;
      const { data, options } = this.frame();
      if (!chart) return;
      chart.data = data;
      chart.options = options;
      chart.update('none');
    });
    afterRenderEffect(() => {
      this.over();
      const chart = this.view().chart as Drawing | null;
      if (chart?.chartArea) chart.draw();
    });
  }

  private get chart(): Drawing {
    return this.view().chart as Drawing;
  }
  /** Where the dots go: on top of each other when the lines are. */
  private stacked(at: number): readonly { readonly value: number; readonly colour: string }[] {
    let sum = 0;
    return this.lines().filter(({ draw }) => draw !== 'bars').flatMap(({ values, colour, dashed }) => {
      const own = values[at];
      if (own === null || own === undefined) return [];
      if (this.stack() && !dashed) sum += own;
      return [{ value: this.stack() && !dashed ? sum : own, colour: this.ink.of(colour) }];
    });
  }
  private rowsAt(at: number, y: number | null): readonly TipRow[] {
    const heat = this.heat();
    if (!heat) {
      const rows = this.lines().flatMap(({ id, name, colour, values }) => (values[at] === null || values[at] === undefined ? [] : [{ id, name, colour, value: values[at]! }])).sort((a, b) => b.value - a.value);
      const shown = rows.slice(0, ROWS).map(({ id, name, colour, value }) => ({ id, name, colour, text: this.text()(value) }));
      return rows.length > ROWS ? [...shown, { id: 'more', name: `${rows.length - ROWS} more`, colour: 'transparent', text: '' }] : shown;
    }
    const step = (row: number): TipRow => ({ id: `${row}`, name: heat.edges[row + 1] === Infinity ? `Over ${this.text()(heat.edges[row])}` : `${this.text()(heat.edges[row])} to ${this.text()(heat.edges[row + 1])}`, colour: 'light-dark(var(--p-blue-700), var(--p-blue-400))', text: String(Math.round(heat.rows[row][at])) });
    if (y !== null && y >= 0 && y < heat.rows.length) return [step(Math.floor(y))];
    return heat.rows.map((_, row) => step(row)).filter(({ text }) => text !== '0').reverse();
  }

  private timeAt(event: PointerEvent): number {
    const { left } = this.plot().nativeElement.getBoundingClientRect();
    return this.chart.scales['x'].getValueForPixel(event.clientX - left) ?? this.from();
  }
  private valueAt(event: PointerEvent): number {
    const { top } = this.plot().nativeElement.getBoundingClientRect();
    return this.chart.scales['y'].getValueForPixel(event.clientY - top) ?? 0;
  }
  private nearLimit(event: PointerEvent): boolean {
    if (!this.movable() || !this.limits().length) return false;
    const { top } = this.plot().nativeElement.getBoundingClientRect();
    return Math.abs(this.chart.scales['y'].getPixelForValue(this.limits()[0].from) - (event.clientY - top)) < 9;
  }

  protected move(event: PointerEvent): void {
    if (this.still() || !this.times().length) return;
    if (this.holding()) {
      const { max } = this.chart.scales['y'];
      // As many digits as somebody can aim at.
      const step = 10 ** Math.floor(Math.log10(max || 1) - 1.3);
      return this.limited.emit(Number((Math.round(Math.max(0, this.valueAt(event)) / step) * step).toPrecision(6)));
    }
    this.gripped.set(this.nearLimit(event));
    const time = this.timeAt(event);
    const drag = this.drag();
    if (drag) this.drag.set({ ...drag, to: Math.min(this.to(), Math.max(this.from(), time)) });
    this.show(Math.min(this.times().length - 1, Math.max(0, Math.round((time - this.times()[0]) / this.step()))), event.clientX, event.clientY, this.heat() ? this.valueAt(event) : null);
  }
  private show(at: number, left: number, top: number, y: number | null, pinned = false): void {
    if (this.pointer.tip()?.pinned && !pinned) return;
    const time = this.times()[at];
    if (time === undefined) return;
    const near = Math.max(this.step(), ((this.to() - this.from()) / Math.max(200, this.width())) * 6);
    this.pointer.at.set(time);
    this.pointer.tip.set({
      at: time, left, top, pinned, service: this.service(), rows: this.rowsAt(at, y),
      marks: this.marks().filter(({ at: when, until }) => (until ? time >= when - near && time <= until + near : Math.abs(time - when) <= near)).map(({ kind, text, at: when, until }) => ({ icon: MARK_LOOKS[kind].icon, text: `${text}, ${until ? `${clock(when, this.zone())} – ${clock(until, this.zone())}` : clock(when, this.zone())}` })),
    });
  }
  protected down(event: PointerEvent): void {
    if (this.still() || event.button !== 0) return;
    this.plot().nativeElement.setPointerCapture(event.pointerId);
    if (this.nearLimit(event)) {
      this.holding.set(true);
      return;
    }
    const time = this.timeAt(event);
    this.drag.set({ from: time, to: time, x: event.clientX });
  }
  protected up(event: PointerEvent): void {
    const drag = this.drag();
    this.drag.set(null);
    if (this.holding()) {
      this.holding.set(false);
      return;
    }
    if (!drag) return;
    if (Math.abs(event.clientX - drag.x) > 6) {
      this.pointer.unpin();
      this.zoomed.emit({ from: Math.min(drag.from, drag.to), to: Math.max(drag.from, drag.to) });
    } else if (this.pointer.tip()?.pinned) this.pointer.unpin();
    else this.show(this.index() ?? 0, event.clientX, event.clientY, this.heat() ? this.valueAt(event) : null, true);
  }
  protected leave(): void {
    this.gripped.set(false);
    if (!this.drag()) this.pointer.leave();
  }
  protected keys(event: KeyboardEvent): void {
    const last = this.times().length - 1;
    if (this.still() || last < 0 || event.ctrlKey || event.metaKey || event.altKey) return;
    const now = this.index() ?? last;
    const to = { ArrowLeft: now - (event.shiftKey ? 10 : 1), ArrowRight: now + (event.shiftKey ? 10 : 1), Home: 0, End: last }[event.key];
    const { left, top, height } = this.plot().nativeElement.getBoundingClientRect();
    const spot = (at: number): number => left + this.chart.scales['x'].getPixelForValue(this.times()[at]);
    if (to !== undefined) {
      const at = Math.min(last, Math.max(0, to));
      this.pointer.tip.set(null);
      this.show(at, spot(at), top + height / 3, null);
    } else if (event.key === 'Enter') this.show(now, spot(now), top + height / 3, null, true);
    else if (event.key === '+' || event.key === '=') this.zoomed.emit({ from: this.times()[now] - (this.to() - this.from()) / 8, to: Math.min(this.to(), this.times()[now] + (this.to() - this.from()) / 8) });
    else if (event.key === 'Escape' && this.pointer.tip()) this.pointer.unpin();
    else return;
    event.preventDefault();
    event.stopPropagation();
  }
}

/** The moment of a card, as exact as the steps are. */
export const tipTime = (at: number, zone: string): string => (Date.now() - at < 86_400_000 ? exactClock(at, zone) : moment(at, zone));
