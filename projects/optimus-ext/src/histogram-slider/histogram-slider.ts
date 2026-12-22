import { ChangeDetectionStrategy, Component, InjectionToken, ViewEncapsulation, booleanAttribute, computed, inject, input, linkedSignal, model } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { SliderModule } from '@openng/optimus-ui/slider';
import { map } from 'rxjs';
import { HistogramSliderStyle } from './histogram-slider-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface HistogramSliderPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  bars?: Record<string, unknown>;
  bar?: Record<string, unknown>;
  slider?: Record<string, unknown>;
  labels?: Record<string, unknown>;
}

/** The chosen range; `null` on a side: open there (the handle is at that end). */
export type HistogramRange = readonly [from: number | null, until: number | null];

/** What it speaks, keys of `translation.aria`: the names of the two handles, with `{label}`. */
export const HISTOGRAM_SLIDER_TRANSLATION_KEYS = { from: 'oxHistogramSliderFrom', until: 'oxHistogramSliderUntil' } as const;

const DEFAULT_TEXTS = { from: '{label}, from', until: '{label}, up to' };

const HISTOGRAM_SLIDER_INSTANCE = new InjectionToken<OxHistogramSlider>('HISTOGRAM_SLIDER_INSTANCE');

/** A bar's share of the tallest one, and whether the range touches it. */
export function histogramBars(bins: readonly number[], min: number, max: number, from: number, until: number): readonly { readonly height: number; readonly inside: boolean }[] {
  const top = Math.max(1, ...bins);
  const width = (max - min) / bins.length;
  return bins.map((count, i) => {
    const start = min + i * width;
    return { height: count / top, inside: start + width >= from && start <= until };
  });
}

/** A step that gives a range of this width a usable number of stops. */
export function histogramStep(span: number): number {
  return span > 1000 ? 10 : span > 100 ? 1 : span > 10 ? 0.5 : 0.1;
}

/**
 * A range slider under a histogram of what the range would match: a price filter, a rating, a
 * duration. `value` is `[from, until]`, `null` on a side where the handle stands at its end, so "no
 * upper limit" is not the same as today's maximum. `format` writes the numbers under it.
 *
 * ```html
 * <ox-histogram-slider ariaLabel="Price" [min]="0" [max]="900" [bins]="counts" [(value)]="price" />
 * ```
 */
@Component({
  selector: 'ox-histogram-slider',
  imports: [Bind, FormsModule, SliderModule],
  template: `
    @if (bins().length) {
      <div [class]="cx('bars')" [pBind]="ptm('bars')" aria-hidden="true">
        @for (bar of bars(); track $index) {
          <span [class]="cx('bar', { inside: bar.inside })" [pBind]="ptm('bar')" [style.height.%]="bar.height * 100"></span>
        }
      </div>
    }
    <p-slider
      [styleClass]="cx('slider')"
      [autofocus]="false"
      [range]="true"
      [min]="min()"
      [max]="max()"
      [step]="stepSize()"
      [disabled]="disabled()"
      [ariaLabel]="ariaLabel() ?? ''"
      [pt]="sliderPt()"
      [ngModel]="sliderValue()"
      [ngModelOptions]="{ standalone: true }"
      (ngModelChange)="setHandles($event)"
      (onSlideEnd)="endDrag()"
      (keyup)="endDrag()"
    />
    @if (showLabels()) {
      <div [class]="cx('labels')" [pBind]="ptm('labels')">
        <span>{{ texts()[0] }}</span>
        <span>{{ texts()[1] }}</span>
      </div>
    }
  `,
  providers: [HistogramSliderStyle, { provide: HISTOGRAM_SLIDER_INSTANCE, useExisting: OxHistogramSlider }, { provide: PARENT_INSTANCE, useExisting: OxHistogramSlider }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxHistogramSlider extends BaseComponent<HistogramSliderPassThrough> {
  componentName = 'OxHistogramSlider';
  $pcOxHistogramSlider: OxHistogramSlider | undefined = inject(HISTOGRAM_SLIDER_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(HistogramSliderStyle);

  /** The value at the slider's left end; a handle there means "open on that side". */
  readonly min = input(0);
  /** The value at the slider's right end; a handle there means "open on that side". */
  readonly max = input(100);
  /** Counts of equal bins from `min` to `max`; none: only the slider. */
  readonly bins = input<readonly number[]>([]);
  /** The chosen `[from, until]`, two-way; a side is `null` while its handle is at `min` or `max`. */
  readonly value = model<HistogramRange>([null, null]);
  /** The slider's step; `null` picks one from the width of the range. */
  readonly step = input<number | null>(null);
  /** A number as shown and spoken (`€ 1,200`). */
  readonly format = input<(value: number) => string>((value) => String(value));
  /** What the range is of; names both handles. */
  readonly ariaLabel = input<string | null>(null);
  /** Show the two numbers under the slider. */
  readonly showLabels = input(true, { transform: booleanAttribute });
  /** Stops both handles from moving. */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** The handles while they are dragged: a page that keeps the value in its address answers late, and must not pull them back. */
  private readonly dragging = linkedSignal<readonly [number, number], readonly [number, number] | null>({
    source: () => [this.min(), this.max()],
    computation: () => null,
  });
  protected readonly handles = computed<readonly [number, number]>(() => {
    const dragging = this.dragging();
    if (dragging) return dragging;
    const [from, until] = this.value();
    return [from ?? this.min(), until ?? this.max()];
  });
  /** A copy: the slider writes into the array it is given. */
  protected readonly sliderValue = computed(() => [...this.handles()]);
  protected readonly stepSize = computed(() => this.step() ?? histogramStep(this.max() - this.min()));
  protected readonly bars = computed(() => histogramBars(this.bins(), this.min(), this.max(), ...this.handles()));
  protected readonly texts = computed(() => this.handles().map((value) => this.format()(value)));

  private readonly spoken = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  /** Optimus 2.0.2 gives a range slider's handles no `aria-valuenow`, so it is set here. */
  protected readonly sliderPt = computed(() => {
    const [from, until] = this.handles();
    const [fromText, untilText] = this.texts();
    const name = (text: string): string => text.replace('{label}', this.ariaLabel() ?? '').replace(/^, /, '');
    return {
      root: this.ptm('slider'),
      startHandler: { 'aria-label': name(this.spoken().from), 'aria-valuenow': from, 'aria-valuetext': fromText },
      endHandler: { 'aria-label': name(this.spoken().until), 'aria-valuenow': until, 'aria-valuetext': untilText },
    };
  });

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  protected setHandles(next: number | number[] | null): void {
    if (!Array.isArray(next) || next.length !== 2) return;
    const [from, until] = next;
    const [shownFrom, shownUntil] = this.handles();
    if (from === shownFrom && until === shownUntil) return;
    this.dragging.set([from, until]);
    this.value.set([from <= this.min() ? null : from, until >= this.max() ? null : until]);
  }

  protected endDrag(): void {
    this.dragging.set(null);
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): typeof DEFAULT_TEXTS {
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, string | undefined>>;
    const keys = HISTOGRAM_SLIDER_TRANSLATION_KEYS;
    return { from: aria[keys.from] ?? DEFAULT_TEXTS.from, until: aria[keys.until] ?? DEFAULT_TEXTS.until };
  }
}
