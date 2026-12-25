import { ChangeDetectionStrategy, Component, InjectionToken, ViewEncapsulation, booleanAttribute, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { MessageModule } from '@openng/optimus-ui/message';
import { Popover } from '@openng/optimus-ui/popover';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { map } from 'rxjs';
import { TimeRangeStyle } from './time-range-style';
import {
  TIME_RANGE_PRESETS,
  type TimeRange,
  type TimeRangePreset,
  absoluteRange,
  formatOffset,
  formatRange,
  isRelative,
  presetRange,
  resolveRange,
  zonedInstant,
  zonedParts,
} from './time-range-model';

/** Attributes for each element, through `pt` (`{ zone: { 'data-x': 1 } }`), as every Optimus component takes them. */
export interface TimeRangePassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  trigger?: Record<string, unknown>;
  zone?: Record<string, unknown>;
  panel?: Record<string, unknown>;
  presets?: Record<string, unknown>;
  custom?: Record<string, unknown>;
  heading?: Record<string, unknown>;
  row?: Record<string, unknown>;
  note?: Record<string, unknown>;
  actions?: Record<string, unknown>;
}

/** The key of a preset's name in Optimus's `translation`: `oxTimeRangePreset15m`, `oxTimeRangePresetToday`. */
export function timeRangePresetKey(preset: TimeRangePreset): string {
  return `oxTimeRangePreset${preset.charAt(0).toUpperCase()}${preset.slice(1)}`;
}

/**
 * The texts it shows, as keys of Optimus's `translation`. Spoken ones are under `translation.aria`
 * (`label`, `presetsLabel`, `fromDate`, `fromTime`, `toDate`, `toTime`), the visible ones are
 * top-level (`custom`, `from`, `to`, `apply`, `incomplete`, `invalid`, and one name per preset,
 * see `timeRangePresetKey`).
 */
export const TIME_RANGE_TRANSLATION_KEYS = {
  label: 'oxTimeRangeLabel',
  presetsLabel: 'oxTimeRangePresetsLabel',
  fromDate: 'oxTimeRangeFromDate',
  fromTime: 'oxTimeRangeFromTime',
  toDate: 'oxTimeRangeToDate',
  toTime: 'oxTimeRangeToTime',
  custom: 'oxTimeRangeCustom',
  from: 'oxTimeRangeFrom',
  to: 'oxTimeRangeTo',
  apply: 'oxTimeRangeApply',
  incomplete: 'oxTimeRangeIncomplete',
  invalid: 'oxTimeRangeInvalid',
} as const;

const DEFAULT_ARIA = {
  oxTimeRangeLabel: 'Time range',
  oxTimeRangePresetsLabel: 'Quick ranges',
  oxTimeRangeFromDate: 'Start date',
  oxTimeRangeFromTime: 'Start time',
  oxTimeRangeToDate: 'End date',
  oxTimeRangeToTime: 'End time',
};
const DEFAULT_TEXTS: Record<string, string> & Record<`oxTimeRange${'Custom' | 'From' | 'To' | 'Apply' | 'Incomplete' | 'Invalid'}`, string> = {
  oxTimeRangePreset15m: 'Last 15 minutes',
  oxTimeRangePreset1h: 'Last hour',
  oxTimeRangePreset6h: 'Last 6 hours',
  oxTimeRangePreset24h: 'Last 24 hours',
  oxTimeRangePreset7d: 'Last 7 days',
  oxTimeRangePresetToday: 'Today',
  oxTimeRangeCustom: 'Custom range',
  oxTimeRangeFrom: 'From',
  oxTimeRangeTo: 'To',
  oxTimeRangeApply: 'Apply',
  oxTimeRangeIncomplete: 'Fill in both dates and times.',
  oxTimeRangeInvalid: 'The start must be before the end.',
};

const TIME_RANGE_INSTANCE = new InjectionToken<OxTimeRange>('TIME_RANGE_INSTANCE');
let nextId = 0;

/** `yyyy-mm-dd` → a local-midnight `Date`; anything else → null. */
function dateOf(value: string | null): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? '');
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
}
function isoOfDate(date: Date | null): string | null {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return null;
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
/** `HH:MM` → a `Date` today at that time (the picker shows only its time); anything else → null. */
function timeOf(value: string | null): Date | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value ?? '');
  if (!match) return null;
  const date = new Date();
  date.setHours(Number(match[1]), Number(match[2]), 0, 0);
  return date;
}
function isoOfTime(date: Date | null): string | null {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return null;
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * The time range a page shows: a button that reads *Last hour · 08:42 – 09:42* and opens the
 * presets (last 15 min, 1 h, 6 h, 24 h, 7 d, today) and a custom from/to (a date and a 24-hour
 * time each, checked that the start comes first), with the time zone always on screen. Relative
 * presets resolve against `now`, so they move with whatever clock the page passes; a custom range
 * is two fixed instants.
 *
 * Controlled: `value` in, `onChange` out. The model (`TimeRange`, `presetRange`, `rangeToParams`
 * and `rangeFromParams` for the URL) is in `time-range-model.ts`.
 *
 * ```html
 * <ox-time-range [value]="range()" [now]="clock.now()" locale="nl" (onChange)="setRange($event)" />
 * ```
 */
@Component({
  selector: 'ox-time-range',
  imports: [Bind, FormsModule, ButtonModule, DatePicker, MessageModule, OxFocusBack, Popover],
  template: `
    <p-button
      type="button"
      icon="pi pi-clock"
      size="small"
      severity="secondary"
      [outlined]="true"
      [label]="triggerLabel()"
      [disabled]="disabled()"
      [styleClass]="cx('trigger')"
      [pt]="{ root: triggerAttributes() }"
      [ariaLabel]="ariaLabelText()"
      (onClick)="openPanel($event)"
    />
    @if (showZone()) {
      <span [class]="cx('zone')" [pBind]="ptm('zone')">{{ zoneText() }}</span>
    }
    <p-popover #panel appendTo="body" [ariaLabel]="aria().oxTimeRangeLabel" (onShow)="opened.set(true)" (onHide)="opened.set(false); editing.set(false)">
      <div [class]="cx('panel')" [pBind]="ptm('panel')">
        <ul [class]="cx('presets')" [pBind]="ptm('presets')" [attr.aria-label]="aria().oxTimeRangePresetsLabel">
          @for (preset of presets(); track preset) {
            <li>
              <p-button
                type="button"
                size="small"
                [label]="presetName(preset)"
                [text]="value().preset !== preset"
                [severity]="value().preset === preset ? 'primary' : 'secondary'"
                [ariaLabel]="presetName(preset) + (value().preset === preset ? ' ✓' : '')"
                (onClick)="choosePreset(preset)"
              />
            </li>
          }
        </ul>
        <form [class]="cx('custom')" [pBind]="ptm('custom')" (ngSubmit)="applyCustom()">
          <strong [class]="cx('heading')" [pBind]="ptm('heading')">{{ texts().oxTimeRangeCustom }}</strong>
          <div [class]="cx('row')" [pBind]="ptm('row')">
            <label [for]="id + '-from'">{{ texts().oxTimeRangeFrom }}</label>
            <p-datepicker
              [inputId]="id + '-from'"
              [ariaLabel]="aria().oxTimeRangeFromDate"
              [showIcon]="true"
              iconDisplay="input"
              appendTo="body"
              [fluid]="true"
              [ngModel]="fromDateValue()"
              [ngModelOptions]="{ standalone: true }"
              (ngModelChange)="fromDate.set(isoOfDate($event))"
            />
            <p-datepicker
              [ariaLabel]="aria().oxTimeRangeFromTime"
              [timeOnly]="true"
              hourFormat="24"
              placeholder="--:--"
              appendTo="body"
              [fluid]="true"
              [ngModel]="fromTimeValue()"
              [ngModelOptions]="{ standalone: true }"
              (ngModelChange)="fromTime.set(isoOfTime($event))"
            />
          </div>
          <div [class]="cx('row')" [pBind]="ptm('row')">
            <label [for]="id + '-to'">{{ texts().oxTimeRangeTo }}</label>
            <p-datepicker
              [inputId]="id + '-to'"
              [ariaLabel]="aria().oxTimeRangeToDate"
              [showIcon]="true"
              iconDisplay="input"
              appendTo="body"
              [fluid]="true"
              [ngModel]="toDateValue()"
              [ngModelOptions]="{ standalone: true }"
              (ngModelChange)="toDate.set(isoOfDate($event))"
            />
            <p-datepicker
              [ariaLabel]="aria().oxTimeRangeToTime"
              [timeOnly]="true"
              hourFormat="24"
              placeholder="--:--"
              appendTo="body"
              [fluid]="true"
              [ngModel]="toTimeValue()"
              [ngModelOptions]="{ standalone: true }"
              (ngModelChange)="toTime.set(isoOfTime($event))"
            />
          </div>
          <span [class]="cx('note')" [pBind]="ptm('note')">{{ zoneText() }}</span>
          @if (customError(); as error) {
            <p-message severity="error" variant="simple" size="small">{{ error === 'incomplete' ? texts().oxTimeRangeIncomplete : texts().oxTimeRangeInvalid }}</p-message>
          }
          <div [class]="cx('actions')" [pBind]="ptm('actions')">
            <p-button type="submit" size="small" [label]="texts().oxTimeRangeApply" [disabled]="customError() !== null" />
          </div>
        </form>
      </div>
    </p-popover>
  `,
  providers: [TimeRangeStyle, { provide: TIME_RANGE_INSTANCE, useExisting: OxTimeRange }, { provide: PARENT_INSTANCE, useExisting: OxTimeRange }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxTimeRange extends BaseComponent<TimeRangePassThrough> {
  componentName = 'OxTimeRange';
  $pcOxTimeRange: OxTimeRange | undefined = inject(TIME_RANGE_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(TimeRangeStyle);

  /** The range on show. */
  readonly value = input<TimeRange>({ from: 'now-1h', to: 'now', timezone: 'UTC', preset: '1h' });
  /** The clock relative ranges resolve against, epoch ms. */
  readonly now = input(Date.now());
  /** The quick ranges offered, in order. */
  readonly presets = input<readonly TimeRangePreset[]>(TIME_RANGE_PRESETS);
  /** The language of the dates in the button (`nl`); the browser's when absent. */
  readonly locale = input<string | undefined>(undefined);
  /** Show the zone beside the button too (it is always in the button's name and the panel). */
  readonly showZone = input(true, { transform: booleanAttribute });
  /** Turns the button off, so the panel cannot be opened. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** A preset or a custom range was applied. */
  readonly onChange = output<TimeRange>();

  private readonly panel = viewChild.required<Popover>('panel');
  private readonly translated = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  protected readonly id = `ox-time-range-${nextId++}`;
  protected readonly editing = signal(false);
  protected readonly fromDate = signal<string | null>(null);
  protected readonly fromTime = signal<string | null>(null);
  protected readonly toDate = signal<string | null>(null);
  protected readonly toTime = signal<string | null>(null);
  protected readonly texts = computed(() => this.translated().texts);
  protected readonly aria = computed(() => this.translated().aria);
  protected readonly fromDateValue = computed(() => dateOf(this.fromDate()));
  protected readonly fromTimeValue = computed(() => timeOf(this.fromTime()));
  protected readonly toDateValue = computed(() => dateOf(this.toDate()));
  protected readonly toTimeValue = computed(() => timeOf(this.toTime()));
  protected readonly isoOfDate = isoOfDate;
  protected readonly isoOfTime = isoOfTime;

  protected readonly zoneText = computed(() => `${this.value().timezone} (UTC${formatOffset(this.now(), this.value().timezone)})`);

  protected readonly triggerLabel = computed(() => {
    const range = this.value();
    const absolute = formatRange(range, this.now(), this.locale() ?? 'en');
    if (!range.preset) return absolute;
    const name = this.presetName(range.preset);
    return isRelative(range) && absolute ? `${name} · ${absolute}` : name;
  });
  protected readonly ariaLabelText = computed(() => `${this.aria().oxTimeRangeLabel}: ${this.triggerLabel()}, ${this.zoneText()}`);

  /** Why the custom range cannot be applied, or null. */
  protected readonly customError = computed<'incomplete' | 'invalid' | null>(() => {
    const zone = this.value().timezone;
    const from = zonedInstant(this.fromDate() ?? '', this.fromTime() ?? '', zone);
    const to = zonedInstant(this.toDate() ?? '', this.toTime() ?? '', zone);
    if (from === null || to === null) return 'incomplete';
    return from < to ? null : 'invalid';
  });

  protected readonly opened = signal(false);

  /** What the button says about the panel, over what `pt` gives it. */
  protected triggerAttributes(): Record<string, unknown> {
    return { ...(this.ptm('trigger') as Record<string, unknown> | undefined), 'aria-haspopup': 'dialog', 'aria-expanded': this.opened() };
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  protected presetName(preset: TimeRangePreset): string {
    return this.texts()[timeRangePresetKey(preset)] ?? preset;
  }

  protected openPanel(event: Event): void {
    // The custom fields start from the range on screen.
    const range = this.value();
    const resolved = resolveRange(range, this.now());
    if (resolved) {
      const from = zonedParts(resolved.from, range.timezone);
      const to = zonedParts(resolved.to, range.timezone);
      this.fromDate.set(from.date);
      this.fromTime.set(from.time);
      this.toDate.set(to.date);
      this.toTime.set(to.time);
    }
    this.editing.set(true);
    this.panel().toggle(event);
  }

  protected choosePreset(preset: TimeRangePreset): void {
    this.onChange.emit(presetRange(preset, this.value().timezone));
    this.panel().hide();
  }

  protected applyCustom(): void {
    if (this.customError() !== null) return;
    const zone = this.value().timezone;
    const from = zonedInstant(this.fromDate() ?? '', this.fromTime() ?? '', zone);
    const to = zonedInstant(this.toDate() ?? '', this.toTime() ?? '', zone);
    if (from === null || to === null) return;
    this.onChange.emit(absoluteRange(from, to, zone));
    this.panel().hide();
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): { texts: typeof DEFAULT_TEXTS; aria: typeof DEFAULT_ARIA } {
    const translation = (this.config.translation ?? {}) as Readonly<Record<string, unknown>>;
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, unknown>>;
    const pick = <T extends Record<string, string>>(defaults: T, from: Readonly<Record<string, unknown>>): T => {
      const out: Record<string, string> = {};
      for (const [key, fallback] of Object.entries(defaults)) out[key] = typeof from[key] === 'string' ? (from[key] as string) : fallback;
      return out as T;
    };
    return { texts: pick(DEFAULT_TEXTS, translation), aria: pick(DEFAULT_ARIA, aria) };
  }
}

/** For a component that may not import Optimus itself. */
export const OX_TIME_RANGE_IMPORTS = [OxTimeRange] as const;
