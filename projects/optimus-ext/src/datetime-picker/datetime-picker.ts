import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  InjectionToken,
  TemplateRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  forwardRef,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { BaseEditableHolder } from '@openng/optimus-ui/baseeditableholder';
import { Bind } from '@openng/optimus-ui/bind';
import { Button } from '@openng/optimus-ui/button';
import { Popover } from '@openng/optimus-ui/popover';
import { OxMiniMonth } from 'optimus-ext/mini-month';
import { dateOf, timeOf, todayLocal, type LocalDate, type LocalDateTime } from 'optimus-ext/scheduler';
import { map } from 'rxjs';
import { DEFAULT_PICKER_TIME, clampDateTime, dayBlocked, hourOf, hourOptions, listTarget, minuteOf, minuteOptions, pad2, parseDateTime } from './datetime-picker-model';
import { DatetimePickerStyle } from './datetime-picker-style';

/** A change of the value: the event that made it and the new value (`null` when cleared). */
export interface DatetimePickerChangeEvent {
  readonly originalEvent: Event;
  readonly value: LocalDateTime | null;
}

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface DatetimePickerPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  trigger?: Record<string, unknown>;
  value?: Record<string, unknown>;
  placeholder?: Record<string, unknown>;
  panel?: Record<string, unknown>;
  body?: Record<string, unknown>;
  time?: Record<string, unknown>;
  list?: Record<string, unknown>;
  item?: Record<string, unknown>;
  foot?: Record<string, unknown>;
}

/**
 * The texts it speaks or shows. `placeholder`, `today`, `clear` and `done` are top-level keys of
 * Optimus's `translation`; `dialog`, `time`, `hours` and `minutes` are spoken, so they are under
 * `translation.aria`. The calendar's own words are `ox-mini-month`'s.
 */
export const DATETIME_PICKER_TRANSLATION_KEYS = {
  placeholder: 'oxDatetimePickerPlaceholder',
  today: 'oxDatetimePickerToday',
  clear: 'oxDatetimePickerClear',
  done: 'oxDatetimePickerDone',
  dialog: 'oxDatetimePickerDialog',
  time: 'oxDatetimePickerTime',
  hours: 'oxDatetimePickerHours',
  minutes: 'oxDatetimePickerMinutes',
} as const;

const DEFAULT_TEXTS = {
  placeholder: 'Pick a date and time',
  today: 'Today',
  clear: 'Clear',
  done: 'Done',
  dialog: 'Date and time',
  time: 'Time',
  hours: 'Hours',
  minutes: 'Minutes',
};

const SPOKEN: readonly string[] = ['dialog', 'time', 'hours', 'minutes'];

/** What the value slot draws in the field. */
export interface DatetimePickerValueContext {
  /** The value in words, such as "Tue, Oct 27, 2026, 14:30". */
  readonly $implicit: string;
  /** The value, `YYYY-MM-DDTHH:mm`. */
  readonly value: LocalDateTime;
}

/** Draws the field's value in place of its text; the calendar icon stays. Say the date in words: it is what the field's name carries. */
@Directive({ selector: 'ng-template[oxDatetimePickerValue]' })
export class OxDatetimePickerValue {
  readonly template = inject<TemplateRef<DatetimePickerValueContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxDatetimePickerValue, context: unknown): context is DatetimePickerValueContext {
    void context;
    return true;
  }
}

const DATETIME_PICKER_INSTANCE = new InjectionToken<OxDatetimePicker>('DATETIME_PICKER_INSTANCE');

export const DATETIME_PICKER_VALUE_ACCESSOR = {
  provide: NG_VALUE_ACCESSOR,
  useExisting: forwardRef(() => OxDatetimePicker),
  multi: true,
};

/**
 * One field for a day and a time: a button showing the value that opens a calendar (Monday first)
 * beside two 24-hour lists. The value is `YYYY-MM-DDTHH:mm` in and out (`null` when empty), the
 * viewer's own wall clock. `min` and `max` (same shape, inclusive) grey out days and times outside
 * them, and a pick that would land outside moves to the nearest allowed moment. A form control
 * (`ngModel`, `formControl`). The calendar is `ox-mini-month`.
 *
 * **Keyboard.** On the calendar the arrow keys move by day and week, Page Up and Page Down by
 * month, Home and End to the ends of the week, Enter or Space picks. In the hour and minute lists
 * Up, Down, Home and End pick the neighbour straight away. Escape closes and returns to the field.
 *
 * ```html
 * <ox-datetime-picker [(ngModel)]="start" [min]="now" ariaLabel="Start" />
 * ```
 */
@Component({
  selector: 'ox-datetime-picker',
  imports: [Bind, Button, NgTemplateOutlet, OxMiniMonth, Popover],
  template: `
    <button
      #trigger
      type="button"
      [class]="cx('trigger')"
      [pBind]="ptm('trigger')"
      [attr.id]="inputId() ?? null"
      [disabled]="$disabled()"
      [attr.aria-label]="triggerName()"
      [attr.aria-invalid]="invalid() ? true : null"
      aria-haspopup="dialog"
      (click)="toggle($event)"
    >
      <i class="pi pi-calendar" aria-hidden="true"></i>
      @if (label(); as text) {
        @if (ownValue(); as slot) {
          <ng-container [ngTemplateOutlet]="slot" [ngTemplateOutletContext]="{ $implicit: text, value: modelValue() }" />
        } @else {
          <span [class]="cx('value')" [pBind]="ptm('value')">{{ text }}</span>
        }
      } @else {
        <span [class]="cx('placeholder')" [pBind]="ptm('placeholder')">{{ placeholder() ?? texts().placeholder }}</span>
      }
    </button>

    <p-popover #popover appendTo="body" [ariaLabel]="ariaLabel() ?? texts().dialog" (onShow)="opened($event)" (onHide)="closed($event)">
      <div #panel [class]="cx('panel')" [pBind]="ptm('panel')">
        <div [class]="cx('body')" [pBind]="ptm('body')">
          <ox-mini-month [date]="day()" [today]="today()" [locale]="locale()" [disabledDay]="isBlocked" (onDayClick)="pickDay($event.date, $event.originalEvent)" />

          <div [class]="cx('time')" [pBind]="ptm('time')" role="group" [attr.aria-label]="texts().time">
            <div [class]="cx('list')" [pBind]="ptm('list')" role="listbox" tabindex="-1" [attr.aria-label]="texts().hours" (keydown)="onListKeydown($event, 'h')">
              @for (item of hours(); track item.value) {
                <button
                  type="button"
                  role="option"
                  [class]="cx('item', { on: item.on, blocked: item.blocked })"
                  [pBind]="ptm('item')"
                  [attr.data-h]="item.value"
                  [attr.tabindex]="item.tab ? 0 : -1"
                  [attr.aria-selected]="item.on"
                  [attr.aria-disabled]="item.blocked ? 'true' : null"
                  (click)="item.blocked || pickHour(item.value, $event)"
                >
                  {{ item.text }}
                </button>
              }
            </div>
            <div [class]="cx('list')" [pBind]="ptm('list')" role="listbox" tabindex="-1" [attr.aria-label]="texts().minutes" (keydown)="onListKeydown($event, 'm')">
              @for (item of minutes(); track item.value) {
                <button
                  type="button"
                  role="option"
                  [class]="cx('item', { on: item.on, blocked: item.blocked })"
                  [pBind]="ptm('item')"
                  [attr.data-m]="item.value"
                  [attr.tabindex]="item.tab ? 0 : -1"
                  [attr.aria-selected]="item.on"
                  [attr.aria-disabled]="item.blocked ? 'true' : null"
                  (click)="item.blocked || pickMinute(item.value, $event)"
                >
                  {{ item.text }}
                </button>
              }
            </div>
          </div>
        </div>

        <div [class]="cx('foot')" [pBind]="ptm('foot')">
          <p-button [autofocus]="false" [buttonProps]="noAutofocus" type="button" size="small" [text]="true" [label]="texts().today" (onClick)="setToday($event)" />
          @if (clearable()) {
            <p-button [autofocus]="false" [buttonProps]="noAutofocus" type="button" size="small" severity="secondary" [text]="true" [label]="texts().clear" (onClick)="clear($event)" />
          }
          <span [class]="cx('spacer')"></span>
          <p-button [autofocus]="false" [buttonProps]="noAutofocus" type="button" size="small" [label]="texts().done" (onClick)="popover.hide()" />
        </div>
      </div>
    </p-popover>
  `,
  providers: [DATETIME_PICKER_VALUE_ACCESSOR, DatetimePickerStyle, { provide: DATETIME_PICKER_INSTANCE, useExisting: OxDatetimePicker }, { provide: PARENT_INSTANCE, useExisting: OxDatetimePicker }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')", '[attr.id]': 'null' },
  hostDirectives: [Bind],
})
export class OxDatetimePicker extends BaseEditableHolder<DatetimePickerPassThrough> {
  componentName = 'OxDatetimePicker';
  $pcOxDatetimePicker: OxDatetimePicker | undefined = inject(DATETIME_PICKER_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  /** Optimus writes `autofocus` on every button unless told not to, and a popover or dialog then focuses the first one. */
  protected readonly noAutofocus = { autofocus: false };
  _componentStyle = inject(DatetimePickerStyle);

  /** Names the field's button, so a `<label for>` points at it; the host keeps no `id`. */
  readonly inputId = input<string | null>(null);
  /** The field's accessible name (already translated); the value is read after it. */
  readonly ariaLabel = input<string | null>(null);
  /** The text of an empty field (already translated); the translation's when `null`. */
  readonly placeholder = input<string | null>(null);
  /** Earliest allowed moment, `YYYY-MM-DDTHH:mm`, inclusive. */
  readonly min = input<LocalDateTime | null>(null);
  /** Latest allowed moment, inclusive. */
  readonly max = input<LocalDateTime | null>(null);
  /** The minute list's step (5 gives 00, 05 … 55). Any minute written to the model still shows. */
  readonly minuteStep = input(5);
  /** Shows *Clear*. */
  readonly clearable = input(true, { transform: booleanAttribute });
  /** The locale of the month and the day names. */
  readonly locale = input('en');
  /** `oxDatetimePickerValue` as an input, for a wrapper that passes its own content on. */
  readonly valueTemplate = input<TemplateRef<DatetimePickerValueContext> | null>(null);

  /** The value changed by a pick or *Clear*. */
  readonly onChange = output<DatetimePickerChangeEvent>();
  /** The panel opened. */
  readonly onShow = output<void>();
  /** The panel closed; focus is back on the field. */
  readonly onHide = output<void>();

  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  private readonly popover = viewChild.required(Popover);
  private readonly valueSlot = contentChild(OxDatetimePickerValue);
  protected readonly ownValue = computed(() => this.valueTemplate() ?? this.valueSlot()?.template ?? null);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  protected readonly today = computed<LocalDate>(() => todayLocal());
  /** The selected day, `null` when empty. */
  protected readonly day = computed<LocalDate | null>(() => {
    const value = this.modelValue() as LocalDateTime | null | undefined;
    return value ? dateOf(value) : null;
  });
  protected readonly isBlocked = (day: LocalDate): boolean => dayBlocked(day, this.min(), this.max());

  protected readonly label = computed(() => {
    const value = parseDateTime(this.modelValue() as string | null | undefined);
    if (!value) return null;
    const format = new Intl.DateTimeFormat(this.locale(), { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
    return `${format.format(new Date(`${dateOf(value)}T00:00:00Z`))}, ${timeOf(value)}`;
  });
  protected readonly triggerName = computed(() => {
    const name = this.ariaLabel();
    const label = this.label();
    return name ? (label ? `${name}: ${label}` : name) : null;
  });

  private readonly current = computed(() => parseDateTime(this.modelValue() as string | null | undefined));
  protected readonly hours = computed(() => hourOptions(this.current(), this.today(), this.min(), this.max()));
  protected readonly minutes = computed(() => minuteOptions(this.current(), this.today(), this.min(), this.max(), this.minuteStep()));

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  override writeControlValue(value: unknown, setModelValue?: (value: unknown) => void): void {
    setModelValue?.(parseDateTime(value as string | null | undefined));
  }

  /** Opens or closes the panel. */
  toggle(event: Event): void {
    if (this.$disabled()) return;
    this.popover().toggle(event, this.trigger().nativeElement);
  }

  protected opened(event: unknown): void {
    void event;
    this.onShow.emit();
    this.focusSoon('[data-day][tabindex="0"]');
    afterNextRender(() => this.showChosenTime(), { injector: this.injector });
  }

  /** Each time list opens with its chosen hour or minute in the middle; only the list scrolls. */
  private showChosenTime(): void {
    for (const item of this.panel()?.nativeElement.querySelectorAll<HTMLElement>('[role="option"][tabindex="0"]') ?? []) {
      const list = item.parentElement;
      if (list) list.scrollTop += item.getBoundingClientRect().top - list.getBoundingClientRect().top - (list.clientHeight - item.offsetHeight) / 2;
    }
  }

  protected closed(event: unknown): void {
    void event;
    this.onModelTouched();
    this.trigger().nativeElement.focus();
    this.onHide.emit();
  }

  protected pickDay(day: LocalDate, event: Event): void {
    if (this.isBlocked(day)) return;
    const value = this.current();
    this.commit(`${day}T${timeOf(value ?? `${day}T${DEFAULT_PICKER_TIME}`)}`, event);
  }

  protected pickHour(hour: number, event: Event): void {
    const value = this.current();
    this.commit(`${dateOf(value ?? `${this.today()}T00:00`)}T${pad2(hour)}:${pad2(value ? minuteOf(value) : 0)}`, event);
  }

  protected pickMinute(minute: number, event: Event): void {
    const value = this.current();
    this.commit(`${dateOf(value ?? `${this.today()}T00:00`)}T${pad2(hourOf(value))}:${pad2(minute)}`, event);
  }

  protected setToday(event: Event): void {
    this.pickDay(this.today(), event);
  }

  protected clear(event: Event): void {
    this.writeModelValue(null);
    this.onModelChange(null);
    this.onModelTouched();
    this.onChange.emit({ originalEvent: event, value: null });
    this.popover().hide();
  }

  protected onListKeydown(event: KeyboardEvent, kind: 'h' | 'm'): void {
    const target = listTarget(kind === 'h' ? this.hours() : this.minutes(), kind === 'h' ? hourOf(this.current()) : minuteOf(this.current()), event.key);
    if (target === undefined) return;
    event.preventDefault();
    if (kind === 'h') this.pickHour(target, event);
    else this.pickMinute(target, event);
    this.focusSoon(`[data-${kind}="${target}"]`);
  }

  private focusSoon(selector: string): void {
    afterNextRender(() => this.panel()?.nativeElement.querySelector<HTMLElement>(selector)?.focus(), { injector: this.injector });
  }

  private commit(next: LocalDateTime, event: Event): void {
    const clamped = clampDateTime(next, this.min(), this.max());
    if (clamped === this.current()) return;
    this.writeModelValue(clamped);
    this.onModelChange(clamped);
    this.onChange.emit({ originalEvent: event, value: clamped });
  }

  private readTexts(): Readonly<Record<keyof typeof DEFAULT_TEXTS, string>> {
    const top = (this.config.translation ?? {}) as unknown as Readonly<Record<string, unknown>>;
    const aria = (top['aria'] ?? {}) as Readonly<Record<string, unknown>>;
    return Object.fromEntries(
      (Object.keys(DEFAULT_TEXTS) as (keyof typeof DEFAULT_TEXTS)[]).map((name) => {
        const value = (SPOKEN.includes(name) ? aria : top)[DATETIME_PICKER_TRANSLATION_KEYS[name]];
        return [name, typeof value === 'string' ? value : DEFAULT_TEXTS[name]];
      }),
    ) as Record<keyof typeof DEFAULT_TEXTS, string>;
  }
}
