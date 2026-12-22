import { ChangeDetectionStrategy, Component, InjectionToken, ViewEncapsulation, booleanAttribute, computed, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { SkeletonModule } from '@openng/optimus-ui/skeleton';
import { TagModule } from '@openng/optimus-ui/tag';
import { OxSparkline } from 'optimus-ext/sparkline';
import { map } from 'rxjs';
import { KpiStyle } from './kpi-style';

export type KpiDirection = 'up' | 'down' | 'flat';
/** Whether the change is good news; `neutral` when it is neither (a count of deploys). */
export type KpiTone = 'good' | 'bad' | 'neutral';

/** The change against the previous period, already worked out and formatted by the caller. */
export interface OxKpiDelta {
  /** `+4.2%`, `-€120`: the signed text. */
  readonly text: string;
  readonly direction: KpiDirection;
  readonly tone: KpiTone;
}

/** Attributes for each element, through `pt` (`{ value: { 'data-x': 1 } }`), as every Optimus component takes them. */
export interface KpiPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  head?: Record<string, unknown>;
  label?: Record<string, unknown>;
  stale?: Record<string, unknown>;
  value?: Record<string, unknown>;
  number?: Record<string, unknown>;
  unit?: Record<string, unknown>;
  deltaLine?: Record<string, unknown>;
  delta?: Record<string, unknown>;
  muted?: Record<string, unknown>;
  target?: Record<string, unknown>;
  reason?: Record<string, unknown>;
  error?: Record<string, unknown>;
}

/**
 * The texts it shows, as keys of Optimus's translation. Spoken ones are under `translation.aria`
 * (`up`, `down`, `flat`, `loading`), the visible ones are top-level keys (`stale`, `vsPrevious`,
 * `noPrevious`, `target`; `{target}` and `{progress}` are filled in).
 */
export const KPI_TRANSLATION_KEYS = {
  up: 'oxKpiUp',
  down: 'oxKpiDown',
  flat: 'oxKpiFlat',
  loading: 'oxKpiLoading',
  stale: 'oxKpiStale',
  vsPrevious: 'oxKpiVsPrevious',
  noPrevious: 'oxKpiNoPrevious',
  target: 'oxKpiTarget',
} as const;

const DEFAULT_ARIA = { oxKpiUp: 'Up', oxKpiDown: 'Down', oxKpiFlat: 'Unchanged', oxKpiLoading: 'Loading…' };
const DEFAULT_TEXTS = {
  oxKpiStale: 'Stale',
  oxKpiVsPrevious: 'vs previous period',
  oxKpiNoPrevious: 'No earlier value to compare',
  oxKpiTarget: 'Target {target} · {progress} reached',
};

const ARROW: Readonly<Record<KpiDirection, string>> = { up: 'pi-arrow-up-right', down: 'pi-arrow-down-right', flat: 'pi-arrow-right' };

const KPI_INSTANCE = new InjectionToken<OxKpi>('KPI_INSTANCE');

function fill(text: string, params: Readonly<Record<string, string>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? params[key] : whole));
}

/**
 * A KPI card: label, the value with its unit in tabular figures, the change against the previous
 * period (arrow and signed text, coloured by whether it is good news), an optional trend
 * (`ox-sparkline`) and target, and a *stale* marker with its reason when the number may be out of
 * date. It shows what it is given: the caller works out and formats the value, the change and the
 * target, so currencies, percentages and languages stay the caller's.
 *
 * ```html
 * <ox-kpi label="Revenue" value="€1.2M" [delta]="{ text: '+4.2%', direction: 'up', tone: 'good' }"
 *   comparison="vs last week" [trend]="daily" stale="The feed is 2 hours late" />
 * ```
 */
@Component({
  selector: 'ox-kpi',
  imports: [Bind, SkeletonModule, TagModule, OxSparkline],
  template: `
    <div [class]="cx('head')" [pBind]="ptm('head')">
      <span [class]="cx('label')" [pBind]="ptm('label')">{{ label() }}</span>
      @if (stale() !== null) {
        <p-tag icon="pi pi-clock" severity="warn" [value]="texts().oxKpiStale" [styleClass]="cx('stale')" [pt]="stalePt()" />
      }
    </div>
    @if (loading()) {
      <div role="status" aria-busy="true" [attr.aria-label]="aria().oxKpiLoading">
        <p-skeleton height="1.25rem" />
        <p-skeleton height="1.25rem" width="60%" />
      </div>
    } @else if (error()) {
      <p [class]="cx('error')" [pBind]="ptm('error')" role="alert">
        <i class="pi pi-exclamation-triangle" aria-hidden="true"></i>{{ error() }}
      </p>
    } @else {
      <p [class]="cx('value')" [pBind]="ptm('value')">
        <span [class]="cx('number')" [pBind]="ptm('number')">{{ value() }}</span>
        @if (unit()) {
          <span [class]="cx('unit')" [pBind]="ptm('unit')">{{ unit() }}</span>
        }
      </p>
      @if (delta(); as d) {
        <p [class]="cx('deltaLine')" [pBind]="ptm('deltaLine')">
          <span [class]="cx('delta')" [pBind]="ptm('delta')">
            <i class="pi" [class]="arrow()" aria-hidden="true"></i>
            <span [class]="cx('srOnly')">{{ directionText() }}</span>
            {{ d.text }}
          </span>
          <span [class]="cx('muted')" [pBind]="ptm('muted')">{{ comparison() ?? texts().oxKpiVsPrevious }}</span>
        </p>
      } @else if (note()) {
        <p [class]="cx('muted')" [pBind]="ptm('muted')">{{ note() }}</p>
      } @else if (noPrevious()) {
        <p [class]="cx('muted')" [pBind]="ptm('muted')">{{ texts().oxKpiNoPrevious }}</p>
      }
      @if (trend()?.length) {
        <ox-sparkline
          [class]="cx('trend')"
          [values]="trend() ?? []"
          [label]="label()"
          [formatter]="trendFormatter()"
          [locale]="locale()"
          severity="secondary"
        />
      }
      @if (target() !== null) {
        <p [class]="cx('target')" [pBind]="ptm('target')">{{ targetText() }}</p>
      }
      @if (stale()) {
        <p [class]="cx('reason')" [pBind]="ptm('reason')">{{ stale() }}</p>
      }
    }
  `,
  providers: [KpiStyle, { provide: KPI_INSTANCE, useExisting: OxKpi }, { provide: PARENT_INSTANCE, useExisting: OxKpi }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxKpi extends BaseComponent<KpiPassThrough> {
  componentName = 'OxKpi';
  $pcOxKpi: OxKpi | undefined = inject(KPI_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(KpiStyle);

  /** What is measured. */
  readonly label = input('');
  /** The value, formatted (`€1.2M`, `87%`); empty while there is none. */
  readonly value = input('');
  /** Shown after the value (`ms`, `req/s`). */
  readonly unit = input<string | null>(null);
  /** The change against the previous period; without it the card shows `note` or `noPrevious`. */
  readonly delta = input<OxKpiDelta | null>(null);
  /** What the change compares against (`vs last week`); the default is *vs previous period*. */
  readonly comparison = input<string | null>(null);
  /** A line under the value when there is no change (`of which overdue €1,200`). */
  readonly note = input<string | null>(null);
  /** With no change and no note, say there is no earlier value to compare. */
  readonly noPrevious = input(false, { transform: booleanAttribute });
  /** The trend, evenly spaced; `null` is a gap. */
  readonly trend = input<readonly (number | null)[] | null>(null);
  /** How a trend value reads in its spoken summary. */
  readonly trendFormatter = input<((value: number) => string) | null>(null);
  /** The language of the default trend formatter (`nl`). */
  readonly locale = input<string | undefined>(undefined);
  /** The target, formatted (`€1.5M`); `null` shows no target line. */
  readonly target = input<string | null>(null);
  /** How much of the target is reached, formatted (`93%`). */
  readonly progress = input('');
  /** Why the value may be out of date (marks the card *stale*); `null` when fresh. */
  readonly stale = input<string | null>(null);
  /** Shows a skeleton in place of the value, the target and the trend while the number is on its way. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** A failure message, shown in place of the value. */
  readonly error = input<string | null>(null);

  private readonly translated = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  protected readonly texts = computed(() => this.translated().texts);
  protected readonly aria = computed(() => this.translated().aria);
  protected readonly arrow = computed(() => ARROW[this.delta()?.direction ?? 'flat']);
  protected readonly directionText = computed(() => {
    const direction = this.delta()?.direction ?? 'flat';
    return this.aria()[direction === 'up' ? 'oxKpiUp' : direction === 'down' ? 'oxKpiDown' : 'oxKpiFlat'];
  });
  protected readonly targetText = computed(() => fill(this.texts().oxKpiTarget, { target: this.target() ?? '', progress: this.progress() }));
  protected readonly stalePt = computed(() => ({ root: this.ptm('stale') }));

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): { texts: typeof DEFAULT_TEXTS; aria: typeof DEFAULT_ARIA } {
    const translation = (this.config.translation ?? {}) as Readonly<Record<string, unknown>>;
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, string | undefined>>;
    const pick = <T extends Record<string, string>>(defaults: T, from: Readonly<Record<string, unknown>>): T => {
      const out: Record<string, string> = {};
      for (const [key, fallback] of Object.entries(defaults)) out[key] = typeof from[key] === 'string' ? (from[key] as string) : fallback;
      return out as T;
    };
    return { texts: pick(DEFAULT_TEXTS, translation), aria: pick(DEFAULT_ARIA, aria) };
  }
}

/** For a component that may not import Optimus itself. */
export const OX_KPI_IMPORTS = [OxKpi] as const;
