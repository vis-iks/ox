import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, InjectionToken, type TemplateRef, ViewEncapsulation, afterNextRender, computed, contentChild, effect, inject, input, output, signal, untracked, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import {
  type EventChange,
  type EventMove,
  type LocalDate,
  type SchedulerCalendar,
  type SchedulerDayClick,
  type SchedulerEvent,
  type SchedulerEventClick,
  type SchedulerEventContext,
  type SchedulerEventView,
  type SchedulerIconContext,
  type SchedulerResource,
  type SchedulerResourceContext,
  type SchedulerResourceView,
  type SlotPick,
  OxSchedulerEvent,
  OxSchedulerIcon,
  OxSchedulerResource,
  anchoredScroll,
  clockHour,
  eventView,
  fillText,
  inAllDayRow,
  nowMinutes,
  overlapsDay,
  readSchedulerTexts,
  rootFontPx,
  todayLocal,
  weekdayOf,
  weekdayShort,
  wheelZoom,
} from 'optimus-ext/scheduler';
import { map } from 'rxjs';
import {
  DENSE_HOUR_PX,
  DRAG_THRESHOLD_PX,
  type GridDragMode,
  MIN_EVENT_MINUTES,
  type PlacedBlock,
  dragChange,
  gridColumns,
  isSameChange,
  keyChange,
  openingMinute,
  placeColumn,
  slotTime,
} from './scheduler-time-grid-model';
import { SchedulerTimeGridStyle } from './scheduler-time-grid-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface SchedulerTimeGridPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  body?: Record<string, unknown>;
  head?: Record<string, unknown>;
  gutter?: Record<string, unknown>;
  dayHead?: Record<string, unknown>;
  weekday?: Record<string, unknown>;
  dayNumber?: Record<string, unknown>;
  resourceHead?: Record<string, unknown>;
  resourceName?: Record<string, unknown>;
  resourceMeta?: Record<string, unknown>;
  allDay?: Record<string, unknown>;
  allDayLabel?: Record<string, unknown>;
  allDayCell?: Record<string, unknown>;
  chip?: Record<string, unknown>;
  scroll?: Record<string, unknown>;
  grid?: Record<string, unknown>;
  hours?: Record<string, unknown>;
  hour?: Record<string, unknown>;
  column?: Record<string, unknown>;
  event?: Record<string, unknown>;
  eventTitle?: Record<string, unknown>;
  eventText?: Record<string, unknown>;
  eventTime?: Record<string, unknown>;
  eventWhere?: Record<string, unknown>;
  icon?: Record<string, unknown>;
  resize?: Record<string, unknown>;
  now?: Record<string, unknown>;
}

/** The texts it shows, top-level keys of Optimus's `translation`: `allDay` (the row's label) and `capacity` (`{count}`, under a resource's name). */
export const SCHEDULER_TIME_GRID_TRANSLATION_KEYS = {
  allDay: 'oxSchedulerAllDay',
  capacity: 'oxSchedulerCapacity',
} as const;

const DEFAULT_TEXTS = {
  allDay: 'All day',
  capacity: 'Capacity {count}',
};

interface Drag {
  readonly event: SchedulerEvent;
  readonly mode: GridDragMode;
  readonly x: number;
  readonly y: number;
  readonly column: number;
  /** The columns' left/right edges when the drag began, to tell which one the pointer is over. */
  readonly edges: readonly (readonly [number, number])[];
  readonly moved: boolean;
}

const SCHEDULER_TIME_GRID_INSTANCE = new InjectionToken<OxSchedulerTimeGrid>('SCHEDULER_TIME_GRID_INSTANCE');

/**
 * The day, work-week and week views: a 24-hour time grid with a column per day, all-day items in a
 * row above it, and each event a block at its time. Overlapping events share the column side by
 * side. An event is a real link when `eventHref` gives it an address; a click on an empty slot
 * reports the half hour (`onSlotPick`).
 *
 * Every position is in hours times one CSS custom property (the zoom, `hourRem`): a zoom changes
 * that one value and the grid keeps the moment under the pointer, or the pane's middle, in place.
 * Ctrl or Cmd with the wheel asks for a zoom (`onZoom`); a plain wheel scrolls as ever.
 *
 * Give it `resources` and the same grid is the resources view: one column per resource on the (first)
 * day, each showing what is booked on it.
 *
 * Drag an event to move it (quarter hours, across days or resources) and its bottom edge to resize
 * it: `onMove` carries the new place and `revert()`. The event stays drawn there until `events`
 * shows it there; a page that refuses the move calls `revert()`. With `keyboardMove`, Alt and the
 * arrow keys do the same from the keyboard on a focused event.
 *
 * ```html
 * <ox-scheduler-time-grid [days]="week" [events]="events" [calendars]="calendars" (onMove)="save($event)" />
 * ```
 */
@Component({
  selector: 'ox-scheduler-time-grid',
  imports: [Bind, NgTemplateOutlet],
  template: `
    <ng-template #icon let-name let-size="size">
      @if (ownIcon(); as own) {
        <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: name, size }" />
      } @else {
        <i [class]="name" aria-hidden="true"></i>
      }
    </ng-template>

    <div [class]="cx('body', { dense: dense() })" [pBind]="ptm('body')" [style.--ox-columns]="columnsStyle()" [style.--ox-hour]="hourRem() + 'rem'" [style.--ox-work-start]="workStart()" [style.--ox-work-end]="workEnd()">
      <div [class]="cx('head')" [pBind]="ptm('head')">
        <div [class]="cx('gutter')" [pBind]="ptm('gutter')"></div>
        @for (head of heads(); track head.key) {
          @if (head.resource; as resource) {
            <div [class]="cx('resourceHead')" [pBind]="ptm('resourceHead')">
              @if (ownResource(); as own) {
                <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: resource }" />
              } @else {
                <span [class]="cx('resourceName')" [pBind]="ptm('resourceName')"><span [class]="cx('icon')" [pBind]="ptm('icon')"><ng-container [ngTemplateOutlet]="icon" [ngTemplateOutletContext]="{ $implicit: resource.icon, size: 14 }" /></span>{{ resource.name }}</span>
                @if (resource.meta) {
                  <span [class]="cx('resourceMeta')" [pBind]="ptm('resourceMeta')">{{ resource.meta }}</span>
                }
              }
            </div>
          } @else if (head.href; as href) {
            <a [class]="cx('dayHead', { today: head.today })" [pBind]="ptm('dayHead')" [attr.href]="href" (click)="dayClick($event, head.day, href)">
              <span [class]="cx('weekday')" [pBind]="ptm('weekday')">{{ head.weekday }}</span>
              <span [class]="cx('dayNumber')" [pBind]="ptm('dayNumber')">{{ head.number }}</span>
            </a>
          } @else {
            <div [class]="cx('dayHead', { today: head.today })" [pBind]="ptm('dayHead')">
              <span [class]="cx('weekday')" [pBind]="ptm('weekday')">{{ head.weekday }}</span>
              <span [class]="cx('dayNumber')" [pBind]="ptm('dayNumber')">{{ head.number }}</span>
            </div>
          }
        }
      </div>

      @if (hasAllDay()) {
        <div [class]="cx('allDay')" [pBind]="ptm('allDay')">
          <div [class]="cx('allDayLabel')" [pBind]="ptm('allDayLabel')">{{ texts().allDay }}</div>
          @for (views of allDay(); track $index) {
            <div [class]="cx('allDayCell')" [pBind]="ptm('allDayCell')">
              @for (view of views; track view.event.id) {
                <a
                  [class]="cx('chip', { open: view.open })"
                  [pBind]="ptm('chip')"
                  [style.--hue]="view.hue"
                  [attr.href]="view.href"
                  [attr.role]="view.href ? null : 'button'"
                  [attr.tabindex]="view.href ? null : 0"
                  (click)="eventClick($event, view)"
                  (keydown)="eventKey($event, view, null)"
                >
                  @if (ownEvent(); as own) {
                    <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: view }" />
                  } @else {
                    <span [class]="cx('icon')" [pBind]="ptm('icon')"><ng-container [ngTemplateOutlet]="icon" [ngTemplateOutletContext]="{ $implicit: view.icon, size: 12 }" /></span>{{ view.title }}
                  }
                </a>
              }
            </div>
          }
        </div>
      }

      <div [class]="cx('scroll')" [pBind]="ptm('scroll')" #scroller (wheel)="onWheel($event)">
        <div [class]="cx('grid')" [pBind]="ptm('grid')">
          <div [class]="cx('hours')" [pBind]="ptm('hours')" aria-hidden="true">
            @for (hour of hours; track hour) {
              @if (hour > 0) {
                <span [class]="cx('hour')" [pBind]="ptm('hour')" [style.top]="hoursCss(hour)">{{ hourLabel(hour) }}</span>
              }
            }
          </div>
          @for (column of columns(); track column.key; let columnIndex = $index) {
            <div [class]="cx('column', { today: column.today && !column.resourceId, weekend: column.weekend })" [pBind]="ptm('column')" (click)="pick($event, column.day, column.resourceId)" role="presentation">
              @for (placed of column.blocks; track placed.view.event.id) {
                <a
                  [class]="cx('event', { block: placed.block, open: placed.view.open, dragging: placed.view.dragging })"
                  [pBind]="ptm('event')"
                  [style.--hue]="placed.view.hue"
                  [style.top]="placed.top"
                  [style.height]="placed.height"
                  [style.left]="placed.left"
                  [style.width]="placed.width"
                  [style.padding-top.px]="placed.block.inset"
                  [attr.href]="placed.view.href"
                  [attr.role]="placed.view.href ? null : 'button'"
                  [attr.tabindex]="placed.view.href ? null : 0"
                  draggable="false"
                  (pointerdown)="startDrag($event, placed.view.event, 'move', columnIndex)"
                  (click)="eventClick($event, placed.view)"
                  (keydown)="eventKey($event, placed.view, columnIndex)"
                >
                  @if (ownEvent(); as own) {
                    <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: placed.view }" />
                  } @else {
                    <span [class]="cx('eventTitle')" [pBind]="ptm('eventTitle')">
                      @if (placed.view.show.icon) {
                        <span [class]="cx('icon')" [pBind]="ptm('icon')"><ng-container [ngTemplateOutlet]="icon" [ngTemplateOutletContext]="{ $implicit: placed.view.icon, size: 13 }" /></span>
                      }
                      <span [class]="cx('eventText')" [pBind]="ptm('eventText')">{{ placed.view.title }}</span>
                    </span>
                    @if (placed.view.show.time) {
                      <span [class]="cx('eventTime')" [pBind]="ptm('eventTime')">{{ placed.view.time }}</span>
                    }
                    @if (placed.view.show.where) {
                      <span [class]="cx('eventWhere')" [pBind]="ptm('eventWhere')">{{ placed.view.where }}</span>
                    }
                  }
                  @if (!placed.block.tiny && !placed.view.event.readOnly) {
                    <span [class]="cx('resize')" [pBind]="ptm('resize')" aria-hidden="true" (pointerdown)="$event.stopPropagation(); startDrag($event, placed.view.event, 'resize', columnIndex)"></span>
                  }
                </a>
              }
              @if (column.today) {
                <div [class]="cx('now')" [pBind]="ptm('now')" [style.top]="nowTop()" aria-hidden="true"></div>
              }
            </div>
          }
        </div>
      </div>
    </div>
  `,
  providers: [SchedulerTimeGridStyle, { provide: SCHEDULER_TIME_GRID_INSTANCE, useExisting: OxSchedulerTimeGrid }, { provide: PARENT_INSTANCE, useExisting: OxSchedulerTimeGrid }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxSchedulerTimeGrid extends BaseComponent<SchedulerTimeGridPassThrough> {
  componentName = 'OxSchedulerTimeGrid';
  $pcOxSchedulerTimeGrid: OxSchedulerTimeGrid | undefined = inject(SCHEDULER_TIME_GRID_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(SchedulerTimeGridStyle);

  /** The days to show, one column each (the resources view uses the first). */
  readonly days = input<readonly LocalDate[]>([]);
  /** The events; a timed one is a block in each day it touches, an all-day one (or one of a day or longer) a chip above. */
  readonly events = input<readonly SchedulerEvent[]>([]);
  /** The calendars that colour the events and give them an icon. */
  readonly calendars = input<readonly SchedulerCalendar[]>([]);
  /** Resources instead of days: one column per resource on the first day, showing what is booked on it. */
  readonly resources = input<readonly SchedulerResource[] | null>(null);
  /** Today, marked and given the now-line; the viewer's today by default. */
  readonly today = input<LocalDate>(todayLocal());
  /** Minutes since midnight, for the now-line. */
  readonly now = input<number>(nowMinutes());
  /** The locale the weekdays and times are said in. */
  readonly locale = input('en');
  /** A 12-hour clock (`9:30 AM`) instead of a 24-hour one. */
  readonly hour12 = input(false);
  /** The `id` of the open event, drawn solid. */
  readonly openId = input<string | null>(null);
  /** An event's address; an event with none is a button. Called inside the view, so it may read signals (a router's URL). */
  readonly eventHref = input<(event: SchedulerEvent) => string | null>(() => null);
  /** A day head's address; with none the heads are plain text. */
  readonly dayHref = input<(day: LocalDate) => string | null>(() => null);
  /** An hour's height, in rem: the zoom. */
  readonly hourRem = input(3);
  /**
   * The length a short event counts as when events share a column, so its title stays legible.
   * A record of back-to-back blocks sets `0`: a five-minute block then no longer pushes its
   * neighbour into a lane of its own, and is drawn at the grid's minimum height.
   */
  readonly minMinutes = input(MIN_EVENT_MINUTES);
  /** The hour working time starts at; the hours before it are faintly shaded. */
  readonly workStart = input(8);
  /** The hour working time ends at; the hours after it are faintly shaded. */
  readonly workEnd = input(18);
  /** Alt and the arrow keys move a focused event (up and down a quarter hour, left and right a day or resource) and, with Shift, pull its end. Off by default, for a page that has its own keys. */
  readonly keyboardMove = input(false);
  /** The icon of an event whose own and whose calendar's are missing. */
  readonly fallbackIcon = input('pi pi-calendar');

  /** A click on an event; call `originalEvent.preventDefault()` to follow its link yourself. A click that ends a drag is not reported. */
  readonly onEventClick = output<SchedulerEventClick>();
  /** A click on a day head; call `originalEvent.preventDefault()` to follow its link yourself. */
  readonly onDayClick = output<SchedulerDayClick>();
  /** A click on an empty slot: the day, the half hour and (in the resources view) the resource. */
  readonly onSlotPick = output<SlotPick>();
  /** Ctrl or Cmd with the wheel: one level in (`1`) or out (`-1`). */
  readonly onZoom = output<1 | -1>();
  /**
   * An event dragged to another time, day or resource, resized at its bottom edge, or moved with the
   * keyboard. It stays drawn there until `events` shows it there; call the move's `revert()` to refuse it.
   */
  readonly onMove = output<EventMove>();

  /** `oxSchedulerEvent`, `oxSchedulerIcon` and `oxSchedulerResource` as inputs, for a wrapper that passes its own content on. */
  readonly eventTemplate = input<TemplateRef<SchedulerEventContext> | null>(null);
  /** The icon template as an input; the same as projecting `oxSchedulerIcon`. */
  readonly iconTemplate = input<TemplateRef<SchedulerIconContext> | null>(null);
  /** The resource head template as an input; the same as projecting `oxSchedulerResource`. */
  readonly resourceTemplate = input<TemplateRef<SchedulerResourceContext> | null>(null);

  private readonly eventSlot = contentChild(OxSchedulerEvent);
  private readonly iconSlot = contentChild(OxSchedulerIcon);
  private readonly resourceSlot = contentChild(OxSchedulerResource);
  protected readonly ownEvent = computed(() => this.eventTemplate() ?? this.eventSlot()?.template ?? null);
  protected readonly ownIcon = computed(() => this.iconTemplate() ?? this.iconSlot()?.template ?? null);
  protected readonly ownResource = computed(() => this.resourceTemplate() ?? this.resourceSlot()?.template ?? null);

  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  /** While dragging: where the event would land; drawn in place of the event. */
  protected readonly preview = signal<EventChange | null>(null);
  /** After a drop: where the event went, drawn there until `events` agrees (or the move is reverted). */
  private readonly settling = signal<EventChange | null>(null);
  private readonly settled = effect(() => {
    const placed = this.settling();
    const event = placed && this.events().find((candidate) => candidate.id === placed.id);
    if (event && isSameChange(event, placed)) this.settling.set(null);
  });
  private readonly drag = signal<Drag | null>(null);
  private readonly suppressClick = signal(false);
  /** Ends a drag in progress: removes its window listeners. */
  private readonly stopDrag = signal<(() => void) | null>(null);

  private readonly scroller = viewChild.required<ElementRef<HTMLElement>>('scroller');

  private readonly rootPx = rootFontPx();
  protected readonly hourPx = computed(() => this.hourRem() * this.rootPx);
  protected readonly dense = computed(() => this.hourPx() < DENSE_HOUR_PX);
  protected readonly hours = Array.from({ length: 24 }, (_, hour) => hour);
  /** `calc(var(--ox-hour) * n)`: a length of `n` hours at the current zoom. */
  protected readonly hoursCss = (n: number): string => `calc(var(--ox-hour) * ${n})`;

  private readonly columnList = computed(() => gridColumns(this.days(), this.resources()?.map((resource) => resource.id) ?? null));
  protected readonly columnsStyle = computed(() => `3.5rem repeat(${Math.max(1, this.columnList().length)}, minmax(0, 1fr))`);
  protected readonly nowTop = computed(() => this.hoursCss(this.now() / 60));

  protected readonly heads = computed(() => {
    const resources = this.resources();
    const href = this.dayHref();
    const texts = this.texts();
    return this.columnList().map(({ key, day, resourceId }) => {
      const resource = resourceId === null ? undefined : resources?.find((candidate) => candidate.id === resourceId);
      return {
        key,
        day,
        resource: resource ? this.resourceView(resource, texts.capacity) : null,
        href: resource ? null : href(day),
        weekday: weekdayShort(day, this.locale()),
        number: Number(day.slice(8)),
        today: resourceId === null && day === this.today(),
      };
    });
  });

  private resourceView(resource: SchedulerResource, capacityText: string): SchedulerResourceView {
    return { resource, name: resource.name, icon: resource.icon, meta: resource.meta ?? (resource.capacity !== undefined ? fillText(capacityText, { count: resource.capacity }) : null) };
  }

  private view(event: SchedulerEvent, part: SchedulerEventView['part'], show: SchedulerEventView['show'], dragging = false): SchedulerEventView {
    return eventView(event, {
      part,
      calendars: this.calendars(),
      locale: this.locale(),
      hour12: this.hour12(),
      openId: this.openId(),
      dragging,
      href: this.eventHref()(event),
      fallbackIcon: this.fallbackIcon(),
      show,
    });
  }

  /** All-day items (and timed ones of a day or longer) per day; resources are booked by the hour. */
  protected readonly allDay = computed(() =>
    (this.resources() ? [] : this.days()).map((day) =>
      this.events()
        .filter((event) => inAllDayRow(event) && overlapsDay(event.start, event.end, day))
        .map((event) => this.view(event, 'time-grid-all-day', { icon: true, time: false, where: false })),
    ),
  );

  protected readonly hasAllDay = computed(() => this.allDay().some((items) => items.length > 0));

  /** The events as drawn: the one being dragged at its preview place. */
  private readonly shown = computed(() => {
    const preview = this.preview() ?? this.settling();
    if (!preview) return this.events();
    return this.events().map((event) => (event.id === preview.id ? { ...event, start: preview.start, end: preview.end, roomId: preview.roomId } : event));
  });

  protected readonly columns = computed(() =>
    this.columnList().map(({ key, day, resourceId }) => ({
      key,
      day,
      resourceId,
      today: day === this.today(),
      weekend: weekdayOf(day) >= 5,
      blocks: placeColumn(this.shown(), day, resourceId, this.hourPx(), this.minMinutes()).map((block: PlacedBlock) => ({
        block,
        view: this.view(block.event, 'time-grid', { icon: !block.tiny, time: !block.tiny, where: block.tall && !!block.event.location }, this.preview()?.id === block.event.id),
        top: this.hoursCss(block.start),
        height: `max(14px, calc(var(--ox-hour) * ${block.length} - 2px))`,
        left: `calc(${(block.lane / block.lanes) * 100}% + 2px)`,
        width: `calc(${100 / block.lanes}% - 4px)`,
      })),
    })),
  );

  protected readonly hourLabel = (hour: number): string => clockHour(hour, this.locale(), this.hour12());

  /** Where the next zoom keeps its moment: the pointer (wheel), else the middle of the pane. */
  private readonly anchor = signal<number | null>(null);
  private readonly wheelSum = signal(0);

  constructor() {
    super();
    inject(DestroyRef).onDestroy(() => this.stopDrag()?.());
    afterNextRender(() => {
      this.scroller().nativeElement.scrollTop = (openingMinute(this.days(), this.today(), this.now()) / 60) * this.hourPx();
    });

    // A zoom keeps the moment under its anchor where it was.
    let previous: number | null = null;
    effect(() => {
      const next = this.hourPx();
      const before = previous;
      previous = next;
      if (before === null || before === next) return;
      const scroller = this.scroller().nativeElement;
      const anchor = untracked(this.anchor) ?? scroller.clientHeight / 2;
      const target = anchoredScroll(scroller.scrollTop, anchor, before, next);
      this.anchor.set(null);
      // After the grid has its new height, or the browser would clamp the scroll to the old one.
      requestAnimationFrame(() => (scroller.scrollTop = target));
    });
  }

  /** Ctrl or Cmd with the wheel zooms (and only then is the page's own zoom held back); a plain wheel scrolls. */
  protected onWheel(event: WheelEvent): void {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    const { sum, step } = wheelZoom(this.wheelSum(), event.deltaY);
    this.wheelSum.set(sum);
    if (step === 0) return;
    this.anchor.set(event.clientY - this.scroller().nativeElement.getBoundingClientRect().top);
    this.onZoom.emit(step);
  }

  /**
   * Press on an event (or its bottom edge) and drag: it follows the pointer in quarter hours, and
   * across columns to another day or resource. A press without movement is a click. A read-only
   * event only opens.
   */
  protected startDrag(event: PointerEvent, target: SchedulerEvent, mode: GridDragMode, column: number): void {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey) return;
    // No text selection while the pointer sweeps over the page from an event, even a read-only
    // one, which only opens. (Cancelling the pointerdown does not stop Chrome selecting.)
    const body = document.body.style;
    const userSelect = body.userSelect;
    body.userSelect = 'none';
    if (target.readOnly) {
      window.addEventListener('pointerup', () => (body.userSelect = userSelect), { once: true });
      return;
    }
    if (mode === 'resize') event.preventDefault();
    const columns = [...this.scroller().nativeElement.querySelectorAll<HTMLElement>('.ox-scheduler-time-grid-column')];
    this.drag.set({ event: target, mode, x: event.clientX, y: event.clientY, column, edges: columns.map((element) => [element.getBoundingClientRect().left, element.getBoundingClientRect().right] as const), moved: false });
    const move = (next: PointerEvent): void => this.onDragMove(next);
    const end = (): void => {
      body.userSelect = userSelect;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      this.stopDrag.set(null);
      this.endDrag();
    };
    this.stopDrag()?.();
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    this.stopDrag.set(end);
  }

  private onDragMove(event: PointerEvent): void {
    const drag = this.drag();
    if (!drag) return;
    if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < DRAG_THRESHOLD_PX) return;
    if (!drag.moved) this.drag.set({ ...drag, moved: true });
    const over = drag.edges.findIndex(([left, right]) => event.clientX >= left && event.clientX < right);
    const column = over < 0 ? drag.column : over;
    const inResources = this.resources() !== null;
    // In the resources view columns are resources on one day; otherwise they are days.
    const resourceId = inResources ? (this.columnList()[column]?.resourceId ?? null) : undefined;
    this.preview.set(dragChange(drag.event, drag.mode, event.clientY - drag.y, this.hourPx(), column - drag.column, resourceId));
  }

  private endDrag(): void {
    const drag = this.drag();
    const preview = this.preview();
    this.drag.set(null);
    this.preview.set(null);
    if (!drag?.moved || !preview) return;
    this.suppressClick.set(true);
    // The click that ends a drag arrives right after; if none does (the pointer left the event), forget it.
    setTimeout(() => this.suppressClick.set(false));
    if (isSameChange(drag.event, preview)) return;
    this.commit(preview);
  }

  /** Draws a change where it landed and reports it, with the way back. */
  private commit(change: EventChange): void {
    this.settling.set(change);
    this.onMove.emit({ ...change, revert: () => this.settling.update((placed) => (placed === change ? null : placed)) });
  }

  protected eventClick(click: MouseEvent, view: SchedulerEventView): void {
    // The click that ends a drag must not also open the event.
    if (this.suppressClick()) {
      this.suppressClick.set(false);
      click.preventDefault();
      click.stopPropagation();
      return;
    }
    this.onEventClick.emit({ event: view.event, href: view.href, originalEvent: click });
  }

  /** An event without an address is a button: Enter and Space press it. With `keyboardMove`, Alt and the arrows move it. */
  protected eventKey(key: KeyboardEvent, view: SchedulerEventView, column: number | null): void {
    if (column !== null && this.keyboardMove() && key.altKey && !view.event.readOnly) {
      const columns = this.columnList();
      const inResources = this.resources() !== null;
      const change = keyChange(view.event, key.key, key.shiftKey, (step) => (inResources ? (columns[column + step]?.resourceId ?? null) : undefined));
      if (change) {
        key.preventDefault();
        if (!isSameChange(view.event, change)) this.commit(change);
        return;
      }
    }
    if (view.href || (key.key !== 'Enter' && key.key !== ' ')) return;
    key.preventDefault();
    this.onEventClick.emit({ event: view.event, href: null, originalEvent: key });
  }

  protected dayClick(click: MouseEvent, date: LocalDate, href: string): void {
    this.onDayClick.emit({ date, href, originalEvent: click });
  }

  /** An empty slot: the half hour under the pointer. A click on an event is the event's own. */
  protected pick(click: MouseEvent, day: LocalDate, resourceId: string | null): void {
    // Keyboard users create from the page (a button, a key); this is the pointer's shortcut.
    if ((click.target as Element | null)?.closest('a')) return;
    const column = click.currentTarget as HTMLElement;
    this.onSlotPick.emit({ date: day, time: slotTime(click.clientY - column.getBoundingClientRect().top, this.hourPx()), roomId: resourceId });
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  private readTexts(): Readonly<Record<keyof typeof DEFAULT_TEXTS, string>> {
    return readSchedulerTexts(this.config.translation, SCHEDULER_TIME_GRID_TRANSLATION_KEYS, DEFAULT_TEXTS);
  }
}

/** Everything a page needs to use `ox-scheduler-time-grid` with its slots. */
export const OX_SCHEDULER_TIME_GRID_IMPORTS = [OxSchedulerTimeGrid, OxSchedulerEvent, OxSchedulerIcon, OxSchedulerResource] as const;
