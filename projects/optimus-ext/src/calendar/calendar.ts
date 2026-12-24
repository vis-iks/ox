import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  InjectionToken,
  TemplateRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  contentChildren,
  inject,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { OxMiniMonth } from 'optimus-ext/mini-month';
import {
  DEFAULT_ZOOM,
  OxSchedulerEvent,
  OxSchedulerIcon,
  OxSchedulerResource,
  clampZoom,
  dayList,
  gridHourRem,
  hueOf,
  nowMinutes,
  readSchedulerTexts,
  todayLocal,
  type EventMove,
  type LocalDate,
  type SchedulerDayClick,
  type SchedulerEvent,
  type SchedulerEventClick,
  type SchedulerResource,
  type SlotPick,
  type TimelineSpan,
} from 'optimus-ext/scheduler';
import { OxSchedulerAgenda } from 'optimus-ext/scheduler-agenda';
import { OxSchedulerMonth } from 'optimus-ext/scheduler-month';
import { OxSchedulerTimeGrid } from 'optimus-ext/scheduler-time-grid';
import { map } from 'rxjs';
import {
  CALENDAR_BUILT_IN_VIEWS,
  busyDays,
  calendarMarkedRange,
  calendarRange,
  calendarStep,
  calendarTitle,
  eventsOnScreen,
  type CalendarPlace,
  type CalendarState,
  type CalendarViewDays,
  type NamedCalendar,
} from './calendar-model';
import { CalendarStyle } from './calendar-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface CalendarPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  body?: Record<string, unknown>;
  side?: Record<string, unknown>;
  main?: Record<string, unknown>;
  bar?: Record<string, unknown>;
  steps?: Record<string, unknown>;
  title?: Record<string, unknown>;
  actions?: Record<string, unknown>;
  view?: Record<string, unknown>;
  list?: Record<string, unknown>;
  item?: Record<string, unknown>;
}

/** The texts it shows, top-level keys of Optimus's `translation`; `previous`, `next` and `views` are spoken, under `aria`. */
export const CALENDAR_TRANSLATION_KEYS = {
  today: 'oxCalendarToday',
  calendars: 'oxCalendarCalendars',
  day: 'oxCalendarDay',
  workweek: 'oxCalendarWorkweek',
  week: 'oxCalendarWeek',
  month: 'oxCalendarMonth',
  year: 'oxCalendarYear',
  agenda: 'oxCalendarAgenda',
  rooms: 'oxCalendarRooms',
  timeline: 'oxCalendarTimeline',
  previous: 'oxCalendarPrevious',
  next: 'oxCalendarNext',
  views: 'oxCalendarViews',
} as const;

const DEFAULT_TEXTS = {
  today: 'Today',
  calendars: 'Calendars',
  day: 'Day',
  workweek: 'Work week',
  week: 'Week',
  month: 'Month',
  year: 'Year',
  agenda: 'Agenda',
  rooms: 'Rooms',
  timeline: 'Timeline',
  previous: 'Previous',
  next: 'Next',
  views: 'View',
};

/** The context of `oxCalendarView`: everything a view needs to draw itself. */
export interface CalendarViewContext {
  readonly $implicit: CalendarState;
}

/**
 * Adds a view, or draws a built-in one your way. `year` and `timeline` know their days; a view with a
 * name of its own says how many `days` it shows.
 *
 * ```html
 * <ng-template oxCalendarView="timeline" let-state>
 *   <ox-scheduler-timeline [range]="state.range" [resources]="state.resources" [events]="state.events" [today]="state.today" [locale]="state.locale" />
 * </ng-template>
 * ```
 */
@Directive({ selector: 'ng-template[oxCalendarView]' })
export class OxCalendarView {
  readonly template = inject<TemplateRef<CalendarViewContext>>(TemplateRef);
  /** The view's name. */
  readonly name = input.required<string>({ alias: 'oxCalendarView' });
  /** What the switch calls it; a known view has its name already. */
  readonly label = input<string | null>(null);
  /** How many days a view of your own shows, and steps by. */
  readonly days = input<number | undefined>(undefined);
  /** Whether a `timeline` shows a day or a week. */
  readonly span = input<TimelineSpan | undefined>(undefined);
  static ngTemplateContextGuard(_directive: OxCalendarView, context: unknown): context is CalendarViewContext {
    void context;
    return true;
  }
}

/** Your own content under the small month: a filter, a time zone. On an element of your own. */
@Directive({ selector: '[oxCalendarSide]' })
export class OxCalendarSide {}

/** Your own controls in the bar, before the view switch: a "New" button, a zoom. On an element of your own. */
@Directive({ selector: '[oxCalendarActions]' })
export class OxCalendarActions {}

/** How often the clock (the now-line, and today after midnight) is read. */
const CLOCK_MS = 30_000;

let nextId = 0;
const CALENDAR_INSTANCE = new InjectionToken<OxCalendar>('CALENDAR_INSTANCE');

/**
 * A whole calendar: a bar with Today, back and forward, the period in words and a view switch; beside
 * it a small month and the calendars to turn on and off; and the views day, work week, week, month,
 * agenda and rooms, with events you can drag. Give it events and it works; every part can be left out
 * or replaced, and the views are components of their own (`ox-scheduler-…`) if you want only one.
 * Give it a height.
 *
 * ```html
 * <ox-calendar [events]="events()" [calendars]="calendars" [(view)]="view" [(date)]="date"
 *   (onEventClick)="open($event)" (onSlotPick)="create($event)" (onMove)="save($event)">
 *   <p-button oxCalendarActions label="New" icon="pi pi-plus" />
 * </ox-calendar>
 * ```
 */
@Component({
  selector: 'ox-calendar',
  imports: [Bind, Button, Checkbox, FormsModule, NgTemplateOutlet, OxMiniMonth, OxSchedulerAgenda, OxSchedulerMonth, OxSchedulerTimeGrid, Select, SelectButton],
  template: `
    <div [class]="cx('body')" [pBind]="ptm('body')">
      @if (side()) {
        <aside [class]="cx('side')" [pBind]="ptm('side')">
          <ox-mini-month [date]="date()" [range]="markedRange()" [today]="currentDay()" [marked]="marked()" [locale]="locale()" [dayHref]="ownDayHref()" (onDayClick)="jump($event)" />
          @if (named().length > 0) {
            <fieldset [class]="cx('list')" [pBind]="ptm('list')">
              <legend [class]="cx('listTitle')">{{ texts().calendars }}</legend>
              @for (calendar of named(); track calendar.id) {
                <div [class]="cx('item')" [pBind]="ptm('item')" [style.--hue]="calendar.color">
                  <p-checkbox [binary]="true" [inputId]="listId + calendar.id" [ngModel]="calendar.shown" [ngModelOptions]="{ standalone: true }" (ngModelChange)="toggle(calendar.id, $event)" />
                  <label [class]="cx('itemLabel')" [attr.for]="listId + calendar.id">
                    <span [class]="cx('itemIcon')">
                      @if (iconSlot(); as own) {
                        <ng-container [ngTemplateOutlet]="own.template" [ngTemplateOutletContext]="{ $implicit: calendar.icon, size: 16 }" />
                      } @else {
                        <i [class]="calendar.icon" aria-hidden="true"></i>
                      }
                    </span>
                    <span [class]="cx('itemName')">{{ calendar.name }}</span>
                  </label>
                </div>
              }
            </fieldset>
          }
          <ng-content select="[oxCalendarSide]" />
        </aside>
      }
      <section [class]="cx('main')" [pBind]="ptm('main')">
        @if (bar()) {
          <header [class]="cx('bar')" [pBind]="ptm('bar')">
            <p-button size="small" severity="secondary" [outlined]="true" [label]="texts().today" (onClick)="goToday()" />
            <span [class]="cx('steps')" [pBind]="ptm('steps')">
              <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-chevron-left" [ariaLabel]="texts().previous" (onClick)="step(-1)" />
              <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-chevron-right" [ariaLabel]="texts().next" (onClick)="step(1)" />
            </span>
            <div [class]="cx('title')" [pBind]="ptm('title')" role="status">{{ title() }}</div>
            <div [class]="cx('actions')" [pBind]="ptm('actions')"><ng-content select="[oxCalendarActions]" /></div>
            @if (options().length > 1) {
              <span [class]="cx('views')">
                <p-selectbutton
                  size="small"
                  [options]="options()"
                  optionLabel="label"
                  optionValue="value"
                  [allowEmpty]="false"
                  [attr.aria-label]="texts().views"
                  [ngModel]="view()"
                  [ngModelOptions]="{ standalone: true }"
                  (ngModelChange)="go({ view: $event })"
                />
              </span>
              <span [class]="cx('viewsSelect')">
                <p-select
                  size="small"
                  [options]="options()"
                  optionLabel="label"
                  optionValue="value"
                  [ariaLabel]="texts().views"
                  [ngModel]="view()"
                  [ngModelOptions]="{ standalone: true }"
                  (ngModelChange)="go({ view: $event })"
                />
              </span>
            }
          </header>
        }
        <div [class]="cx('view')" [pBind]="ptm('view')">
          @if (ownView(); as own) {
            <ng-container [ngTemplateOutlet]="own.template" [ngTemplateOutletContext]="{ $implicit: state() }" />
          } @else {
            @switch (view()) {
              @case ('month') {
                <ox-scheduler-month
                  [month]="date()"
                  [days]="state().days"
                  [events]="state().events"
                  [calendars]="calendars()"
                  [today]="currentDay()"
                  [locale]="locale()"
                  [hour12]="hour12()"
                  [openId]="openId()"
                  [eventHref]="eventHref()"
                  [dayHref]="dayLink()"
                  [eventTemplate]="eventSlot()?.template ?? null"
                  [iconTemplate]="iconSlot()?.template ?? null"
                  (onEventClick)="onEventClick.emit($event)"
                  (onDayClick)="jump($event, 'day')"
                  (onDayPick)="onDayPick.emit($event)"
                />
              }
              @case ('agenda') {
                <ox-scheduler-agenda
                  [days]="state().days"
                  [events]="state().events"
                  [calendars]="calendars()"
                  [resources]="resources()"
                  [today]="currentDay()"
                  [locale]="locale()"
                  [hour12]="hour12()"
                  [openId]="openId()"
                  [eventHref]="eventHref()"
                  [eventTemplate]="eventSlot()?.template ?? null"
                  [iconTemplate]="iconSlot()?.template ?? null"
                  (onEventClick)="onEventClick.emit($event)"
                />
              }
              @default {
                <ox-scheduler-time-grid
                  [days]="state().days"
                  [events]="state().events"
                  [calendars]="calendars()"
                  [resources]="view() === 'rooms' ? resources() : null"
                  [today]="currentDay()"
                  [now]="currentMinute()"
                  [locale]="locale()"
                  [hour12]="hour12()"
                  [openId]="openId()"
                  [eventHref]="eventHref()"
                  [dayHref]="dayLink()"
                  [hourRem]="hourRem()"
                  [workStart]="workStart()"
                  [workEnd]="workEnd()"
                  [keyboardMove]="true"
                  [eventTemplate]="eventSlot()?.template ?? null"
                  [iconTemplate]="iconSlot()?.template ?? null"
                  [resourceTemplate]="resourceSlot()?.template ?? null"
                  (onEventClick)="onEventClick.emit($event)"
                  (onDayClick)="jump($event, 'day')"
                  (onSlotPick)="onSlotPick.emit($event)"
                  (onMove)="onMove.emit($event)"
                  (onZoom)="zoomBy($event)"
                />
              }
            }
          }
        </div>
      </section>
    </div>
  `,
  providers: [CalendarStyle, { provide: CALENDAR_INSTANCE, useExisting: OxCalendar }, { provide: PARENT_INSTANCE, useExisting: OxCalendar }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxCalendar extends BaseComponent<CalendarPassThrough> {
  componentName = 'OxCalendar';
  $pcOxCalendar: OxCalendar | undefined = inject(CALENDAR_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(CalendarStyle);

  /** The events. Those outside the days on screen are left out, so it may be the whole year. */
  readonly events = input<readonly SchedulerEvent[]>([]);
  /** The calendars that colour the events; the ones with a `name` are listed beside the view, to turn on and off. */
  readonly calendars = input<readonly NamedCalendar[]>([]);
  /** Rooms or people, for the `rooms` view (a column each) and the agenda's place line. */
  readonly resources = input<readonly SchedulerResource[]>([]);
  /** The view on screen; two-way. */
  readonly view = model<string>('week');
  /** The day it is about; the view shows the days around it. Two-way. */
  readonly date = model<LocalDate>(todayLocal());
  /** The `id`s of the calendars that are off; two-way. */
  readonly hiddenCalendars = model<readonly string[]>([]);
  /** The views in the switch, in order. Views added with `oxCalendarView` follow, unless named here. */
  readonly views = input<readonly string[]>(['day', 'week', 'month', 'agenda']);
  /** The column with the small month and the calendars. It also goes when the calendar is narrower than 60rem. */
  readonly side = input(true, { transform: booleanAttribute });
  /** The bar above the view. Without it, steer with `go()`, `step()` and `goToday()`. */
  readonly bar = input(true, { transform: booleanAttribute });
  /** Today; the viewer's own clock when `null`. */
  readonly today = input<LocalDate | null>(null);
  /** Minutes since midnight, for the now-line; the viewer's own clock when `null`. */
  readonly now = input<number | null>(null);
  /** The locale the days, months and times are said in. */
  readonly locale = input('en');
  /** A 12-hour clock (`9:30 AM`) instead of a 24-hour one. */
  readonly hour12 = input(false);
  /** The `id` of the open event, drawn solid. */
  readonly openId = input<string | null>(null);
  /** An event's address; an event with none is a button. Called inside the view, so it may read signals (a router's URL). */
  readonly eventHref = input<(event: SchedulerEvent) => string | null>(() => null);
  /** A day's address, for a new tab; a plain click opens the day here. With none the days still open, by `#2026-10-12`. */
  readonly dayHref = input<((day: LocalDate) => string | null) | null>(null);
  /** The hours of a working day, the rest is shaded. */
  readonly workStart = input(8);
  /** The end of the working day. */
  readonly workEnd = input(18);
  /** How much room an hour gets, `0` to `4`; Ctrl + wheel over the hours changes it. Two-way. */
  readonly zoom = model(DEFAULT_ZOOM);

  /** The viewer went to other days or another view: load the events of `range`. */
  readonly onNavigate = output<CalendarPlace>();
  /** A click (or Enter) on an event; call `originalEvent.preventDefault()` to follow its link yourself. */
  readonly onEventClick = output<SchedulerEventClick>();
  /** An empty half hour was clicked, to create something there. */
  readonly onSlotPick = output<SlotPick>();
  /** A day's empty space in the month was clicked. */
  readonly onDayPick = output<LocalDate>();
  /** An event was dragged, resized or moved by keyboard; call the move's `revert()` to refuse it. */
  readonly onMove = output<EventMove>();

  protected readonly eventSlot = contentChild(OxSchedulerEvent);
  protected readonly iconSlot = contentChild(OxSchedulerIcon);
  protected readonly resourceSlot = contentChild(OxSchedulerResource);
  private readonly viewSlots = contentChildren(OxCalendarView);

  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  private readonly clock = signal(new Date());
  protected readonly currentDay = computed(() => this.today() ?? todayLocal(this.clock()));
  protected readonly currentMinute = computed(() => this.now() ?? nowMinutes(this.clock()));

  protected readonly ownView = computed(() => this.viewSlots().find((slot) => slot.name() === this.view()) ?? null);

  /** The days on screen. */
  readonly range = computed(() => calendarRange(this.view(), this.date(), this.daysOf(this.view())));
  protected readonly markedRange = computed(() => calendarMarkedRange(this.view(), this.date(), this.range()));
  protected readonly title = computed(() => calendarTitle(this.view(), this.date(), this.range(), this.locale()));
  protected readonly hourRem = computed(() => gridHourRem(this.zoom()));
  protected readonly marked = computed(() => {
    const hidden = this.hiddenCalendars();
    return busyDays(this.events().filter((event) => !hidden.includes(event.calendarId)));
  });

  protected readonly state = computed<CalendarState>(() => {
    const range = this.range();
    return {
      view: this.view(),
      date: this.date(),
      range,
      days: dayList(range),
      events: eventsOnScreen(this.events(), range, this.hiddenCalendars()),
      calendars: this.calendars(),
      resources: this.resources(),
      today: this.currentDay(),
      now: this.currentMinute(),
      locale: this.locale(),
      hour12: this.hour12(),
      openId: this.openId(),
      zoom: this.zoom(),
    };
  });

  /** The switch: the views asked for that can be drawn, then the added ones. */
  protected readonly options = computed(() => {
    const texts = this.texts() as Readonly<Record<string, string>>;
    const slots = this.viewSlots();
    const drawable = this.views().filter((view) => (CALENDAR_BUILT_IN_VIEWS as readonly string[]).includes(view) || slots.some((slot) => slot.name() === view));
    const names = [...new Set([...drawable, ...slots.map((slot) => slot.name())])];
    return names.map((value) => ({ value, label: slots.find((slot) => slot.name() === value)?.label() ?? texts[value] ?? value }));
  });

  protected readonly listId = `ox-calendar-${nextId++}-`;
  protected readonly named = computed(() =>
    this.calendars()
      .filter((calendar) => calendar.name)
      .map((calendar) => ({ ...calendar, color: hueOf(this.calendars(), calendar.id), shown: !this.hiddenCalendars().includes(calendar.id) })),
  );

  protected readonly ownDayHref = computed(() => this.dayHref() ?? (() => null));
  /** The views draw a day as text when it has no address; here a day always opens. */
  protected readonly dayLink = computed(() => this.dayHref() ?? ((day: LocalDate): string => `#${day}`));

  constructor() {
    super();
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const timer = setInterval(() => this.clock.set(new Date()), CLOCK_MS);
      destroyRef.onDestroy(() => clearInterval(timer));
    });
  }

  /** Goes to a day, a view, or both, and reports it once. */
  go(to: { readonly date?: LocalDate; readonly view?: string }): void {
    const date = to.date ?? this.date();
    const view = to.view ?? this.view();
    if (date === this.date() && view === this.view()) return;
    this.date.set(date);
    this.view.set(view);
    this.onNavigate.emit({ view, date, range: calendarRange(view, date, this.daysOf(view)) });
  }

  /** One period back (`-1`) or forward (`1`): a day, a week, a month, as the view counts. */
  step(direction: 1 | -1): void {
    this.go({ date: calendarStep(this.view(), this.date(), direction, this.daysOf(this.view())) });
  }

  /** Back to today, in the same view. */
  goToday(): void {
    this.go({ date: this.currentDay() });
  }

  /** Opens the day of a click, for a view of your own; a click that asks for a new tab keeps its link. */
  jump(click: SchedulerDayClick, view?: string): void {
    const { originalEvent: event } = click;
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const known = view !== undefined && this.options().some((option) => option.value === view);
    this.go({ date: click.date, view: known ? view : undefined });
  }

  /** Gives an hour more (`1`) or less (`-1`) room. */
  zoomBy(step: 1 | -1): void {
    this.zoom.set(clampZoom(this.zoom() + step));
  }

  protected toggle(id: string, shown: boolean): void {
    this.hiddenCalendars.update((hidden) => (shown ? hidden.filter((other) => other !== id) : [...hidden, id]));
  }

  private daysOf(view: string): CalendarViewDays {
    const slot = this.viewSlots().find((candidate) => candidate.name() === view);
    return { days: slot?.days(), span: slot?.span() };
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  private readTexts(): Readonly<Record<keyof typeof DEFAULT_TEXTS, string>> {
    return readSchedulerTexts(this.config.translation, CALENDAR_TRANSLATION_KEYS, DEFAULT_TEXTS, ['previous', 'next', 'views']);
  }
}

/** Everything of `ox-calendar`, for a standalone component's `imports`. */
export const OX_CALENDAR_IMPORTS = [OxCalendar, OxCalendarView, OxCalendarSide, OxCalendarActions] as const;
