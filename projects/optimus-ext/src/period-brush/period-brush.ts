import { ChangeDetectionStrategy, Component, InjectionToken, ViewEncapsulation, computed, inject, input, model, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { SliderModule } from '@openng/optimus-ui/slider';
import { map } from 'rxjs';
import { PeriodBrushStyle } from './period-brush-style';

/** One column of the histogram: a sortable `key` (a month, `2026-03`), what to call it, and how many. */
export interface BrushBucket {
  readonly key: string;
  readonly label: string;
  readonly count: number;
}

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface PeriodBrushPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  head?: Record<string, unknown>;
  range?: Record<string, unknown>;
  button?: Record<string, unknown>;
  bars?: Record<string, unknown>;
  column?: Record<string, unknown>;
  bar?: Record<string, unknown>;
  slider?: Record<string, unknown>;
  note?: Record<string, unknown>;
}

/**
 * The texts it shows and speaks, as keys of Optimus's translation (set them with
 * `Optimus.setTranslation`): visible ones at the top level, spoken ones under `aria`.
 * `{from}` and `{until}` fill `range`; `{count}` fills `undated` and `label`.
 */
export const PERIOD_BRUSH_TRANSLATION_KEYS = {
  all: 'oxPeriodBrushAll',
  range: 'oxPeriodBrushRange',
  none: 'oxPeriodBrushNone',
  clear: 'oxPeriodBrushClear',
  undated: 'oxPeriodBrushUndated',
  label: 'oxPeriodBrushLabel',
  from: 'oxPeriodBrushFrom',
  until: 'oxPeriodBrushUntil',
} as const;

type TextKey = keyof typeof PERIOD_BRUSH_TRANSLATION_KEYS;

/** The spoken ones live under `translation.aria`, the visible ones at the top level. */
const SPOKEN: ReadonlySet<TextKey> = new Set<TextKey>(['label', 'from', 'until']);

const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  all: 'All time',
  range: '{from} to {until}',
  none: 'Nothing is dated',
  clear: 'All time',
  undated: '{count} without a date stay in every period.',
  label: 'Histogram, {count} periods',
  from: 'Period starts',
  until: 'Period ends',
};

const PERIOD_BRUSH_INSTANCE = new InjectionToken<OxPeriodBrush>('PERIOD_BRUSH_INSTANCE');

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/**
 * A histogram of buckets (one column each) with a selected period. Drag across the columns to pick
 * one, press a column to start over from it, or move the two handles of the range slider under it
 * with the arrow keys, which is the keyboard and screen-reader path; the clear button reopens it.
 * `from` and `until` are bucket keys, `null` while open on that side. Dumb: it counts nothing and
 * filters nothing, so the host buckets its data, applies the period and keeps it in the address.
 *
 * ```html
 * <ox-period-brush [buckets]="months" [(from)]="since" [(until)]="until" [undated]="3" />
 * ```
 */
@Component({
  selector: 'ox-period-brush',
  imports: [Bind, FormsModule, ButtonModule, SliderModule],
  template: `
    <div [class]="cx('head')" [pBind]="ptm('head')">
      <span [class]="cx('range')" [pBind]="ptm('range')" aria-live="polite">{{ rangeText() }}</span>
      @if (from() || until()) {
        <p-button type="button" size="small" severity="secondary" [text]="true" [label]="texts().clear" [pt]="buttonPt()" (onClick)="clear()" />
      }
    </div>
    <div
      [class]="cx('bars')"
      [pBind]="ptm('bars')"
      role="img"
      [attr.aria-label]="label()"
      (pointerdown)="down($event)"
      (pointermove)="move($event)"
      (pointerup)="up()"
      (pointercancel)="up()"
    >
      @for (bar of bars(); track bar.key) {
        <span [class]="cx('column', { inside: bar.inside })" [pBind]="ptm('column')" [attr.title]="bar.label + ': ' + bar.count">
          <span [class]="cx('bar')" [pBind]="ptm('bar')" [style.height.%]="bar.height"></span>
        </span>
      }
    </div>
    <p-slider
      [styleClass]="cx('slider')"
      [autofocus]="false"
      [range]="true"
      [min]="0"
      [max]="last()"
      [ngModel]="[fromIndex(), untilIndex()]"
      (ngModelChange)="setRange($event)"
      [disabled]="buckets().length < 2"
      [ariaLabel]="label()"
      [pt]="sliderPt()"
    />
    @if (undated() > 0) {
      <p [class]="cx('note')" [pBind]="ptm('note')">{{ undatedText() }}</p>
    }
  `,
  providers: [PeriodBrushStyle, { provide: PERIOD_BRUSH_INSTANCE, useExisting: OxPeriodBrush }, { provide: PARENT_INSTANCE, useExisting: OxPeriodBrush }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxPeriodBrush extends BaseComponent<PeriodBrushPassThrough> {
  componentName = 'OxPeriodBrush';
  $pcOxPeriodBrush: OxPeriodBrush | undefined = inject(PERIOD_BRUSH_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(PeriodBrushStyle);

  /** The columns, oldest first; each `key` must sort in time order (`2026-03`), and its `count` sets the column's height. */
  readonly buckets = input<readonly BrushBucket[]>([]);
  /** Things without a date: they are never filtered out, and the brush says how many there are. */
  readonly undated = input(0);
  /** The key of the first bucket in the period; `null` while open at the start. */
  readonly from = model<string | null>(null);
  /** The key of the last bucket in the period; `null` while open at the end. */
  readonly until = model<string | null>(null);
  /** The accessible name of the histogram and the slider; by default the translated "Histogram, {count} periods". */
  readonly ariaLabel = input<string | null>(null);

  private readonly dragFrom = signal<number | null>(null);

  private readonly translated = toSignal(this.config.translationObserver.pipe(map(() => this.textsFromConfig())), {
    initialValue: this.textsFromConfig(),
  });
  protected readonly texts = computed(() => this.translated());

  protected readonly last = computed(() => Math.max(0, this.buckets().length - 1));
  protected readonly fromIndex = computed(() => this.indexOf(this.from(), 0));
  protected readonly untilIndex = computed(() => this.indexOf(this.until(), this.last()));

  protected readonly label = computed(() => this.ariaLabel() ?? fill(this.texts().label, { count: this.buckets().length }));
  protected readonly undatedText = computed(() => fill(this.texts().undated, { count: this.undated() }));

  protected readonly bars = computed(() => {
    const most = Math.max(1, ...this.buckets().map((b) => b.count));
    const [a, b] = [this.fromIndex(), this.untilIndex()];
    return this.buckets().map((bucket, i) => ({
      ...bucket,
      height: bucket.count ? Math.max(6, (bucket.count / most) * 100) : 0,
      inside: i >= a && i <= b,
    }));
  });

  protected readonly rangeText = computed(() => {
    const all = this.buckets();
    if (!all.length) return this.texts().none;
    const from = all[this.fromIndex()]?.label ?? '';
    const until = all[this.untilIndex()]?.label ?? '';
    return this.from() || this.until() ? fill(this.texts().range, { from, until }) : this.texts().all;
  });

  /** Explicit values on the handles also repair the missing `aria-valuenow` of Optimus 2.0.2's range slider. */
  protected readonly sliderPt = computed(() => {
    const all = this.buckets();
    const [a, b] = [this.fromIndex(), this.untilIndex()];
    const texts = this.texts();
    return {
      ...this.ptm('slider'),
      startHandler: { 'aria-label': texts.from, 'aria-valuenow': a, 'aria-valuetext': all[a]?.label ?? String(a) },
      endHandler: { 'aria-label': texts.until, 'aria-valuenow': b, 'aria-valuetext': all[b]?.label ?? String(b) },
    };
  });

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  protected buttonPt(): { root: Record<string, unknown> } {
    return { root: this.ptm('button') };
  }

  private indexOf(key: string | null, fallback: number): number {
    const index = key ? this.buckets().findIndex((b) => b.key === key) : -1;
    return index === -1 ? fallback : index;
  }

  private commit(a: number, b: number): void {
    const [lo, hi] = a <= b ? [a, b] : [b, a];
    const all = this.buckets();
    this.from.set(lo <= 0 ? null : all[lo].key);
    this.until.set(hi >= all.length - 1 ? null : all[hi].key);
  }

  /** Open the period on both sides. */
  clear(): void {
    this.from.set(null);
    this.until.set(null);
  }

  protected setRange(value: number | number[] | null): void {
    if (Array.isArray(value) && value.length === 2) this.commit(value[0], value[1]);
  }

  private columnAt(event: PointerEvent): number {
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const ratio = (event.clientX - box.left) / Math.max(1, box.width);
    return Math.min(this.last(), Math.max(0, Math.floor(ratio * this.buckets().length)));
  }

  protected down(event: PointerEvent): void {
    if (!this.buckets().length) return;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    const from = this.columnAt(event);
    this.dragFrom.set(from);
    this.commit(from, from);
  }

  protected move(event: PointerEvent): void {
    const from = this.dragFrom();
    if (from !== null) this.commit(from, this.columnAt(event));
  }

  protected up(): void {
    this.dragFrom.set(null);
  }

  /** The texts from Optimus's translation (spoken ones under `aria`), English where a key is missing. */
  private textsFromConfig(): Readonly<Record<TextKey, string>> {
    const translation = (this.config.translation ?? {}) as Readonly<Record<string, unknown>>;
    const aria = (translation['aria'] ?? {}) as Readonly<Record<string, unknown>>;
    const texts = { ...DEFAULT_TEXTS };
    for (const key of Object.keys(PERIOD_BRUSH_TRANSLATION_KEYS) as TextKey[]) {
      const name = PERIOD_BRUSH_TRANSLATION_KEYS[key];
      const found = SPOKEN.has(key) ? aria[name] : translation[name];
      if (typeof found === 'string') texts[key] = found;
    }
    return texts;
  }
}
