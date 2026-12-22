import { ChangeDetectionStrategy, Component, InjectionToken, ViewEncapsulation, computed, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { map } from 'rxjs';
import { BulletMeterStyle } from './bullet-meter-style';

export type BulletMeterSeverity = 'primary' | 'secondary' | 'success' | 'warn' | 'danger';

/** Attributes for each element, through `pt` (`{ fill: { 'data-x': 1 } }`), as every Optimus component takes them. */
export interface BulletMeterPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  meter?: Record<string, unknown>;
  fill?: Record<string, unknown>;
  mark?: Record<string, unknown>;
}

/**
 * The texts it speaks, as keys of Optimus's `translation.aria` (set them with `Optimus.setTranslation`):
 * the default `label`, and the default value text, with `{value}` and `{max}` placeholders.
 */
export const BULLET_METER_TRANSLATION_KEYS = { label: 'oxBulletMeterLabel', value: 'oxBulletMeterValue' } as const;

const DEFAULT_TEXTS = { label: 'Value against its limit', value: '{value} of {max}' };

const BULLET_METER_INSTANCE = new InjectionToken<OxBulletMeter>('BULLET_METER_INSTANCE');

/**
 * A bullet meter: a value as a fill along a bar from 0 to `max` (the limit), with a mark at `target`
 * (a goal, a face value). The fill takes its band's severity: up to `target` `success`, up to `max`
 * `warn`, past `max` `danger`; `severity` overrides it. It is a `role="meter"`; the caller words the
 * value (`valueText`) and the name (`label`). The numbers and sentences around it are the caller's.
 *
 * ```html
 * <ox-bullet-meter [value]="72" [target]="65" [max]="78" label="Asking price" valueText="111 % of face value" />
 * ```
 */
@Component({
  selector: 'ox-bullet-meter',
  imports: [Bind],
  template: `
    <span
      role="meter"
      aria-valuemin="0"
      [attr.aria-valuemax]="limit()"
      [attr.aria-valuenow]="current()"
      [attr.aria-valuetext]="spokenValue()"
      [attr.aria-label]="ariaLabel()"
      [class]="cx('meter')"
      [pBind]="ptm('meter')"
    >
      <span [class]="cx('fill', { severity: tone() })" [pBind]="ptm('fill')" [style.width.%]="fillPercent()"></span>
      @if (markPercent() !== null) {
        <span [class]="cx('mark')" [pBind]="ptm('mark')" [style.left.%]="markPercent()"></span>
      }
    </span>
  `,
  providers: [BulletMeterStyle, { provide: BULLET_METER_INSTANCE, useExisting: OxBulletMeter }, { provide: PARENT_INSTANCE, useExisting: OxBulletMeter }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxBulletMeter extends BaseComponent<BulletMeterPassThrough> {
  componentName = 'OxBulletMeter';
  $pcOxBulletMeter: OxBulletMeter | undefined = inject(BULLET_METER_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(BulletMeterStyle);

  /** The measured value; `null` is 0. */
  readonly value = input<number | null>(null);
  /** The mark: a goal or a reference value; `null` shows no mark. */
  readonly target = input<number | null>(null);
  /** The limit: the end of the bar. */
  readonly max = input(100);
  /** The fill's severity; `null` takes the band's (`success` up to `target`, `warn` up to `max`, `danger` past it). */
  readonly severity = input<BulletMeterSeverity | null>(null);
  /** What it measures, already translated; else the `oxBulletMeterLabel` text. */
  readonly label = input<string | null>(null);
  /** The spoken value, already translated (`111 % of face value`); else `{value} of {max}` from `oxBulletMeterValue`. */
  readonly valueText = input<string | null>(null);
  /** How a number reads in the default value text; by default `Intl.NumberFormat` in `locale`. */
  readonly formatter = input<((value: number) => string) | null>(null);
  /** The language of the default formatter (`nl`); the browser's when absent. */
  readonly locale = input<string | undefined>(undefined);

  private readonly aria = toSignal(this.config.translationObserver.pipe(map(() => this.ariaTexts())), {
    initialValue: this.ariaTexts(),
  });

  protected readonly limit = computed(() => Math.max(0, this.max()));
  protected readonly current = computed(() => this.value() ?? 0);
  protected readonly fillPercent = computed(() => this.share(this.current()));
  protected readonly markPercent = computed(() => {
    const target = this.target();
    return target === null ? null : this.share(target);
  });
  protected readonly tone = computed<BulletMeterSeverity>(() => {
    const given = this.severity();
    if (given) return given;
    const value = this.current();
    const target = this.target();
    if (value > this.limit()) return 'danger';
    if (target !== null && value > target) return 'warn';
    return 'success';
  });
  protected readonly ariaLabel = computed(() => this.label() ?? this.aria().label);
  protected readonly spokenValue = computed(() => {
    const given = this.valueText();
    if (given !== null) return given;
    const custom = this.formatter();
    const number = new Intl.NumberFormat(this.locale(), { maximumFractionDigits: 2 });
    const format = (n: number) => (custom ? custom(n) : number.format(n));
    return this.aria().value.replace('{value}', format(this.current())).replace('{max}', format(this.limit()));
  });

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** `n` as a per cent of the limit, clamped to the bar. */
  private share(n: number): number {
    const limit = this.limit();
    return limit > 0 ? Math.max(0, Math.min(100, (n / limit) * 100)) : 0;
  }

  /** The texts from Optimus's `translation.aria`, English where a key is missing. */
  private ariaTexts(): typeof DEFAULT_TEXTS {
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, string | undefined>>;
    return {
      label: aria[BULLET_METER_TRANSLATION_KEYS.label] ?? DEFAULT_TEXTS.label,
      value: aria[BULLET_METER_TRANSLATION_KEYS.value] ?? DEFAULT_TEXTS.value,
    };
  }
}
