import { ChangeDetectionStrategy, Component, InjectionToken, ViewEncapsulation, booleanAttribute, computed, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { map } from 'rxjs';
import { ProgressRingStyle } from './progress-ring-style';

export type ProgressRingSize = 'small' | 'normal' | 'large' | 'xlarge';
export type ProgressRingSeverity = 'primary' | 'secondary' | 'success' | 'warn' | 'danger';

/** Attributes for each element, through `pt` (`{ svg: { 'data-x': 1 } }`), as every Optimus component takes them. */
export interface ProgressRingPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  svg?: Record<string, unknown>;
  track?: Record<string, unknown>;
  arc?: Record<string, unknown>;
  content?: Record<string, unknown>;
  value?: Record<string, unknown>;
}

/**
 * The one text it speaks when no `valueText` is given, as a key of Optimus's `translation.aria`
 * (set it with `Optimus.setTranslation`); `{value}` is the per cent.
 */
export const PROGRESS_RING_TRANSLATION_KEYS = { value: 'oxProgressRingValue' } as const;

const DEFAULT_TEXTS = { value: '{value} %' };

const PROGRESS_RING_INSTANCE = new InjectionToken<OxProgressRing>('PROGRESS_RING_INSTANCE');

/** Radius of the ring in its 40 x 40 view box (leaves room for the stroke). */
const R = 17;
const CIRCUMFERENCE = 2 * Math.PI * R;

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/** `value` of `max` as a whole per cent, clamped to 0-100. */
export function ringPercent(value: number | null | undefined, max = 100): number {
  if (value === null || value === undefined || !Number.isFinite(value) || max <= 0) return 0;
  return Math.round(Math.min(100, Math.max(0, (value / max) * 100)));
}

/**
 * How far something has come, as a ring: a course's progress, a weekly goal, a quota. The track is
 * the border colour and the arc the severity's; at 100 % `doneSeverity` takes over. In the middle
 * the per cent (`showValue`), or what you project (a count, an icon); `small` shows nothing inside.
 * The host is the accessible progress bar (`role="progressbar"`, value, name), so `label` is required.
 *
 * ```html
 * <ox-progress-ring [value]="3" [max]="4" label="Days this week" valueText="3 of 4 days" size="large" />
 * <ox-progress-ring [value]="3" [max]="5" [showValue]="false" label="Lessons">3/5</ox-progress-ring>
 * ```
 */
@Component({
  selector: 'ox-progress-ring',
  imports: [Bind],
  template: `
    <svg viewBox="0 0 40 40" aria-hidden="true" [class]="cx('svg')" [pBind]="ptm('svg')">
      <circle cx="20" cy="20" [attr.r]="r" [class]="cx('track')" [pBind]="ptm('track')" />
      @if (percent() > 0) {
        <circle
          cx="20"
          cy="20"
          [attr.r]="r"
          [attr.stroke-dasharray]="circumference"
          [attr.stroke-dashoffset]="offset()"
          [class]="cx('arc')"
          [pBind]="ptm('arc')"
        />
      }
    </svg>
    @if (size() !== 'small') {
      <span aria-hidden="true" [class]="cx('content')" [pBind]="ptm('content')">
        <ng-content>
          @if (showValue()) {
            <span [class]="cx('value')" [pBind]="ptm('value')">{{ formatted() }}<small>%</small></span>
          }
        </ng-content>
      </span>
    }
  `,
  providers: [ProgressRingStyle, { provide: PROGRESS_RING_INSTANCE, useExisting: OxProgressRing }, { provide: PARENT_INSTANCE, useExisting: OxProgressRing }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    '[class]': "cx('root')",
    role: 'progressbar',
    'aria-valuemin': '0',
    'aria-valuemax': '100',
    '[attr.aria-valuenow]': 'percent()',
    '[attr.aria-valuetext]': 'valueText() ?? spoken()',
    '[attr.aria-label]': 'label()',
  },
  hostDirectives: [Bind],
})
export class OxProgressRing extends BaseComponent<ProgressRingPassThrough> {
  componentName = 'OxProgressRing';
  $pcOxProgressRing: OxProgressRing | undefined = inject(PROGRESS_RING_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(ProgressRingStyle);

  /** How far, out of `max`. */
  readonly value = input<number | null>(0);
  /** The value that counts as complete; 100 by default, so `value` reads as a per cent. */
  readonly max = input(100);
  /** `small` is a bare ring with nothing inside; `normal`, `large` and `xlarge` are bigger and have room for the value or what you project. */
  readonly size = input<ProgressRingSize>('normal');
  /** The arc's colour while in progress, a theme severity (`primary`, `success`, `warn`, `danger`, …). */
  readonly severity = input<ProgressRingSeverity>('primary');
  /** The severity once complete (100 %); `null` keeps `severity`. */
  readonly doneSeverity = input<ProgressRingSeverity | null>('success');
  /** The per cent in the middle when nothing is projected (not on `small`). */
  readonly showValue = input(true, { transform: booleanAttribute });
  /** What a screen reader hears; the per cent by default. */
  readonly valueText = input<string | null>(null);
  /** What the ring is (`Weekly goal`): its accessible name. */
  readonly label = input.required<string>();
  /** How the per cent reads; by default `Intl.NumberFormat` in `locale`. */
  readonly formatter = input<((value: number) => string) | null>(null);
  /** The language of the default formatter (`nl`); the browser's when absent. */
  readonly locale = input<string | undefined>(undefined);

  protected readonly r = R;
  protected readonly circumference = CIRCUMFERENCE;
  private readonly aria = toSignal(this.config.translationObserver.pipe(map(() => this.ariaTexts())), {
    initialValue: this.ariaTexts(),
  });

  readonly percent = computed(() => ringPercent(this.value(), this.max()));
  /** The severity now showing: `doneSeverity` at 100 %, else `severity`. */
  readonly tone = computed<ProgressRingSeverity>(() => {
    const done = this.doneSeverity();
    return this.percent() >= 100 && done ? done : this.severity();
  });
  protected readonly offset = computed(() => CIRCUMFERENCE * (1 - this.percent() / 100));
  protected readonly formatted = computed(() => {
    const custom = this.formatter();
    return custom ? custom(this.percent()) : new Intl.NumberFormat(this.locale()).format(this.percent());
  });
  protected readonly spoken = computed(() => fill(this.aria().value, { value: this.formatted() }));

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** The text from Optimus's `translation.aria`, English where the key is missing. */
  private ariaTexts(): typeof DEFAULT_TEXTS {
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, string | undefined>>;
    return { value: aria[PROGRESS_RING_TRANSLATION_KEYS.value] ?? DEFAULT_TEXTS.value };
  }
}
