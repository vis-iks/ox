import { ChangeDetectionStrategy, Component, InjectionToken, ViewEncapsulation, booleanAttribute, computed, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { map } from 'rxjs';
import { SPARK_HEIGHT, SPARK_WIDTH, sparkGeometry, type SparkKind } from './sparkline-geometry';
import { SparklineStyle } from './sparkline-style';

export type SparklineSeverity = 'primary' | 'secondary' | 'success' | 'warn' | 'danger';

/** Attributes for each element, through `pt` (`{ svg: { 'data-x': 1 } }`), as every Optimus component takes them. */
export interface SparklinePassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  svg?: Record<string, unknown>;
  line?: Record<string, unknown>;
  area?: Record<string, unknown>;
  bar?: Record<string, unknown>;
  ring?: Record<string, unknown>;
  marker?: Record<string, unknown>;
}

/**
 * The two texts it speaks, as keys of Optimus's `translation.aria` (set them with
 * `Optimus.setTranslation`); `{label}`, `{count}`, `{first}`, `{last}`, `{min}` and `{max}` are filled in.
 */
export const SPARKLINE_TRANSLATION_KEYS = { summary: 'oxSparklineSummary', empty: 'oxSparklineEmpty' } as const;

const DEFAULT_TEXTS = {
  summary: '{label}: {count} values from {first} to {last}, low {min}, high {max}',
  empty: '{label}: no data',
};

const SPARKLINE_INSTANCE = new InjectionToken<OxSparkline>('SPARKLINE_INSTANCE');

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/**
 * A word-sized trend: plain SVG, no chart library, so it fits a table cell or a line of text.
 * Line, area or bars, optional markers on the lowest and highest point, and a spoken summary
 * (first, last, low, high) for screen readers, built from the values; `label` names the series.
 *
 * ```html
 * <ox-sparkline [values]="[3, 5, 4, 8, 6]" label="Requests, last hour" kind="area" markers />
 * ```
 *
 * Size it with CSS on the element, or its `root.width` and `root.height` tokens (6rem × 1.5rem).
 */
@Component({
  selector: 'ox-sparkline',
  imports: [Bind],
  template: `
    @let g = geometry();
    <svg
      [attr.viewBox]="viewBox"
      preserveAspectRatio="none"
      role="img"
      [attr.aria-label]="ariaLabel()"
      [class]="cx('svg')"
      [pBind]="ptm('svg')"
    >
      @if (kind() === 'bar') {
        @for (bar of g.bars; track $index) {
          <rect [class]="cx('bar')" [pBind]="ptm('bar')" [attr.x]="bar.x" [attr.y]="bar.y" [attr.width]="bar.width" [attr.height]="bar.height" />
        }
      } @else {
        @if (kind() === 'area') {
          <path [class]="cx('area')" [pBind]="ptm('area')" [attr.d]="g.area" />
        }
        <path [class]="cx('line')" [pBind]="ptm('line')" [attr.d]="g.line" />
      }
      @if (markers() && g.min && g.max) {
        <path [class]="cx('ring')" [pBind]="ptm('ring')" [attr.d]="dot(g.min) + dot(g.max)" />
        <path [class]="cx('markerMin')" [pBind]="ptm('marker')" [attr.d]="dot(g.min)" />
        <path [class]="cx('marker')" [pBind]="ptm('marker')" [attr.d]="dot(g.max)" />
      }
    </svg>
  `,
  providers: [SparklineStyle, { provide: SPARKLINE_INSTANCE, useExisting: OxSparkline }, { provide: PARENT_INSTANCE, useExisting: OxSparkline }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxSparkline extends BaseComponent<SparklinePassThrough> {
  componentName = 'OxSparkline';
  $pcOxSparkline: OxSparkline | undefined = inject(SPARKLINE_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(SparklineStyle);

  /** The series, in order and evenly spaced; `null` is a gap. */
  readonly values = input.required<readonly (number | null)[]>();
  /** What the series is (`Requests, last hour`): the start of the spoken summary. */
  readonly label = input.required<string>();
  /** How the series is drawn: a `line` (default), a filled `area` under the line, or one `bar` per value. */
  readonly kind = input<SparkKind>('line');
  /** Mark the lowest and the highest point. */
  readonly markers = input(false, { transform: booleanAttribute });
  /** The colour, by Optimus's severity names; `primary` by default. */
  readonly severity = input<SparklineSeverity>('primary');
  /** A fixed y range (`[0, 100]` for a percentage); without it the line fits the data. */
  readonly domain = input<readonly [number, number] | null>(null);
  /** How a value reads in the summary; by default `Intl.NumberFormat` in `locale`. */
  readonly formatter = input<((value: number) => string) | null>(null);
  /** The language of the default formatter (`nl`); the browser's when absent. */
  readonly locale = input<string | undefined>(undefined);

  protected readonly viewBox = `0 0 ${SPARK_WIDTH} ${SPARK_HEIGHT}`;
  private readonly aria = toSignal(this.config.translationObserver.pipe(map(() => this.ariaTexts())), {
    initialValue: this.ariaTexts(),
  });

  protected readonly geometry = computed(() => sparkGeometry(this.values(), this.kind(), { domain: this.domain() ?? undefined }));

  private readonly format = computed(() => {
    const custom = this.formatter();
    if (custom) return custom;
    const number = new Intl.NumberFormat(this.locale(), { maximumFractionDigits: 2 });
    return (value: number) => number.format(value);
  });

  protected readonly ariaLabel = computed(() => {
    const g = this.geometry();
    const texts = this.aria();
    if (!g.last || !g.min || !g.max) return fill(texts.empty, { label: this.label() });
    const values = this.values().filter((value): value is number => value !== null && Number.isFinite(value));
    const format = this.format();
    return fill(texts.summary, {
      label: this.label(),
      count: values.length,
      first: format(values[0]),
      last: format(g.last.value),
      min: format(g.min.value),
      max: format(g.max.value),
    });
  });

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  protected dot(point: { x: number; y: number }): string {
    return `M${point.x},${point.y}h0`;
  }

  /** The texts from Optimus's `translation.aria`, English where a key is missing. */
  private ariaTexts(): typeof DEFAULT_TEXTS {
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, string | undefined>>;
    return {
      summary: aria[SPARKLINE_TRANSLATION_KEYS.summary] ?? DEFAULT_TEXTS.summary,
      empty: aria[SPARKLINE_TRANSLATION_KEYS.empty] ?? DEFAULT_TEXTS.empty,
    };
  }
}
