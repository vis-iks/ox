import { ChangeDetectionStrategy, Component, InjectionToken, ViewEncapsulation, booleanAttribute, computed, forwardRef, inject, input, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { BaseEditableHolder } from '@openng/optimus-ui/baseeditableholder';
import { Bind } from '@openng/optimus-ui/bind';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { map } from 'rxjs';
import {
  type RecurrenceRule,
  type RepeatEnd,
  type RepeatFrequency,
  WEEKDAYS,
  WORK_WEEK,
  defaultRule,
  isEveryWeekday,
  normalizeRule,
  occurrences,
  parseCron,
  toCron,
} from './recurrence';
import { type LocalDate, addDays, toUtc, todayLocal, weekdayOf } from './recurrence-dates';
import { RecurrenceEditorStyle } from './recurrence-editor-style';

/** A rule committed: the new rule (`null` = does not repeat). */
export interface RecurrenceEditorChangeEvent {
  readonly value: RecurrenceRule | null;
}

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface RecurrenceEditorPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  preset?: Record<string, unknown>;
  grid?: Record<string, unknown>;
  inline?: Record<string, unknown>;
  label?: Record<string, unknown>;
  unit?: Record<string, unknown>;
  interval?: Record<string, unknown>;
  days?: Record<string, unknown>;
  end?: Record<string, unknown>;
  count?: Record<string, unknown>;
  until?: Record<string, unknown>;
  preview?: Record<string, unknown>;
  summary?: Record<string, unknown>;
  next?: Record<string, unknown>;
  cron?: Record<string, unknown>;
  cronInput?: Record<string, unknown>;
  hint?: Record<string, unknown>;
}

/**
 * The words it shows, English by default. `{n}`, `{days}`, `{day}`, `{date}` and `{count}` are filled
 * in. Spoken-only ones are keys of `translation.aria`, the visible ones are at the top level of
 * `translation`, both as `oxRecurrenceEditor<Key>` (see `RECURRENCE_EDITOR_TRANSLATION_KEYS`).
 */
const DEFAULT_TEXTS = {
  // Spoken only: `translation.aria`.
  repeat: 'Repeat',
  interval: 'Repeat every',
  weekdays: 'On these days',
  count: 'Number of times',
  until: 'Last day',
  next: 'Next dates',
  // Visible: top level of `translation`.
  every: 'Every',
  on: 'On',
  ends: 'Ends',
  timesUnit: 'times',
  cron: 'Cron expression',
  cronInvalid: 'Not a cron expression this editor can show. Try 0 9 * * 1-5.',
  cronNone: 'Cron cannot say this rule (it counts, ends or skips periods).',
  presetNone: 'Does not repeat',
  presetDaily: 'Every day',
  presetWeekdays: 'Every weekday',
  presetWeekly: 'Every week',
  presetMonthly: 'Every month',
  presetYearly: 'Every year',
  unitDailyOne: 'day',
  unitDailyMany: 'days',
  unitWeeklyOne: 'week',
  unitWeeklyMany: 'weeks',
  unitMonthlyOne: 'month',
  unitMonthlyMany: 'months',
  unitYearlyOne: 'year',
  unitYearlyMany: 'years',
  endNever: 'Never',
  endCount: 'After',
  endUntil: 'On',
  summaryNone: 'Does not repeat',
  summaryDaily: 'Every day',
  summaryDailyN: 'Every {n} days',
  summaryWeekdays: 'Every weekday',
  summaryWeeklyOn: 'Every week on {days}',
  summaryWeeklyOnN: 'Every {n} weeks on {days}',
  summaryMonthly: 'Every month on day {day}',
  summaryMonthlyN: 'Every {n} months on day {day}',
  summaryYearly: 'Every year on {date}',
  summaryYearlyN: 'Every {n} years on {date}',
  summaryTimes: '{count} times',
  summaryUntil: 'until {date}',
} as const;

export type RecurrenceEditorTextKey = keyof typeof DEFAULT_TEXTS;
export type RecurrenceEditorTexts = Readonly<Record<RecurrenceEditorTextKey, string>>;

const SPOKEN: ReadonlySet<RecurrenceEditorTextKey> = new Set(['repeat', 'interval', 'weekdays', 'count', 'until', 'next']);

/** The translation key of a text: `oxRecurrenceEditor<Key>`, under `translation.aria` for the spoken ones, at the top level for the others. */
export const RECURRENCE_EDITOR_TRANSLATION_KEYS = Object.fromEntries(
  (Object.keys(DEFAULT_TEXTS) as RecurrenceEditorTextKey[]).map((key) => [key, `oxRecurrenceEditor${key[0].toUpperCase()}${key.slice(1)}`]),
) as Readonly<Record<RecurrenceEditorTextKey, string>>;

type Preset = 'none' | 'weekdays' | RepeatFrequency;
type EndKind = RepeatEnd['kind'];
interface Option<V> {
  readonly label: string;
  readonly value: V;
}

/** A Monday, to turn weekday numbers into names with `Intl`. */
const A_MONDAY: LocalDate = '2024-01-01';
const PRESETS = ['none', 'daily', 'weekdays', 'weekly', 'monthly', 'yearly'] as const;
const END_KINDS = ['never', 'count', 'until'] as const;
const RECURRENCE_EDITOR_INSTANCE = new InjectionToken<OxRecurrenceEditor>('RECURRENCE_EDITOR_INSTANCE');
let nextId = 0;

export const RECURRENCE_EDITOR_VALUE_ACCESSOR = {
  provide: NG_VALUE_ACCESSOR,
  useExisting: forwardRef(() => OxRecurrenceEditor),
  multi: true,
};

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

function cap(key: string): string {
  return key[0].toUpperCase() + key.slice(1);
}

/** `yyyy-mm-dd` to a local-midnight `Date` (the date box's model). */
function toDate(value: LocalDate): Date {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function toIso(date: Date): LocalDate {
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * Edits how an event or job repeats, as a `RecurrenceRule | null` (`null` = does not repeat; see
 * `recurrence.ts` for the rule and its `RRULE` and cron spellings). A preset (every day, every
 * weekday, weekly, monthly, yearly) sets the rule; below it the interval, the weekdays of a weekly
 * rule and how it ends refine it. A sentence says the rule in words and the next dates show it from
 * `start`. `showCron` adds a cron field that reads and writes the same rule at `time`, for
 * schedules rather than calendar events. A form control (`ngModel`, `formControl`) like every
 * Optimus input.
 *
 * ```html
 * <ox-recurrence-editor [(ngModel)]="rule" start="2026-10-12" [showCron]="true" />
 * ```
 *
 * Every word has an English default from Optimus's translation, and `texts` replaces any of them.
 */
@Component({
  selector: 'ox-recurrence-editor',
  imports: [Bind, FormsModule, Select, InputNumber, SelectButton, DatePicker, InputText],
  template: `
    <p-select
      [class]="cx('preset')"
      [pt]="part('preset')"
      [fluid]="true"
      appendTo="body"
      [autofocus]="false"
      [inputId]="inputId()"
      [options]="presetOptions()"
      optionLabel="label"
      optionValue="value"
      [ariaLabel]="text('repeat')"
      [ngModel]="preset()"
      [ngModelOptions]="{ standalone: true }"
      [disabled]="$disabled()"
      (ngModelChange)="setPreset($event)"
    />

    @if (rule(); as current) {
      <div [class]="cx('grid')" [pBind]="ptm('grid')">
        <span [class]="cx('label')" [pBind]="ptm('label')">{{ text('every') }}</span>
        <div [class]="cx('inline')" [pBind]="ptm('inline')">
          <p-inputnumber
            [class]="cx('interval')"
            [pt]="part('interval')"
            [min]="1"
            [max]="99"
            [useGrouping]="false"
            [ariaLabel]="text('interval')"
            [ngModel]="current.interval"
            [ngModelOptions]="{ standalone: true }"
            [disabled]="$disabled()"
            (ngModelChange)="setInterval($event)"
          />
          <span [class]="cx('unit')" [pBind]="ptm('unit')">{{ unit() }}</span>
        </div>

        @if (current.freq === 'weekly') {
          <span [class]="cx('label')" [pBind]="ptm('label')">{{ text('on') }}</span>
          <p-selectbutton
            [class]="cx('days')"
            [pt]="part('days')"
            [options]="days()"
            optionLabel="label"
            optionValue="value"
            [multiple]="true"
            [allowEmpty]="false"
            size="small"
            [attr.aria-label]="text('weekdays')"
            [ngModel]="effectiveWeekdays()"
            [ngModelOptions]="{ standalone: true }"
            [disabled]="$disabled()"
            (ngModelChange)="setWeekdays($event)"
          >
            <!-- The short name is shown, the full one is spoken. -->
            <ng-template #item let-day>
              <span aria-hidden="true">{{ day.label }}</span><span class="p-hidden-accessible">{{ day.name }}</span>
            </ng-template>
          </p-selectbutton>
        }

        <span [class]="cx('label')" [pBind]="ptm('label')">{{ text('ends') }}</span>
        <div [class]="cx('inline')" [pBind]="ptm('inline')">
          <p-select
            [class]="cx('end')"
            [pt]="part('end')"
            appendTo="body"
            [autofocus]="false"
            [options]="endOptions()"
            optionLabel="label"
            optionValue="value"
            [ariaLabel]="text('ends')"
            [ngModel]="current.end.kind"
            [ngModelOptions]="{ standalone: true }"
            [disabled]="$disabled()"
            (ngModelChange)="setEndKind($event)"
          />
          @if (current.end.kind === 'count') {
            <p-inputnumber
              [class]="cx('count')"
              [pt]="part('count')"
              [min]="1"
              [max]="999"
              [useGrouping]="false"
              [ariaLabel]="text('count')"
              [ngModel]="current.end.count"
              [ngModelOptions]="{ standalone: true }"
              [disabled]="$disabled()"
              (ngModelChange)="setCount($event)"
            />
            <span [class]="cx('unit')" [pBind]="ptm('unit')">{{ text('timesUnit') }}</span>
          } @else if (current.end.kind === 'until') {
            <p-datepicker
              [class]="cx('until')"
              [pt]="part('until')"
              appendTo="body"
              [autofocus]="false"
              [showIcon]="true"
              iconDisplay="input"
              dateFormat="yy-mm-dd"
              [firstDayOfWeek]="1"
              [ariaLabel]="text('until')"
              [minDate]="minDate()"
              [ngModel]="untilDate()"
              [ngModelOptions]="{ standalone: true }"
              [disabled]="$disabled()"
              (ngModelChange)="setUntil($event)"
            />
          }
        </div>
      </div>
    }

    <div [class]="cx('preview')" [pBind]="ptm('preview')">
      <p [class]="cx('summary')" [pBind]="ptm('summary')" aria-live="polite">
        <i class="pi pi-sync" aria-hidden="true"></i>{{ summary() }}
      </p>
      @if (next().length) {
        <ul [class]="cx('next')" [pBind]="ptm('next')" [attr.aria-label]="text('next')">
          @for (item of next(); track item.day) {
            <li>{{ item.label }}</li>
          }
        </ul>
      }
    </div>

    @if (showCron() && rule()) {
      <div [class]="cx('cron')" [pBind]="ptm('cron')">
        <label [class]="cx('label')" [pBind]="ptm('label')" [attr.for]="cronId">{{ text('cron') }}</label>
        <input
          pInputText
          type="text"
          [class]="cx('cronInput')"
          [pt]="part('cronInput')"
          [attr.id]="cronId"
          placeholder="0 9 * * 1-5"
          [attr.aria-label]="text('cron')"
          [attr.aria-invalid]="cronInvalid() ? 'true' : null"
          [invalid]="cronInvalid()"
          [disabled]="$disabled()"
          [value]="cronDraft() ?? cron() ?? ''"
          (input)="setCron($event)"
        />
        @if (cronInvalid()) {
          <p [class]="cx('hint', { error: true })" [pBind]="ptm('hint')" role="alert">{{ text('cronInvalid') }}</p>
        } @else if (!cron()) {
          <p [class]="cx('hint', { error: false })" [pBind]="ptm('hint')">{{ text('cronNone') }}</p>
        }
      </div>
    }
  `,
  providers: [
    RECURRENCE_EDITOR_VALUE_ACCESSOR,
    RecurrenceEditorStyle,
    { provide: RECURRENCE_EDITOR_INSTANCE, useExisting: OxRecurrenceEditor },
    { provide: PARENT_INSTANCE, useExisting: OxRecurrenceEditor },
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxRecurrenceEditor extends BaseEditableHolder<RecurrenceEditorPassThrough> {
  componentName = 'OxRecurrenceEditor';
  $pcOxRecurrenceEditor: OxRecurrenceEditor | undefined = inject(RECURRENCE_EDITOR_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(RecurrenceEditorStyle);

  /** The first day of the series: weekly rules without weekdays and monthly and yearly rules follow it. */
  readonly start = input<LocalDate>(todayLocal());
  /** `HH:MM` for the cron field. */
  readonly time = input('09:00');
  /** Also show a cron expression for the rule, editable. */
  readonly showCron = input(false, { transform: booleanAttribute });
  /** How many coming dates the preview lists; 0 hides it. */
  readonly previewCount = input(5);
  /** The `id` of the preset box, for a `<label for>`. */
  readonly inputId = input<string | undefined>(undefined);
  /** Language of weekday and date names; defaults to the page's (`<html lang>`, else the browser's). */
  readonly locale = input<string | undefined>(undefined);
  /** Replaces any of the translation's words (see `RecurrenceEditorTextKey`). */
  readonly texts = input<Readonly<Partial<Record<RecurrenceEditorTextKey, string>>>>({});
  /** A rule was committed by the user (not by the form writing a value). */
  readonly onChange = output<RecurrenceEditorChangeEvent>();

  private readonly translated = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  private readonly words = computed<RecurrenceEditorTexts>(() => ({ ...this.translated(), ...this.texts() }));
  protected readonly cronId = `ox-recurrence-editor-cron-${nextId++}`;
  protected readonly cronDraft = signal<string | null>(null);

  protected readonly rule = computed<RecurrenceRule | null>(() => (this.modelValue() as RecurrenceRule | null | undefined) ?? null);
  private readonly language = computed(() => this.locale() ?? (typeof document === 'undefined' ? '' : document.documentElement.lang) ?? '');

  protected readonly preset = computed<Preset>(() => {
    const rule = this.rule();
    if (!rule) return 'none';
    return isEveryWeekday(rule) ? 'weekdays' : rule.freq;
  });

  protected readonly presetOptions = computed<Option<Preset>[]>(() => PRESETS.map((value) => ({ value, label: this.text(`preset${cap(value)}` as RecurrenceEditorTextKey) })));
  protected readonly endOptions = computed<Option<EndKind>[]>(() => END_KINDS.map((value) => ({ value, label: this.text(`end${cap(value)}` as RecurrenceEditorTextKey) })));

  protected readonly unit = computed(() => {
    const rule = this.rule();
    return this.text(`unit${cap(rule?.freq ?? 'daily')}${rule?.interval === 1 ? 'One' : 'Many'}` as RecurrenceEditorTextKey);
  });

  /** The weekday toggles, named in the language (`Mon`). */
  protected readonly days = computed<Option<number>[]>(() => {
    const format = this.formatter({ weekday: 'short' });
    const long = this.formatter({ weekday: 'long' });
    return WEEKDAYS.map((weekday) => {
      const day = toUtc(addDays(A_MONDAY, weekday));
      return { value: weekday, label: format.format(day), name: long.format(day) };
    });
  });

  protected readonly effectiveWeekdays = computed<readonly number[]>(() => {
    const rule = this.rule();
    if (!rule || rule.freq !== 'weekly') return [];
    return rule.weekdays.length ? rule.weekdays : [weekdayOf(this.start())];
  });

  protected readonly minDate = computed(() => toDate(this.start()));
  protected readonly untilDate = computed(() => {
    const end = this.rule()?.end;
    return end?.kind === 'until' ? toDate(end.until) : null;
  });

  protected readonly summary = computed(() => {
    const rule = this.rule();
    const w = this.words();
    if (!rule) return w.summaryNone;
    const n = rule.interval;
    const startDate = this.start();
    const short = this.formatter({ weekday: 'short' });
    let head: string;
    if (isEveryWeekday(rule)) head = w.summaryWeekdays;
    else if (rule.freq === 'weekly') {
      const names = this.effectiveWeekdays()
        .map((weekday) => short.format(toUtc(addDays(A_MONDAY, weekday))))
        .join(', ');
      head = fill(n === 1 ? w.summaryWeeklyOn : w.summaryWeeklyOnN, { n, days: names });
    } else if (rule.freq === 'monthly') head = fill(n === 1 ? w.summaryMonthly : w.summaryMonthlyN, { n, day: Number(startDate.slice(8)) });
    else if (rule.freq === 'yearly') head = fill(n === 1 ? w.summaryYearly : w.summaryYearlyN, { n, date: this.formatter({ day: 'numeric', month: 'long' }).format(toUtc(startDate)) });
    else head = fill(n === 1 ? w.summaryDaily : w.summaryDailyN, { n });
    if (rule.end.kind === 'count') return `${head}, ${fill(w.summaryTimes, { count: rule.end.count })}`;
    if (rule.end.kind === 'until') return `${head}, ${fill(w.summaryUntil, { date: this.longDay(rule.end.until) })}`;
    return head;
  });

  protected readonly next = computed(() => {
    const rule = this.rule();
    const count = this.previewCount();
    if (!rule || count <= 0) return [];
    return occurrences(rule, this.start(), count).map((day) => ({ day, label: this.longDay(day) }));
  });

  /** The cron text for the rule, or null when cron cannot say it (a count, every other week …). */
  protected readonly cron = computed(() => {
    const rule = this.rule();
    return rule ? toCron(rule, this.time(), this.start()) : null;
  });

  protected readonly cronInvalid = computed(() => this.cronDraft() !== null && parseCron(this.cronDraft() ?? '') === null);

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  override writeControlValue(value: unknown, setModelValue?: (value: unknown) => void): void {
    this.cronDraft.set(null);
    setModelValue?.(value ? normalizeRule(value as RecurrenceRule) : null);
  }

  protected text(key: RecurrenceEditorTextKey): string {
    return this.words()[key];
  }

  /** The `pt` of a child component: yours under `name`, on its root. */
  protected part(name: keyof RecurrenceEditorPassThrough): { root: Record<string, unknown> } {
    return { root: { ...this.ptm(name) } };
  }

  protected setPreset(preset: Preset | null | undefined): void {
    if (!preset) return;
    this.cronDraft.set(null);
    if (preset === 'none') return this.commit(null);
    const previous = this.rule();
    const end = previous?.end ?? { kind: 'never' as const };
    const interval = previous?.interval ?? 1;
    if (preset === 'weekdays') return this.commit({ freq: 'weekly', interval: 1, weekdays: WORK_WEEK, end });
    this.commit({ ...defaultRule(preset), interval, end });
  }

  protected setInterval(interval: number | null): void {
    const rule = this.rule();
    if (rule) this.commit({ ...rule, interval: interval ?? 1 });
  }

  protected setWeekdays(weekdays: readonly number[] | null): void {
    const rule = this.rule();
    // At least one day stays on: a weekly rule on no day never happens.
    if (rule && weekdays?.length) this.commit({ ...rule, weekdays });
  }

  protected setEndKind(kind: EndKind | null | undefined): void {
    const rule = this.rule();
    if (!rule || !kind) return;
    const end: RepeatEnd =
      kind === 'count' ? { kind, count: 10 } : kind === 'until' ? { kind, until: occurrences(rule, this.start(), 10).at(-1) ?? this.start() } : { kind };
    this.commit({ ...rule, end });
  }

  protected setCount(count: number | null): void {
    const rule = this.rule();
    if (rule) this.commit({ ...rule, end: { kind: 'count', count: count ?? 1 } });
  }

  protected setUntil(until: Date | null): void {
    const rule = this.rule();
    if (rule && until instanceof Date) this.commit({ ...rule, end: { kind: 'until', until: toIso(until) } });
  }

  protected setCron(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.cronDraft.set(value);
    const parsed = parseCron(value);
    if (parsed) this.commit(parsed.rule, true);
  }

  private commit(next: RecurrenceRule | null, keepDraft = false): void {
    const rule = next ? normalizeRule(next) : null;
    if (!keepDraft) this.cronDraft.set(null);
    this.writeModelValue(rule);
    this.onModelChange(rule);
    this.onModelTouched();
    this.onChange.emit({ value: rule });
  }

  private formatter(options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
    return new Intl.DateTimeFormat(this.language() || undefined, { ...options, timeZone: 'UTC' });
  }

  /** `Monday 12 October 2026` */
  private longDay(day: LocalDate): string {
    return this.formatter({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(toUtc(day));
  }

  /** The texts from Optimus's translation (`aria` for the spoken ones), English where a key is missing. */
  private readTexts(): RecurrenceEditorTexts {
    const translation = (this.config.translation ?? {}) as Readonly<Record<string, unknown>>;
    const aria = (translation['aria'] ?? {}) as Readonly<Record<string, string | undefined>>;
    const top = translation as Readonly<Record<string, string | undefined>>;
    return Object.fromEntries(
      (Object.keys(DEFAULT_TEXTS) as RecurrenceEditorTextKey[]).map((key) => {
        const name = RECURRENCE_EDITOR_TRANSLATION_KEYS[key];
        return [key, (SPOKEN.has(key) ? aria[name] : top[name]) ?? DEFAULT_TEXTS[key]];
      }),
    ) as RecurrenceEditorTexts;
  }
}
