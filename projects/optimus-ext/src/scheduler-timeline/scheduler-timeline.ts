import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, InjectionToken, type TemplateRef, ViewEncapsulation, afterNextRender, computed, contentChild, effect, inject, input, output, signal, untracked, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import {
  type DateRange,
  type EventChange,
  type EventMove,
  type LocalDate,
  type LocalDateTime,
  type SchedulerCalendar,
  type SchedulerDayClick,
  type SchedulerEvent,
  type SchedulerEventClick,
  type SchedulerEventContext,
  type SchedulerEventView,
  type SchedulerIconContext,
  type SchedulerLink,
  type SchedulerResource,
  type SchedulerResourceContext,
  type SchedulerResourceView,
  type SlotPick,
  type TimelineAxis,
  type TimelineSpan,
  OxSchedulerEvent,
  OxSchedulerIcon,
  OxSchedulerResource,
  SNAP_MINUTES,
  anchoredScroll,
  at,
  clockHour,
  eventView,
  fillText,
  momentAt,
  nowMinutes,
  readSchedulerTexts,
  rootFontPx,
  shortDay,
  timeOfMinutes,
  timelineAxis,
  todayLocal,
  weekdayShort,
  wheelZoom,
  xOf,
} from 'optimus-ext/scheduler';
import { map } from 'rxjs';
import {
  OPEN_AT_MINUTES,
  PULL_THRESHOLD_PX,
  type PullKind,
  type Pulled,
  RESOURCE_COLUMN_REM,
  dragPull,
  pulledChange,
  timelineKeyChange,
  timelineRows,
} from './scheduler-timeline-model';
import { SchedulerTimelineStyle } from './scheduler-timeline-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface SchedulerTimelinePassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  body?: Record<string, unknown>;
  grid?: Record<string, unknown>;
  corner?: Record<string, unknown>;
  axis?: Record<string, unknown>;
  days?: Record<string, unknown>;
  day?: Record<string, unknown>;
  hours?: Record<string, unknown>;
  hour?: Record<string, unknown>;
  resource?: Record<string, unknown>;
  resourceName?: Record<string, unknown>;
  resourceMeta?: Record<string, unknown>;
  track?: Record<string, unknown>;
  line?: Record<string, unknown>;
  bar?: Record<string, unknown>;
  barTitle?: Record<string, unknown>;
  barTime?: Record<string, unknown>;
  icon?: Record<string, unknown>;
  grip?: Record<string, unknown>;
  now?: Record<string, unknown>;
  playhead?: Record<string, unknown>;
  playheadHead?: Record<string, unknown>;
  link?: Record<string, unknown>;
  linkDot?: Record<string, unknown>;
  empty?: Record<string, unknown>;
}

/**
 * The texts it shows, top-level keys of Optimus's `translation`: `resources` (the header of the
 * resource column), `capacity` (`{count}`, under a resource's name) and `noResources`.
 */
export const SCHEDULER_TIMELINE_TRANSLATION_KEYS = {
  resources: 'oxSchedulerResources',
  capacity: 'oxSchedulerCapacity',
  noResources: 'oxSchedulerNoResources',
} as const;

const DEFAULT_TEXTS = {
  resources: 'Resources',
  capacity: 'Capacity {count}',
  noResources: 'No resources shown.',
};

const SCHEDULER_TIMELINE_INSTANCE = new InjectionToken<OxSchedulerTimeline>('SCHEDULER_TIMELINE_INSTANCE');

/**
 * The horizontal scheduler: a row per resource, time running left to right (a day by the hour, or a
 * week of working days) and every booking a bar at its time. Bookings that overlap in one row stack
 * into lanes, so the row grows instead of hiding one under another. The resource column stays put
 * while the hours scroll; a click on empty space asks for a booking on that resource at that half hour.
 *
 * Every position is in hours times one CSS custom property, the zoom (`hourRem`): a zoom changes it
 * and the pane keeps the moment under the pointer (else the playhead when it is in view, else its
 * middle) in place. Ctrl or Cmd with the wheel asks for a zoom (`onZoom`); a plain wheel scrolls.
 *
 * A bar is a real link when `eventHref` gives it an address and a button otherwise. With `movable`
 * (a day span) bars can be dragged to another time and pulled at their edges, or moved with Alt and
 * the arrow keys; `onMove` carries `revert()`.
 *
 * ```html
 * <ox-scheduler-timeline [range]="range" span="day" [resources]="rooms" [events]="events" [calendars]="calendars" movable (onMove)="save($event)" />
 * ```
 */
@Component({
  selector: 'ox-scheduler-timeline',
  imports: [Bind, NgTemplateOutlet],
  template: `
    <ng-template #icon let-name let-size="size">
      @if (ownIcon(); as own) {
        <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: name, size }" />
      } @else {
        <i [class]="name" aria-hidden="true"></i>
      }
    </ng-template>

    <div [class]="cx('body')" [pBind]="ptm('body')" #scroller (wheel)="onWheel($event)" [style.--ox-hour]="hourRem() + 'rem'">
      <div [class]="cx('grid')" [pBind]="ptm('grid')" [style.--ox-track-width]="trackWidth()">
        <div [class]="cx('corner')" [pBind]="ptm('corner')" #corner>{{ resourcesLabel() ?? texts().resources }}</div>
        <div [class]="cx('axis')" [pBind]="ptm('axis')">
          @if (span() === 'week') {
            <div [class]="cx('days')" [pBind]="ptm('days')">
              @for (head of dayHeads(); track head.day) {
                @if (head.href; as href) {
                  <a [class]="cx('day', { today: head.today })" [pBind]="ptm('day')" [style.left]="head.x" [style.width]="head.width" [attr.href]="href" (click)="dayClick($event, head.day, href)">{{ head.label }}</a>
                } @else {
                  <span [class]="cx('day', { today: head.today })" [pBind]="ptm('day')" [style.left]="head.x" [style.width]="head.width">{{ head.label }}</span>
                }
              }
            </div>
          }
          <div [class]="cx('hours', { scrub: playhead() !== null })" [pBind]="ptm('hours')" (pointerdown)="scrub($event)">
            @for (tick of hourTicks(); track tick.key) {
              <span [class]="cx('hour')" [pBind]="ptm('hour')" [style.left]="tick.x">{{ tick.label }}</span>
            }
            @if (playheadX(); as x) {
              <span [class]="cx('playheadHead')" [pBind]="ptm('playheadHead')" [style.left]="x" aria-hidden="true"></span>
            }
          </div>
        </div>

        @for (row of rows(); track row.resource.resource.id) {
          <div [class]="cx('resource')" [pBind]="ptm('resource')" [style.height.px]="row.height">
            @if (ownResource(); as own) {
              <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: row.resource }" />
            } @else {
              <span [class]="cx('resourceName')" [pBind]="ptm('resourceName')"><span [class]="cx('icon')" [pBind]="ptm('icon')"><ng-container [ngTemplateOutlet]="icon" [ngTemplateOutletContext]="{ $implicit: row.resource.icon, size: 14 }" /></span>{{ row.resource.name }}</span>
              @if (row.resource.meta) {
                <span [class]="cx('resourceMeta')" [pBind]="ptm('resourceMeta')">{{ row.resource.meta }}</span>
              }
            }
          </div>
          <div [class]="cx('track')" [pBind]="ptm('track')" [style.height.px]="row.height" (click)="pick($event, row.resource.resource)" role="presentation">
            @for (tick of hourTicks(); track tick.key) {
              <span [class]="cx('line', { dayStart: tick.dayStart })" [pBind]="ptm('line')" [style.left]="tick.x" aria-hidden="true"></span>
            }
            @for (bar of row.bars; track bar.view.event.id) {
              <a
                [class]="cx('bar', { bar })"
                [pBind]="ptm('bar')"
                [style.--hue]="bar.view.hue"
                [style.left]="bar.left"
                [style.width]="bar.width"
                [style.top.px]="bar.top"
                [attr.href]="bar.view.href"
                [attr.role]="bar.view.href ? null : 'button'"
                [attr.tabindex]="bar.view.href ? null : 0"
                [attr.title]="bar.title"
                draggable="false"
                (pointerdown)="down($event, bar, 'move')"
                (click)="eventClick($event, bar.view)"
                (keydown)="key($event, bar)"
              >
                @if (bar.grips === 'start' || bar.grips === 'both') {
                  <span [class]="cx('grip', { edge: 'start' })" [pBind]="ptm('grip')" (pointerdown)="down($event, bar, 'start')" aria-hidden="true"></span>
                }
                @if (ownEvent(); as own) {
                  <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: bar.view }" />
                } @else {
                  @if (bar.view.show.icon) {
                    <span [class]="cx('icon')" [pBind]="ptm('icon')"><ng-container [ngTemplateOutlet]="icon" [ngTemplateOutletContext]="{ $implicit: bar.view.icon, size: 13 }" /></span>
                  }
                  <span [class]="cx('barTitle')" [pBind]="ptm('barTitle')">{{ bar.view.title }}</span>
                  @if (bar.view.show.time) {
                    <span [class]="cx('barTime')" [pBind]="ptm('barTime')">{{ bar.view.time }}</span>
                  }
                }
                @if (bar.grips === 'end' || bar.grips === 'both') {
                  <span [class]="cx('grip', { edge: 'end' })" [pBind]="ptm('grip')" (pointerdown)="down($event, bar, 'end')" aria-hidden="true"></span>
                }
              </a>
            }
            @for (link of row.links; track link.id) {
              <span [class]="cx('link', { warn: link.warn })" [pBind]="ptm('link')" [style.left]="link.x" [style.top]="link.top" [style.bottom]="link.bottom" aria-hidden="true">
                @if (link.dotTop) {
                  <span [class]="cx('linkDot', { side: 'top' })" [pBind]="ptm('linkDot')"></span>
                }
                @if (link.dotBottom) {
                  <span [class]="cx('linkDot', { side: 'bottom' })" [pBind]="ptm('linkDot')"></span>
                }
              </span>
            }
            @if (playheadX(); as x) {
              <span [class]="cx('playhead')" [pBind]="ptm('playhead')" [style.left]="x" aria-hidden="true"></span>
            }
            @if (nowX(); as x) {
              <span [class]="cx('now')" [pBind]="ptm('now')" [style.left]="x" aria-hidden="true"></span>
            }
          </div>
        } @empty {
          <p [class]="cx('empty')" [pBind]="ptm('empty')">{{ texts().noResources }}</p>
        }
      </div>
    </div>
  `,
  providers: [SchedulerTimelineStyle, { provide: SCHEDULER_TIMELINE_INSTANCE, useExisting: OxSchedulerTimeline }, { provide: PARENT_INSTANCE, useExisting: OxSchedulerTimeline }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxSchedulerTimeline extends BaseComponent<SchedulerTimelinePassThrough> {
  componentName = 'OxSchedulerTimeline';
  $pcOxSchedulerTimeline: OxSchedulerTimeline | undefined = inject(SCHEDULER_TIMELINE_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(SchedulerTimelineStyle);

  /** The days the axis covers: `from` inclusive, `to` exclusive. */
  readonly range = input<DateRange>({ from: todayLocal(), to: todayLocal() });
  /** `day` shows all 24 hours of one day; `week` the working hours of each day side by side. */
  readonly span = input<TimelineSpan>('day');
  /** One row each. */
  readonly resources = input<readonly SchedulerResource[]>([]);
  /** The events; one booked on a resource (`roomId`) is a bar in its row. */
  readonly events = input<readonly SchedulerEvent[]>([]);
  /** The calendars that colour the events and give them an icon. */
  readonly calendars = input<readonly SchedulerCalendar[]>([]);
  /** Today, marked in a week's heads and given the now-line; the viewer's today by default. */
  readonly today = input<LocalDate>(todayLocal());
  /** Minutes since midnight, for the now-line. */
  readonly now = input<number>(nowMinutes());
  /** The locale the weekdays and times are said in. */
  readonly locale = input('en');
  /** A 12-hour clock (`9:30 AM`) instead of a 24-hour one. */
  readonly hour12 = input(false);
  /** The `id` of the open event, drawn solid. */
  readonly openId = input<string | null>(null);
  /** A bar's address; a bar with none is a button. Called inside the view, so it may read signals (a router's URL). */
  readonly eventHref = input<(event: SchedulerEvent) => string | null>(() => null);
  /** A week head's address (it opens that day); with none the heads are plain text. */
  readonly dayHref = input<(day: LocalDate) => string | null>(() => null);
  /** An hour's width, in rem: the zoom. */
  readonly hourRem = input(6);
  /** Where a day opens on first show, minutes since midnight (seven in the morning by default). */
  readonly openAtMinute = input(OPEN_AT_MINUTES);
  /**
   * The playhead of a clock shared with something else (a map's animation): a vertical line over
   * every row and a head on the axis. A click on the axis, or a drag along it, asks to move it
   * (`onSlotPick` with no resource). `null` draws none and the axis is not a scrubber.
   */
  readonly playhead = input<LocalDateTime | null>(null);
  /** Links between two rows at a moment (two people meeting): a line from one row to the other. */
  readonly links = input<readonly SchedulerLink[]>([]);
  /**
   * Bars can be dragged to another time and pulled at their edges (a day span only), or moved with
   * Alt and the arrow keys. While one is pulled `onDrag` follows it; on drop `onMove` carries
   * `revert()`: the bar stays where it was dropped until the `events` input shows it there, or the
   * page refuses and reverts it.
   */
  readonly movable = input(false);
  /** Drag and keyboard moves snap to this many minutes. */
  readonly snapMinutes = input(SNAP_MINUTES);
  /** The header of the resource column (already translated); the default from the translation when `null`. */
  readonly resourcesLabel = input<string | null>(null);
  /** The icon of an event whose own and whose calendar's are missing. */
  readonly fallbackIcon = input('pi pi-calendar');

  /** A click on a bar; call `originalEvent.preventDefault()` to follow its link yourself. A click that ends a pull is not reported. */
  readonly onEventClick = output<SchedulerEventClick>();
  /** A click on a week head, with the day as `date`; call `originalEvent.preventDefault()` to follow its link yourself. */
  readonly onDayClick = output<SchedulerDayClick>();
  /** A click on empty space in a row (its resource and the half hour), or on or along the axis when there is a `playhead` (no resource, `minute` to the minute). */
  readonly onSlotPick = output<SlotPick>();
  /** A bar is being pulled: its change so far; `null` when the pull ended or was cancelled. */
  readonly onDrag = output<EventChange | null>();
  /** A bar was dropped (or nudged with Alt and the arrow keys) at a new time. */
  readonly onMove = output<EventMove>();
  /** Ctrl or Cmd with the wheel: one level in (`1`) or out (`-1`). */
  readonly onZoom = output<1 | -1>();

  /** `oxSchedulerEvent`, `oxSchedulerIcon` and `oxSchedulerResource` as inputs, for a wrapper that passes its own content on. */
  readonly eventTemplate = input<TemplateRef<SchedulerEventContext> | null>(null);
  /** The icon template as an input; the same as projecting `oxSchedulerIcon`. */
  readonly iconTemplate = input<TemplateRef<SchedulerIconContext> | null>(null);
  /** The resource cell template as an input; the same as projecting `oxSchedulerResource`. */
  readonly resourceTemplate = input<TemplateRef<SchedulerResourceContext> | null>(null);

  private readonly eventSlot = contentChild(OxSchedulerEvent);
  private readonly iconSlot = contentChild(OxSchedulerIcon);
  private readonly resourceSlot = contentChild(OxSchedulerResource);
  protected readonly ownEvent = computed(() => this.eventTemplate() ?? this.eventSlot()?.template ?? null);
  protected readonly ownIcon = computed(() => this.iconTemplate() ?? this.iconSlot()?.template ?? null);
  protected readonly ownResource = computed(() => this.resourceTemplate() ?? this.resourceSlot()?.template ?? null);

  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  private readonly scroller = viewChild.required<ElementRef<HTMLElement>>('scroller');
  private readonly corner = viewChild<ElementRef<HTMLElement>>('corner');

  private readonly rootPx = rootFontPx();
  protected readonly hourPx = computed(() => this.hourRem() * this.rootPx);
  /** `calc(var(--ox-hour) * n)`: a length of `n` hours at the current zoom. */
  protected readonly hoursCss = (n: number): string => `calc(var(--ox-hour) * ${n})`;

  protected readonly axis = computed<TimelineAxis>(() => timelineAxis(this.span(), this.range()));

  /** The day blocks of a week span (heads on top), with their hour ticks below. */
  protected readonly dayHeads = computed(() => {
    const href = this.dayHref();
    return this.axis().segments.map((segment) => ({
      day: segment.day,
      x: this.hoursCss(segment.x),
      width: this.hoursCss(segment.width),
      label: `${weekdayShort(segment.day, this.locale())} ${shortDay(segment.day, this.locale())}`,
      today: segment.day === this.today(),
      href: href(segment.day),
    }));
  });

  protected readonly hourTicks = computed(() => {
    const axis = this.axis();
    // A label every hour when there is room for it, else every second or third hour.
    const step = this.hourPx() >= 56 ? 60 : this.hourPx() >= 34 ? 120 : 180;
    return axis.segments.flatMap((segment) => {
      const ticks: { key: string; x: string; label: string; dayStart: boolean }[] = [];
      for (let minute = segment.startMinute; minute < segment.endMinute; minute += 60) {
        ticks.push({
          key: `${segment.day}-${minute}`,
          x: this.hoursCss(segment.x + (minute - segment.startMinute) * axis.perMinute),
          label: (minute - segment.startMinute) % step === 0 ? clockHour(minute / 60, this.locale(), this.hour12()) : '',
          dayStart: minute === segment.startMinute,
        });
      }
      return ticks;
    });
  });

  private readonly pulling = signal<(Pulled & { readonly id: string }) | null>(null);
  private readonly dropped = signal<ReadonlyMap<string, Pulled & { readonly from: Pulled }>>(new Map());
  private readonly suppressClick = signal(false);
  /** Ends a pull in progress: removes its window listeners. */
  private readonly stopPull = signal<(() => void) | null>(null);

  /** The events as drawn: the one being pulled, and those dropped but not yet shown there, at their new time. */
  private readonly shown = computed<readonly SchedulerEvent[]>(() => {
    const pulling = this.pulling();
    const dropped = this.dropped();
    if (!pulling && dropped.size === 0) return this.events();
    return this.events().map((event) => {
      const own = pulling?.id === event.id ? pulling : dropped.get(event.id);
      return own ? { ...event, start: own.start, end: own.end } : event;
    });
  });

  protected readonly rows = computed(() => {
    const href = this.eventHref();
    const texts = this.texts();
    const hourPx = this.hourPx();
    const model = timelineRows(this.shown(), { axis: this.axis(), resources: this.resources(), links: this.links(), hourPx, movable: this.movable() && this.span() === 'day' });
    return model.map((row) => ({
      resource: {
        resource: row.resource,
        name: row.resource.name,
        icon: row.resource.icon,
        meta: row.resource.meta ?? (row.resource.capacity !== undefined ? fillText(texts.capacity, { count: row.resource.capacity }) : null),
      } satisfies SchedulerResourceView,
      height: row.height,
      bars: row.bars.map((bar) => {
        const view: SchedulerEventView = eventView(bar.event, {
          part: 'timeline',
          calendars: this.calendars(),
          locale: this.locale(),
          hour12: this.hour12(),
          openId: this.openId(),
          dragging: this.pulling()?.id === bar.event.id,
          href: href(bar.event),
          fallbackIcon: this.fallbackIcon(),
          show: { icon: bar.withIcon, time: bar.withTime, where: false },
        });
        return {
          view,
          editable: bar.editable,
          grips: bar.grips,
          top: bar.top,
          left: `calc(var(--ox-hour) * ${bar.x} + 1px)`,
          width: `max(6px, calc(var(--ox-hour) * ${bar.width} - 2px))`,
          // The title always comes first; a bar too narrow for the time says it in a tooltip.
          title: bar.event.hint ?? (bar.withTime ? null : `${view.title} · ${view.time ?? ''}`),
          open: view.open,
          hatched: bar.event.pattern === 'hatched',
          warn: !!bar.event.warn,
          pending: !!bar.event.pending,
          dragging: view.dragging,
        };
      }),
      links: row.links.map((link) => ({
        id: link.id,
        x: this.hoursCss(link.x),
        top: link.fromMiddle ? '50%' : '0',
        bottom: link.toMiddle ? '50%' : '0',
        dotTop: link.fromMiddle,
        dotBottom: link.toMiddle,
        warn: link.warn,
      })),
    }));
  });

  /** Where the now-line is, when now is on the axis. */
  protected readonly nowX = computed(() => {
    const x = xOf(this.axis(), at(this.today(), timeOfMinutes(this.now())), false);
    return x === null ? null : this.hoursCss(x);
  });

  /** Where the playhead is. */
  protected readonly playheadX = computed(() => {
    const moment = this.playhead();
    const x = moment ? xOf(this.axis(), moment, false) : null;
    return x === null ? null : this.hoursCss(x);
  });

  protected readonly trackWidth = computed(() => this.hoursCss(this.axis().width));

  private readonly anchor = signal<number | null>(null);
  private readonly wheelSum = signal(0);

  constructor() {
    super();
    inject(DestroyRef).onDestroy(() => this.stopPull()?.());
    // A day opens at seven; a week at today's block when today is in it.
    afterNextRender(() => {
      const axis = this.axis();
      const x = this.span() === 'day' ? xOf(axis, at(this.range().from, timeOfMinutes(this.openAtMinute()))) : xOf(axis, at(this.today(), '07:00'));
      this.scroller().nativeElement.scrollLeft = Math.max(0, (x ?? 0) * this.hourPx() - 8);
    });

    // A dropped bar is drawn at its new time until the page shows it there (or shows something else).
    effect(() => {
      const events = this.events();
      untracked(() => {
        const dropped = this.dropped();
        if (dropped.size === 0) return;
        const next = new Map(dropped);
        for (const [id, drop] of dropped) {
          const event = events.find((candidate) => candidate.id === id);
          if (!event || (event.start === drop.start && event.end === drop.end) || event.start !== drop.from.start || event.end !== drop.from.end) next.delete(id);
        }
        if (next.size !== dropped.size) this.dropped.set(next);
      });
    });

    // A zoom keeps the moment under its anchor where it was; the resource column sits before the axis.
    let previous: number | null = null;
    effect(() => {
      const next = this.hourPx();
      const before = previous;
      previous = next;
      if (before === null || before === next) return;
      const scroller = this.scroller().nativeElement;
      const lead = this.leadPx();
      const anchor = untracked(this.anchor) ?? this.playheadAnchor(before, lead) ?? lead + (scroller.clientWidth - lead) / 2;
      const target = anchoredScroll(scroller.scrollLeft, anchor, before, next, lead);
      this.anchor.set(null);
      requestAnimationFrame(() => (scroller.scrollLeft = target));
    });
  }

  /** What sits before the time axis inside the scroller: the resource column's width. */
  private leadPx(): number {
    return this.corner()?.nativeElement.offsetWidth || RESOURCE_COLUMN_REM * this.rootPx;
  }

  /** Where the playhead is in the visible part, when it is there: a button zoom keeps it in place. */
  private playheadAnchor(hourPx: number, lead: number): number | null {
    const moment = untracked(this.playhead);
    const x = moment ? xOf(untracked(this.axis), moment, false) : null;
    if (x === null) return null;
    const scroller = this.scroller().nativeElement;
    const anchor = x * hourPx + lead - scroller.scrollLeft;
    return anchor >= lead && anchor <= scroller.clientWidth ? anchor : null;
  }

  /** Ctrl or Cmd with the wheel zooms (and only then is the page's own zoom held back); a plain wheel scrolls. */
  protected onWheel(event: WheelEvent): void {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    const { sum, step } = wheelZoom(this.wheelSum(), event.deltaY);
    this.wheelSum.set(sum);
    if (step === 0) return;
    this.anchor.set(event.clientX - this.scroller().nativeElement.getBoundingClientRect().left);
    this.onZoom.emit(step);
  }

  /** An empty spot in a resource's row: that resource, the half hour under the pointer. */
  protected pick(event: MouseEvent, resource: SchedulerResource): void {
    if ((event.target as Element | null)?.closest('a')) return;
    const track = event.currentTarget as HTMLElement;
    const x = (event.clientX - track.getBoundingClientRect().left) / this.hourPx();
    const moment = momentAt(this.axis(), x);
    if (!moment) return;
    this.onSlotPick.emit({ date: moment.day, time: timeOfMinutes(moment.minute), roomId: resource.id, minute: this.minuteAt(x) });
  }

  /** The minute (since its midnight) under an x in hours from the axis start. */
  private minuteAt(x: number): number {
    const axis = this.axis();
    const segment = axis.segments.find((candidate) => x >= candidate.x && x < candidate.x + candidate.width) ?? axis.segments[0];
    return Math.round(segment.startMinute + (x - segment.x) / axis.perMinute);
  }

  /** Pointer down on the axis moves the playhead there and follows the pointer until it is released. */
  protected scrub(event: PointerEvent): void {
    if (this.playhead() === null || event.button !== 0) return;
    const hours = event.currentTarget as HTMLElement;
    const emit = (e: PointerEvent): void => {
      const x = Math.max(0, (e.clientX - hours.getBoundingClientRect().left) / this.hourPx());
      const moment = momentAt(this.axis(), Math.min(x, this.axis().width - 1e-6), 1);
      if (moment) this.onSlotPick.emit({ date: moment.day, time: timeOfMinutes(moment.minute), roomId: null, minute: moment.minute });
    };
    emit(event);
    const end = (): void => {
      window.removeEventListener('pointermove', emit);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
    };
    window.addEventListener('pointermove', emit);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    event.preventDefault();
  }

  /** Pointer down on a bar (`move`) or on one of its grips (`start`, `end`): a pull from here on. */
  protected down(event: PointerEvent, bar: { readonly view: SchedulerEventView; readonly editable: boolean }, kind: PullKind): void {
    if (event.button !== 0 || !bar.editable) return;
    if (kind === 'move' && bar.view.event.movable === false) return;
    if (kind !== 'move') event.stopPropagation();
    const origin = this.events().find((candidate) => candidate.id === bar.view.event.id) ?? bar.view.event;
    const startX = event.clientX;
    let active = false;
    let last: Pulled = { start: origin.start, end: origin.end };
    const move = (e: PointerEvent): void => {
      const dx = e.clientX - startX;
      if (!active) {
        if (Math.abs(dx) < PULL_THRESHOLD_PX) return;
        active = true;
      }
      last = dragPull(origin, kind, dx, this.hourPx(), this.snapMinutes());
      this.pulling.set({ id: origin.id, ...last });
      this.onDrag.emit(pulledChange(origin, last));
    };
    const release = (e: PointerEvent): void => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
      this.stopPull.set(null);
      if (!active) return;
      this.suppressClick.set(true);
      setTimeout(() => this.suppressClick.set(false));
      this.pulling.set(null);
      if (e.type === 'pointercancel' || (last.start === origin.start && last.end === origin.end)) {
        this.onDrag.emit(null);
        return;
      }
      this.drop(origin, last);
      this.onDrag.emit(null);
    };
    this.stopPull()?.();
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    this.stopPull.set(() => release(new PointerEvent('pointercancel')));
  }

  private drop(origin: SchedulerEvent, to: Pulled): void {
    const from = { start: origin.start, end: origin.end };
    this.dropped.update((map) => new Map(map).set(origin.id, { ...to, from }));
    this.onMove.emit({
      ...pulledChange(origin, to),
      revert: () =>
        this.dropped.update((map) => {
          const next = new Map(map);
          next.delete(origin.id);
          return next;
        }),
    });
  }

  /** Enter or Space presses a bar that is a button; Alt and left or right move a focused bar by one snap, with Shift they pull its end. */
  protected key(event: KeyboardEvent, bar: { readonly view: SchedulerEventView; readonly editable: boolean }): void {
    if (event.key === 'Enter' || event.key === ' ') {
      if (!bar.view.href) {
        event.preventDefault();
        this.onEventClick.emit({ event: bar.view.event, href: null, originalEvent: event });
      }
      return;
    }
    if (!event.altKey || !bar.editable) return;
    const to = timelineKeyChange(bar.view.event, event.key, event.shiftKey, this.snapMinutes());
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') event.preventDefault();
    if (to) this.drop(bar.view.event, to);
  }

  protected eventClick(click: MouseEvent, view: SchedulerEventView): void {
    // The click that ends a pull must not also open the bar.
    if (this.suppressClick()) {
      this.suppressClick.set(false);
      click.preventDefault();
      click.stopPropagation();
      return;
    }
    this.onEventClick.emit({ event: view.event, href: view.href, originalEvent: click });
  }

  protected dayClick(click: MouseEvent, date: LocalDate, href: string): void {
    this.onDayClick.emit({ date, href, originalEvent: click });
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  private readTexts(): Readonly<Record<keyof typeof DEFAULT_TEXTS, string>> {
    return readSchedulerTexts(this.config.translation, SCHEDULER_TIMELINE_TRANSLATION_KEYS, DEFAULT_TEXTS);
  }
}

/** Everything a page needs to use `ox-scheduler-timeline` with its slots. */
export const OX_SCHEDULER_TIMELINE_IMPORTS = [OxSchedulerTimeline, OxSchedulerEvent, OxSchedulerIcon, OxSchedulerResource] as const;
