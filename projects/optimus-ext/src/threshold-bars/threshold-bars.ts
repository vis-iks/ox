import { ChangeDetectionStrategy, Component, InjectionToken, ViewEncapsulation, booleanAttribute, computed, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { OxSparkline } from 'optimus-ext/sparkline';
import { map } from 'rxjs';
import { ThresholdBarsStyle } from './threshold-bars-style';

/** Where a bar stands against its thresholds: `warn` and `danger` are Optimus's severity names. */
export type ThresholdLevel = 'normal' | 'warn' | 'danger';

/** One bar: `value` of `max` (CPU 3.1 of 4 cores, memory 11.5 of 16 GB). */
export interface ThresholdBarItem {
  readonly id: string;
  /** What it measures (`CPU`), already translated. */
  readonly label: string;
  readonly value: number;
  readonly max: number;
  /** Share of `max` (0 to 1) at or above which the bar warns / is in danger; a tick marks each. */
  readonly warn?: number;
  readonly danger?: number;
  /** Recent shares (0 to 1), oldest first, for the tiny trend. */
  readonly trend?: readonly (number | null)[];
  /** How `value` and `max` read in the amount; by default `Intl.NumberFormat`. */
  readonly format?: (value: number) => string;
  /** The whole amount as text (`3.1 / 4 cores`), when `format` is not enough: units after one number only. */
  readonly amount?: string;
}

/** Attributes for each element, through `pt` (`{ track: { 'data-x': 1 } }`), as every Optimus component takes them. */
export interface ThresholdBarsPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  row?: Record<string, unknown>;
  label?: Record<string, unknown>;
  track?: Record<string, unknown>;
  fill?: Record<string, unknown>;
  tick?: Record<string, unknown>;
  value?: Record<string, unknown>;
  icon?: Record<string, unknown>;
  level?: Record<string, unknown>;
  percent?: Record<string, unknown>;
  amount?: Record<string, unknown>;
  trend?: Record<string, unknown>;
}

/** The two words a bar past a threshold shows next to its icon: top-level keys of Optimus's `translation`. */
export const THRESHOLD_BARS_TRANSLATION_KEYS = { warn: 'oxThresholdBarsWarn', danger: 'oxThresholdBarsDanger' } as const;

const DEFAULT_TEXTS = { oxThresholdBarsWarn: 'High', oxThresholdBarsDanger: 'Critical' };

const THRESHOLD_BARS_INSTANCE = new InjectionToken<OxThresholdBars>('THRESHOLD_BARS_INSTANCE');

interface Row extends ThresholdBarItem {
  readonly share: number;
  readonly level: ThresholdLevel;
  readonly percent: string;
  readonly amount: string;
}

/** `value` of `max` as a share clamped to 0 to 1; `0` when `max` is not above zero. */
export function thresholdShare(value: number, max: number): number {
  return max > 0 && Number.isFinite(value) ? Math.min(1, Math.max(0, value / max)) : 0;
}

/** The level of a share: `danger` at or above `danger`, else `warn` at or above `warn`. */
export function thresholdLevel(share: number, warn?: number, danger?: number): ThresholdLevel {
  if (danger !== undefined && share >= danger) return 'danger';
  if (warn !== undefined && share >= warn) return 'warn';
  return 'normal';
}

/**
 * Bars for bounded things (resources, quotas, budgets): each with its threshold ticks, the exact
 * value as text, an optional tiny trend (`ox-sparkline`) and, past a threshold, an icon and a word
 * as well as the colour. Each bar is a `meter` for assistive technology. The bars share a grid, so
 * labels, bars and values line up across rows; give it a width and it fills it.
 *
 * ```html
 * <ox-threshold-bars [items]="[{ id: 'cpu', label: 'CPU', value: 3.1, max: 4, warn: 0.7, danger: 0.9, trend: [0.4, 0.6, 0.78] }]" />
 * ```
 */
@Component({
  selector: 'ox-threshold-bars',
  imports: [Bind, OxSparkline],
  template: `
    @for (row of rows(); track row.id) {
      <div [class]="cx('row', { level: row.level })" [pBind]="ptm('row')">
        <span [class]="cx('label')" [pBind]="ptm('label')">{{ row.label }}</span>
        <span
          role="meter"
          aria-valuemin="0"
          aria-valuemax="100"
          [class]="cx('track')"
          [pBind]="ptm('track')"
          [attr.aria-label]="row.label"
          [attr.aria-valuenow]="row.share * 100"
          [attr.aria-valuetext]="spoken(row)"
        >
          <span [class]="cx('fill')" [pBind]="ptm('fill')" [style.width.%]="row.share * 100"></span>
          @if (row.warn !== undefined) {
            <span [class]="cx('tick')" [pBind]="ptm('tick')" [style.left.%]="row.warn * 100"></span>
          }
          @if (row.danger !== undefined) {
            <span [class]="cx('tick', { danger: true })" [pBind]="ptm('tick')" [style.left.%]="row.danger * 100"></span>
          }
        </span>
        <span [class]="cx('value')" [pBind]="ptm('value')">
          @if (row.level !== 'normal') {
            <i [class]="cx('icon') + (row.level === 'warn' ? ' pi pi-exclamation-triangle' : ' pi pi-times-circle')" [pBind]="ptm('icon')" aria-hidden="true"></i>
            <span [class]="cx('level')" [pBind]="ptm('level')">{{ levelText(row.level) }}</span>
          }
          <strong [class]="cx('percent')" [pBind]="ptm('percent')">{{ row.percent }}</strong>
          <span [class]="cx('amount')" [pBind]="ptm('amount')">{{ row.amount }}</span>
        </span>
        @if (showTrend() && row.trend?.length) {
          <span [class]="cx('trend')" [pBind]="ptm('trend')">
            <ox-sparkline [values]="row.trend" [label]="row.label" [domain]="[0, 1]" [formatter]="percentOf()" severity="secondary" />
          </span>
        }
      </div>
    }
  `,
  providers: [ThresholdBarsStyle, { provide: THRESHOLD_BARS_INSTANCE, useExisting: OxThresholdBars }, { provide: PARENT_INSTANCE, useExisting: OxThresholdBars }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxThresholdBars extends BaseComponent<ThresholdBarsPassThrough> {
  componentName = 'OxThresholdBars';
  $pcOxThresholdBars: OxThresholdBars | undefined = inject(THRESHOLD_BARS_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(ThresholdBarsStyle);

  /** The bars, in order; each has a value, a max and optional warn and danger thresholds. */
  readonly items = input<readonly ThresholdBarItem[]>([]);
  /** Show each bar's tiny trend (when it has one). */
  readonly showTrend = input(true, { transform: booleanAttribute });
  /** How a share (0 to 1) reads, in the percent and the trend's summary; by default `Intl.NumberFormat` in `locale`. */
  readonly formatter = input<((share: number) => string) | null>(null);
  /** The language of the default formatters (`nl`); the browser's when absent. */
  readonly locale = input<string | undefined>(undefined);

  private readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  protected readonly percentOf = computed(() => {
    const custom = this.formatter();
    if (custom) return custom;
    const format = new Intl.NumberFormat(this.locale(), { style: 'percent', maximumFractionDigits: 0 });
    return (share: number): string => format.format(share);
  });
  protected readonly rows = computed<readonly Row[]>(() => {
    const percent = this.percentOf();
    const number = new Intl.NumberFormat(this.locale(), { maximumFractionDigits: 2 });
    return this.items().map((item) => {
      const share = thresholdShare(item.value, item.max);
      const format = item.format ?? ((value: number) => number.format(value));
      return { ...item, share, level: thresholdLevel(share, item.warn, item.danger), percent: percent(share), amount: item.amount ?? `${format(item.value)} / ${format(item.max)}` };
    });
  });

  protected levelText(level: ThresholdLevel): string {
    return level === 'danger' ? this.texts().oxThresholdBarsDanger : level === 'warn' ? this.texts().oxThresholdBarsWarn : '';
  }

  protected spoken(row: Row): string {
    return [row.percent, row.amount, row.level === 'normal' ? '' : this.levelText(row.level)].filter(Boolean).join(' · ');
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** The two words from Optimus's translation, English where a key is missing. */
  private readTexts(): typeof DEFAULT_TEXTS {
    const translation = (this.config.translation ?? {}) as Readonly<Record<string, unknown>>;
    const text = (key: keyof typeof DEFAULT_TEXTS): string => (typeof translation[key] === 'string' ? (translation[key] as string) : DEFAULT_TEXTS[key]);
    return { oxThresholdBarsWarn: text('oxThresholdBarsWarn'), oxThresholdBarsDanger: text('oxThresholdBarsDanger') };
  }
}

/** For a component that may not import Optimus itself. */
export const OX_THRESHOLD_BARS_IMPORTS = [OxThresholdBars] as const;
