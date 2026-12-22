import { ChangeDetectionStrategy, Component, InjectionToken, ViewEncapsulation, booleanAttribute, computed, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { map } from 'rxjs';
import { LevelMeterStyle } from './level-meter-style';

export type LevelMeterVariant = 'bar' | 'dots';

/** Attributes for each element, through `pt` (`{ meter: { 'data-x': 1 } }`), as every Optimus component takes them. */
export interface LevelMeterPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  meter?: Record<string, unknown>;
  segment?: Record<string, unknown>;
  dot?: Record<string, unknown>;
}

/**
 * The two texts it speaks, as keys of Optimus's `translation.aria` (set them with
 * `Optimus.setTranslation`): the default `label` and the value text while `muted`.
 */
export const LEVEL_METER_TRANSLATION_KEYS = { label: 'oxLevelMeterLabel', muted: 'oxLevelMeterMuted' } as const;

const DEFAULT_TEXTS = { label: 'Level', muted: 'Muted' };

const LEVEL_METER_INSTANCE = new InjectionToken<OxLevelMeter>('LEVEL_METER_INSTANCE');

/**
 * A live level, 0 to 1, from a value the page has (it reads no device itself). `bar` is a row of
 * segments (a mic check); `dots` is three bars that bounce with the voice (a speaking tile).
 * `muted` shows it flat and says so. It is a `role="meter"` with the level in per cent, and its
 * movement stops under `prefers-reduced-motion`.
 *
 * ```html
 * <ox-level-meter [level]="0.6" label="Microphone level" />
 * ```
 */
@Component({
  selector: 'ox-level-meter',
  imports: [Bind],
  template: `
    <span
      role="meter"
      aria-valuemin="0"
      aria-valuemax="100"
      [attr.aria-valuenow]="percent()"
      [attr.aria-valuetext]="valueText()"
      [attr.aria-label]="ariaLabel()"
      [class]="cx('meter')"
      [pBind]="ptm('meter')"
    >
      @if (variant() === 'dots') {
        @for (height of dots(); track $index) {
          <span [class]="cx('dot')" [pBind]="ptm('dot')" [style.height.%]="height"></span>
        }
      } @else {
        @for (lit of lit(); track $index) {
          <span [class]="cx('segment', { lit })" [pBind]="ptm('segment')"></span>
        }
      }
    </span>
  `,
  providers: [LevelMeterStyle, { provide: LEVEL_METER_INSTANCE, useExisting: OxLevelMeter }, { provide: PARENT_INSTANCE, useExisting: OxLevelMeter }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxLevelMeter extends BaseComponent<LevelMeterPassThrough> {
  componentName = 'OxLevelMeter';
  $pcOxLevelMeter: OxLevelMeter | undefined = inject(LEVEL_METER_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(LevelMeterStyle);

  /** The level, 0 to 1; out of range is clamped. */
  readonly level = input<number | null>(null);
  /** Show it flat and say "Muted". */
  readonly muted = input(false, { transform: booleanAttribute });
  /** `bar` is a row of segments that fill up; `dots` is three bars that bounce with the level. */
  readonly variant = input<LevelMeterVariant>('bar');
  /** How many segments a `bar` has. */
  readonly segments = input(12);
  /** What it measures (`Microphone level`), already translated; else the `oxLevelMeterLabel` text. */
  readonly label = input<string | null>(null);

  private readonly aria = toSignal(this.config.translationObserver.pipe(map(() => this.ariaTexts())), {
    initialValue: this.ariaTexts(),
  });

  protected readonly value = computed(() => (this.muted() ? 0 : Math.max(0, Math.min(1, this.level() ?? 0))));
  protected readonly percent = computed(() => Math.round(this.value() * 100));
  protected readonly valueText = computed(() => (this.muted() ? this.aria().muted : `${this.percent()} %`));
  protected readonly ariaLabel = computed(() => this.label() ?? this.aria().label);

  protected readonly lit = computed(() => {
    const count = Math.max(1, Math.round(this.segments()));
    const on = Math.round(this.value() * count);
    return Array.from({ length: count }, (_, i) => i < on);
  });

  /** Three bars, the middle one the tallest; never below a dot. */
  protected readonly dots = computed(() => {
    const value = this.value();
    return [0.6, 1, 0.6].map((share) => Math.max(20, Math.round(20 + 80 * value * share)));
  });

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** The texts from Optimus's `translation.aria`, English where a key is missing. */
  private ariaTexts(): typeof DEFAULT_TEXTS {
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, string | undefined>>;
    return {
      label: aria[LEVEL_METER_TRANSLATION_KEYS.label] ?? DEFAULT_TEXTS.label,
      muted: aria[LEVEL_METER_TRANSLATION_KEYS.muted] ?? DEFAULT_TEXTS.muted,
    };
  }
}
