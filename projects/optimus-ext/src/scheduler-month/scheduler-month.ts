import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, InjectionToken, type TemplateRef, ViewEncapsulation, computed, contentChild, inject, input, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import {
  type LocalDate,
  type SchedulerCalendar,
  type SchedulerDayClick,
  type SchedulerEvent,
  type SchedulerEventClick,
  type SchedulerEventContext,
  type SchedulerEventView,
  type SchedulerIconContext,
  OxSchedulerEvent,
  OxSchedulerIcon,
  dayList,
  eventView,
  fillText,
  readSchedulerTexts,
  todayLocal,
  viewRange,
  weekdayShort,
} from 'optimus-ext/scheduler';
import { map } from 'rxjs';
import { MONTH_EVENTS_PER_DAY, monthCells } from './scheduler-month-model';
import { SchedulerMonthStyle } from './scheduler-month-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface SchedulerMonthPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  body?: Record<string, unknown>;
  weekdays?: Record<string, unknown>;
  weekday?: Record<string, unknown>;
  days?: Record<string, unknown>;
  cell?: Record<string, unknown>;
  number?: Record<string, unknown>;
  event?: Record<string, unknown>;
  icon?: Record<string, unknown>;
  time?: Record<string, unknown>;
  title?: Record<string, unknown>;
  more?: Record<string, unknown>;
}

/** The text it shows, a top-level key of Optimus's `translation`: `more` (`{count}`), the link to the events that did not fit. */
export const SCHEDULER_MONTH_TRANSLATION_KEYS = {
  more: 'oxSchedulerMore',
} as const;

const DEFAULT_TEXTS = {
  more: '+{count} more',
};

const SCHEDULER_MONTH_INSTANCE = new InjectionToken<OxSchedulerMonth>('SCHEDULER_MONTH_INSTANCE');

/**
 * The month view: six weeks of day cells, the first events of each day as small links and "+N
 * more" for the rest. An event is a real link when `eventHref` gives it an address (a click is
 * reported as `onEventClick`, so an app can route it); a click on a cell's empty space reports
 * `onDayPick`, to create something that day.
 *
 * ```html
 * <ox-scheduler-month [month]="'2026-10-01'" [events]="events" [calendars]="calendars" [eventHref]="href" (onDayPick)="create($event)">
 *   <ng-template oxSchedulerEvent let-view>{{ view.time }} {{ view.title }}</ng-template>
 * </ox-scheduler-month>
 * ```
 */
@Component({
  selector: 'ox-scheduler-month',
  imports: [Bind, NgTemplateOutlet],
  template: `
    <ng-template #icon let-name let-size="size">
      @if (ownIcon(); as own) {
        <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: name, size }" />
      } @else {
        <i [class]="name" aria-hidden="true"></i>
      }
    </ng-template>

    <div [class]="cx('body')" [pBind]="ptm('body')">
      <div [class]="cx('weekdays')" [pBind]="ptm('weekdays')" aria-hidden="true">
        @for (weekday of weekdays(); track $index) {
          <span [class]="cx('weekday')" [pBind]="ptm('weekday')">{{ weekday }}</span>
        }
      </div>
      <div [class]="cx('days')" [pBind]="ptm('days')">
        @for (cell of cells(); track cell.day) {
          <div [class]="cx('cell', { cell })" [pBind]="ptm('cell')" (click)="pick($event, cell.day)" role="presentation">
            @if (dayHref()(cell.day); as href) {
              <a [class]="cx('number')" [pBind]="ptm('number')" [attr.href]="href" [attr.aria-current]="cell.today ? 'date' : null" (click)="dayClick($event, cell.day, href)">{{ cell.number }}</a>
            } @else {
              <span [class]="cx('number')" [pBind]="ptm('number')" [attr.aria-current]="cell.today ? 'date' : null">{{ cell.number }}</span>
            }
            @for (view of cell.views; track view.event.id) {
              <a
                [class]="cx('event', { allDay: view.event.allDay, open: view.open })"
                [pBind]="ptm('event')"
                [style.--hue]="view.hue"
                [attr.href]="view.href"
                [attr.role]="view.href ? null : 'button'"
                [attr.tabindex]="view.href ? null : 0"
                (click)="eventClick($event, view)"
                (keydown)="eventKey($event, view)"
              >
                @if (ownEvent(); as own) {
                  <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: view }" />
                } @else {
                  <span [class]="cx('icon')" [pBind]="ptm('icon')"><ng-container [ngTemplateOutlet]="icon" [ngTemplateOutletContext]="{ $implicit: view.icon, size: 13 }" /></span>
                  @if (view.time) {
                    <span [class]="cx('time')" [pBind]="ptm('time')">{{ view.time }}</span>
                  }
                  <span [class]="cx('title')" [pBind]="ptm('title')">{{ view.title }}</span>
                }
              </a>
            }
            @if (cell.more > 0) {
              @if (dayHref()(cell.day); as href) {
                <a [class]="cx('more')" [pBind]="ptm('more')" [attr.href]="href" (click)="dayClick($event, cell.day, href)">{{ moreText(cell.more) }}</a>
              } @else {
                <span [class]="cx('more')" [pBind]="ptm('more')">{{ moreText(cell.more) }}</span>
              }
            }
          </div>
        }
      </div>
    </div>
  `,
  providers: [SchedulerMonthStyle, { provide: SCHEDULER_MONTH_INSTANCE, useExisting: OxSchedulerMonth }, { provide: PARENT_INSTANCE, useExisting: OxSchedulerMonth }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxSchedulerMonth extends BaseComponent<SchedulerMonthPassThrough> {
  componentName = 'OxSchedulerMonth';
  $pcOxSchedulerMonth: OxSchedulerMonth | undefined = inject(SCHEDULER_MONTH_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(SchedulerMonthStyle);

  /** Any day of the month the grid is about; days outside it are muted. */
  readonly month = input<LocalDate>(todayLocal());
  /** The days on screen, Monday first; the six weeks around `month` when `null`. */
  readonly days = input<readonly LocalDate[] | null>(null);
  /** The events; each is drawn on every day it touches. */
  readonly events = input<readonly SchedulerEvent[]>([]);
  /** The calendars that colour the events and give them an icon. */
  readonly calendars = input<readonly SchedulerCalendar[]>([]);
  /** Today, marked in the grid; the viewer's today by default. */
  readonly today = input<LocalDate>(todayLocal());
  /** The locale the weekdays and times are said in. */
  readonly locale = input('en');
  /** A 12-hour clock (`9:30 AM`) instead of a 24-hour one. */
  readonly hour12 = input(false);
  /** The `id` of the open event, drawn solid. */
  readonly openId = input<string | null>(null);
  /** An event's address; an event with none is a button. Called inside the view, so it may read signals (a router's URL). */
  readonly eventHref = input<(event: SchedulerEvent) => string | null>(() => null);
  /** A day number's address (and its "+N more"); with none they are plain text. */
  readonly dayHref = input<(day: LocalDate) => string | null>(() => null);
  /** How many events a day cell lists before "+N more". */
  readonly maxPerDay = input(MONTH_EVENTS_PER_DAY);
  /** The icon of an event whose own and whose calendar's are missing. */
  readonly fallbackIcon = input('pi pi-calendar');

  /** A click on an event; call `originalEvent.preventDefault()` to follow its link yourself. */
  readonly onEventClick = output<SchedulerEventClick>();
  /** A click on a day's number or its "+N more"; call `originalEvent.preventDefault()` to follow its link yourself. */
  readonly onDayClick = output<SchedulerDayClick>();
  /** A click on a cell's empty space: the day, to create an event on. */
  readonly onDayPick = output<LocalDate>();

  /** `oxSchedulerEvent` and `oxSchedulerIcon` as inputs, for a wrapper that passes its own content on. */
  readonly eventTemplate = input<TemplateRef<SchedulerEventContext> | null>(null);
  /** The icon template as an input; the same as projecting `oxSchedulerIcon`. */
  readonly iconTemplate = input<TemplateRef<SchedulerIconContext> | null>(null);

  private readonly eventSlot = contentChild(OxSchedulerEvent);
  private readonly iconSlot = contentChild(OxSchedulerIcon);
  protected readonly ownEvent = computed(() => this.eventTemplate() ?? this.eventSlot()?.template ?? null);
  protected readonly ownIcon = computed(() => this.iconTemplate() ?? this.iconSlot()?.template ?? null);

  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  private readonly gridDays = computed(() => this.days() ?? dayList(viewRange('month', this.month())));
  protected readonly weekdays = computed(() => this.gridDays().slice(0, 7).map((day) => weekdayShort(day, this.locale())));

  protected readonly cells = computed(() => {
    const href = this.eventHref();
    return monthCells(this.gridDays(), this.month(), this.events(), this.today(), this.maxPerDay()).map((cell) => ({
      ...cell,
      views: cell.shown.map(
        (event): SchedulerEventView =>
          eventView(event, {
            part: 'month',
            calendars: this.calendars(),
            locale: this.locale(),
            hour12: this.hour12(),
            openId: this.openId(),
            href: href(event),
            fallbackIcon: this.fallbackIcon(),
            startOnly: true,
            show: { icon: true, time: true, where: false },
          }),
      ),
    }));
  });

  protected moreText(count: number): string {
    return fillText(this.texts().more, { count });
  }

  protected pick(event: MouseEvent, day: LocalDate): void {
    if ((event.target as Element | null)?.closest('a')) return;
    this.onDayPick.emit(day);
  }

  protected dayClick(event: MouseEvent, date: LocalDate, href: string): void {
    this.onDayClick.emit({ date, href, originalEvent: event });
  }

  protected eventClick(event: MouseEvent, view: SchedulerEventView): void {
    this.onEventClick.emit({ event: view.event, href: view.href, originalEvent: event });
  }

  /** An event without an address is a button: Enter and Space press it. */
  protected eventKey(event: KeyboardEvent, view: SchedulerEventView): void {
    if (view.href || (event.key !== 'Enter' && event.key !== ' ')) return;
    event.preventDefault();
    this.onEventClick.emit({ event: view.event, href: null, originalEvent: event });
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  private readTexts(): Readonly<Record<keyof typeof DEFAULT_TEXTS, string>> {
    return readSchedulerTexts(this.config.translation, SCHEDULER_MONTH_TRANSLATION_KEYS, DEFAULT_TEXTS);
  }
}

/** Everything a page needs to use `ox-scheduler-month` with its slots. */
export const OX_SCHEDULER_MONTH_IMPORTS = [OxSchedulerMonth, OxSchedulerEvent, OxSchedulerIcon] as const;
