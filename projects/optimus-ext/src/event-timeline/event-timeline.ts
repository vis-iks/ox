import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  InjectionToken,
  TemplateRef,
  ViewEncapsulation,
  computed,
  contentChild,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { DAY, MINUTE, type TimeWindow, WEEK, clampTime, clockTicks, extentWindow, fraction, panWindow, revealTime, span, xToTime, zoomWindow } from 'optimus-ext/time-scale';
import { map } from 'rxjs';
import { type EventLike, adjacentEvent, scrubStep, stackRows } from './event-timeline-model';
import { EventTimelineStyle } from './event-timeline-style';

/** The severities of Optimus's components, for the default icon and colour of an event. */
export type OxEventSeverity = 'secondary' | 'info' | 'success' | 'warn' | 'danger' | 'contrast';

/** The default icon classes of each severity. */
export const EVENT_SEVERITY_ICONS: Readonly<Record<OxEventSeverity, string>> = {
  secondary: 'pi-info-circle',
  info: 'pi-info-circle',
  success: 'pi-check-circle',
  warn: 'pi-exclamation-triangle',
  danger: 'pi-exclamation-circle',
  contrast: 'pi-circle-fill',
};

/** A row of the timeline. */
export interface OxTimelineLane {
  readonly id: string;
  /** The lane's name, already translated or data. */
  readonly label: string;
  /** Icon classes, `pi-user`. */
  readonly icon?: string;
}

/** A marker (no `end`) or a span (with one) in a lane. */
export interface OxTimelineEvent extends EventLike {
  /** Words for the event, already translated or data. */
  readonly label: string;
  /** Its default icon and colour (`secondary` when absent). */
  readonly severity?: OxEventSeverity;
  /** A CSS colour over the severity's (`var(--p-teal-500)`), for events that are categories rather than alerts. */
  readonly tone?: string;
  /** Icon classes (`pi-truck`) over the severity's. */
  readonly icon?: string;
  /** The status in words, already translated: said with the event, since a colour is not enough. */
  readonly statusText?: string | null;
}

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface EventTimelinePassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  toolbar?: Record<string, unknown>;
  state?: Record<string, unknown>;
  empty?: Record<string, unknown>;
  grid?: Record<string, unknown>;
  corner?: Record<string, unknown>;
  axis?: Record<string, unknown>;
  tick?: Record<string, unknown>;
  label?: Record<string, unknown>;
  laneIcon?: Record<string, unknown>;
  laneName?: Record<string, unknown>;
  lane?: Record<string, unknown>;
  gridline?: Record<string, unknown>;
  event?: Record<string, unknown>;
  eventText?: Record<string, unknown>;
  overlay?: Record<string, unknown>;
  playhead?: Record<string, unknown>;
  help?: Record<string, unknown>;
}

/**
 * The texts it shows, keys of Optimus's `translation`: `lanes` (the heading over the lane names)
 * and `empty`. The spoken ones are under `translation.aria`: `label` (the grid's name), `playhead`
 * (the axis's name) and `keyboardHelp` (the keys, read with the axis, never drawn).
 */
export const EVENT_TIMELINE_TRANSLATION_KEYS = {
  lanes: 'oxEventTimelineLanes',
  empty: 'oxEventTimelineEmpty',
  label: 'oxEventTimelineLabel',
  playhead: 'oxEventTimelinePlayhead',
  keyboardHelp: 'oxEventTimelineKeyboardHelp',
} as const;

type TextKey = keyof typeof EVENT_TIMELINE_TRANSLATION_KEYS;
const SPOKEN: readonly TextKey[] = ['label', 'playhead', 'keyboardHelp'];

const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  lanes: 'Lanes',
  empty: 'No events.',
  label: 'Event timeline',
  playhead: 'Playhead position',
  keyboardHelp:
    'On the time axis: arrows step, Page Up and Down step ten, Home and End go to the ends, [ and ] jump to the previous or next event, + and - zoom. Ctrl and the wheel zooms, Shift and the wheel pans.',
};

/** An event with its place and words resolved, for a template that draws it. */
export interface EventView {
  readonly event: OxTimelineEvent;
  readonly lane: OxTimelineLane;
  /** It has an `end`: drawn as a bar with its words, not as a dot. */
  readonly span: boolean;
  readonly selected: boolean;
  /** The icon classes: the event's own, else its severity's. */
  readonly icon: string;
  /** Where it starts, 0 to 1 of the window (can lie outside). */
  readonly left: number;
  /** How wide it is, 0 to 1 of the window; 0 for a marker. */
  readonly width: number;
  /** The row inside the lane (0 is the top) where overlapping events are stacked. */
  readonly row: number;
  /** The event said as one sentence: label, time or period, status. */
  readonly description: string;
}
export interface EventContext {
  readonly $implicit: EventView;
}

/** A lane with its count of stacked rows, for a template that draws the lane's name. */
export interface LaneView {
  readonly lane: OxTimelineLane;
  /** How many events are in view. */
  readonly count: number;
  /** How many stacked rows the lane needs. */
  readonly rows: number;
}
export interface LaneContext {
  readonly $implicit: LaneView;
}

/** What a toolbar in the `oxEventToolbar` slot needs: the playhead in words and the view's own moves. */
export interface EventToolbarView {
  /** The playhead's time in words (`''` without a playhead). */
  readonly time: string;
  /** The visible window. */
  readonly window: TimeWindow;
  /** Zooms around the playhead (or the middle): above 1 in, below 1 out. */
  readonly zoom: (factor: number) => void;
  /** A quarter of the window earlier (-1) or later (1). */
  readonly pan: (direction: 1 | -1) => void;
  /** Fits the window to the events. */
  readonly fit: () => void;
}
export interface ToolbarContext {
  readonly $implicit: EventToolbarView;
}

/**
 * Draws what is inside an event's element: the icon and the words of a bar, the icon of a dot. The
 * element, its place, its tone, `role="button"`, `aria-label`, the selection and Enter stay.
 */
@Directive({ selector: 'ng-template[oxEventMarker]' })
export class OxEventMarker {
  readonly template = inject<TemplateRef<EventContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxEventMarker, context: unknown): context is EventContext {
    void context;
    return true;
  }
}

/** Draws the name cell of a lane (an avatar, a count). The cell and the lane's row stay. */
@Directive({ selector: 'ng-template[oxEventLane]' })
export class OxEventLane {
  readonly template = inject<TemplateRef<LaneContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxEventLane, context: unknown): context is LaneContext {
    void context;
    return true;
  }
}

/** Draws a bar above the lanes (play, speed, zoom). The component has none of its own: the clock is yours. */
@Directive({ selector: 'ng-template[oxEventToolbar]' })
export class OxEventToolbar {
  readonly template = inject<TemplateRef<ToolbarContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxEventToolbar, context: unknown): context is ToolbarContext {
    void context;
    return true;
  }
}

/** What stands in place of the lanes (a skeleton while loading, an error message). The toolbar stays. */
@Directive({ selector: 'ng-template[oxEventState]' })
export class OxEventState {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxEventState, context: unknown): context is unknown {
    void context;
    return true;
  }
}

const EVENT_TIMELINE_INSTANCE = new InjectionToken<OxEventTimeline>('EVENT_TIMELINE_INSTANCE');

const ZOOM = 1.6;
const LANE_ROW_REM = 1.25;
let instances = 0;

/**
 * Lanes of event markers and spans on a time axis, a playhead at `time` and a visible `window` to
 * zoom and pan. Scrub by pressing or dragging on the lanes or the axis, or from the keyboard on
 * the axis (a slider: arrows step, Page Up and Down step ten, Home and End go to the window's ends,
 * `[` and `]` jump to the previous and next event, `+` and `-` zoom). Ctrl and the wheel zoom,
 * Shift and the wheel pan. Play, pause and speed are not here: the clock is yours, and a toolbar
 * goes in the `oxEventToolbar` slot.
 *
 * ```html
 * <ox-event-timeline [lanes]="lanes" [events]="events" [(time)]="time" [playing]="playing()" />
 * ```
 */
@Component({
  selector: 'ox-event-timeline',
  imports: [Bind, NgTemplateOutlet],
  template: `
    @if (ownToolbar(); as toolbar) {
      <div [class]="cx('toolbar')" [pBind]="ptm('toolbar')">
        <ng-container [ngTemplateOutlet]="toolbar" [ngTemplateOutletContext]="{ $implicit: toolbarView() }" />
      </div>
    }
    @if (ownState(); as state) {
      <div [class]="cx('state')" [pBind]="ptm('state')"><ng-container [ngTemplateOutlet]="state" /></div>
    } @else if (lanes().length === 0 || laneSet().length === 0) {
      <p [class]="cx('empty')" [pBind]="ptm('empty')">{{ emptyText() ?? texts().empty }}</p>
    } @else {
      <div
        [class]="cx('grid')"
        [pBind]="ptm('grid')"
        role="group"
        [attr.aria-label]="ariaLabel() ?? texts().label"
        (wheel)="onWheel($event)"
        (pointerdown)="onScrubDown($event)"
        (pointermove)="onScrubMove($event)"
        (pointerup)="onScrubUp($event)"
        (pointercancel)="onScrubUp($event)"
      >
        <span [class]="cx('corner')" [pBind]="ptm('corner')" data-ox-label>{{ lanesLabel() ?? texts().lanes }}</span>
        <div
          #track
          [class]="cx('axis')"
          [pBind]="ptm('axis')"
          role="slider"
          tabindex="0"
          [attr.aria-label]="texts().playhead"
          [attr.aria-valuemin]="view().from"
          [attr.aria-valuemax]="view().to"
          [attr.aria-valuenow]="time()"
          [attr.aria-valuetext]="timeText()"
          [attr.aria-describedby]="uid + '-help'"
          (keydown)="onSliderKey($event)"
        >
          @for (tick of ticks(); track tick.t) {
            <span [class]="cx('tick')" [pBind]="ptm('tick')" [style.left.%]="tick.at * 100">{{ tick.label }}</span>
          }
        </div>
        @for (row of visibleLanes(); track row.lane.id) {
          <span [class]="cx('label')" [pBind]="ptm('label')" data-ox-label>
            @if (ownLane(); as own) {
              <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: row }" />
            } @else {
              @if (row.lane.icon) {
                <i [class]="cx('laneIcon') + ' pi ' + row.lane.icon" [pBind]="ptm('laneIcon')" aria-hidden="true"></i>
              }
              <span [class]="cx('laneName')" [pBind]="ptm('laneName')">{{ row.lane.label }}</span>
            }
          </span>
          <div [class]="cx('lane')" [pBind]="ptm('lane')" [style.height.rem]="row.rows * rowRem + 0.5">
            @for (tick of ticks(); track tick.t) {
              <span [class]="cx('gridline')" [pBind]="ptm('gridline')" [style.left.%]="tick.at * 100" aria-hidden="true"></span>
            }
            @for (item of row.events; track item.event.id) {
              <span
                [class]="cx('event', { severity: item.event.severity ?? 'secondary', span: item.span, selected: item.selected })"
                [pBind]="ptm('event')"
                data-ox-event
                role="button"
                tabindex="-1"
                [style.--ox-event-tone]="item.event.tone ?? null"
                [style.left.%]="item.left * 100"
                [style.width.%]="item.span ? item.width * 100 : null"
                [style.top.rem]="item.row * rowRem + 0.25"
                [attr.aria-label]="item.description"
                [attr.aria-pressed]="item.selected"
                (click)="pick(item.event)"
                (keydown.enter)="pick(item.event)"
              >
                @if (ownMarker(); as own) {
                  <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: item }" />
                } @else {
                  <i class="pi" [class]="item.icon" aria-hidden="true"></i>
                  @if (item.span) {
                    <span [class]="cx('eventText')" [pBind]="ptm('eventText')">{{ item.event.label }}</span>
                  }
                }
              </span>
            }
          </div>
        }
        <div [class]="cx('overlay')" [pBind]="ptm('overlay')" aria-hidden="true">
          @if (playheadVisible()) {
            <span [class]="cx('playhead')" [pBind]="ptm('playhead')" [style.left.%]="playhead() * 100"></span>
          }
        </div>
      </div>
      <p [class]="cx('help')" [pBind]="ptm('help')" [id]="uid + '-help'">{{ texts().keyboardHelp }}</p>
    }
  `,
  providers: [EventTimelineStyle, { provide: EVENT_TIMELINE_INSTANCE, useExisting: OxEventTimeline }, { provide: PARENT_INSTANCE, useExisting: OxEventTimeline }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxEventTimeline extends BaseComponent<EventTimelinePassThrough> {
  componentName = 'OxEventTimeline';
  $pcOxEventTimeline: OxEventTimeline | undefined = inject(EVENT_TIMELINE_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(EventTimelineStyle);

  /** The rows, in order; an event whose `laneId` is not here is not drawn. */
  readonly lanes = input<readonly OxTimelineLane[]>([]);
  /** The events, in any order. */
  readonly events = input<readonly OxTimelineEvent[]>([]);
  /** The playhead, epoch ms; `null` draws none. Two-way: scrubbing sets it. */
  readonly time = model<number | null>(null);
  /** The visible window; `null` fits the events. Two-way: zooming and panning set it. */
  readonly window = model<TimeWindow | null>(null);
  /** The `id` of the selected event, `null` for none. Two-way. */
  readonly selectedId = model<string | null>(null);
  /** Playback is running: with `follow`, the window moves to keep the playhead in view. */
  readonly playing = input(false);
  /** Moves the window to keep the playhead in view while `playing`. */
  readonly follow = input(true);
  /** The locale of the times. */
  readonly locale = input('en-GB');
  /** The time zone of the times; the browser's when `null`. */
  readonly timeZone = input<string | null>(null);
  /** The heading over the lane names (already translated); the default from the translation when `null`. */
  readonly lanesLabel = input<string | null>(null);
  /** Text for no events (already translated); the default from the translation when `null`. */
  readonly emptyText = input<string | null>(null);
  /** The accessible name of the grid (already translated); the default from the translation when `null`. */
  readonly ariaLabel = input<string | null>(null);

  /** An event was picked, by click or Enter; the playhead has moved to its start. */
  readonly onSelect = output<OxTimelineEvent>();

  /** The template for what is inside an event, as an input; the same as projecting `oxEventMarker`. */
  readonly markerTemplate = input<TemplateRef<EventContext> | null>(null);
  /** The template for a lane's name cell, as an input; the same as projecting `oxEventLane`. */
  readonly laneTemplate = input<TemplateRef<LaneContext> | null>(null);
  /** The template for the bar above the lanes, as an input; the same as projecting `oxEventToolbar`. */
  readonly toolbarTemplate = input<TemplateRef<ToolbarContext> | null>(null);
  /** What replaces the lanes, as an input; the same as projecting `oxEventState`. The toolbar stays. */
  readonly stateTemplate = input<TemplateRef<unknown> | null>(null);
  private readonly markerSlot = contentChild(OxEventMarker);
  private readonly laneSlot = contentChild(OxEventLane);
  private readonly toolbarSlot = contentChild(OxEventToolbar);
  private readonly stateSlot = contentChild(OxEventState);
  protected readonly ownMarker = computed(() => this.markerTemplate() ?? this.markerSlot()?.template ?? null);
  protected readonly ownLane = computed(() => this.laneTemplate() ?? this.laneSlot()?.template ?? null);
  protected readonly ownToolbar = computed(() => this.toolbarTemplate() ?? this.toolbarSlot()?.template ?? null);
  protected readonly ownState = computed(() => this.stateTemplate() ?? this.stateSlot()?.template ?? null);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  private readonly track = viewChild<ElementRef<HTMLElement>>('track');
  private readonly trackWidth = signal(400);
  protected readonly uid = `ox-event-timeline-${++instances}`;
  protected readonly rowRem = LANE_ROW_REM;

  private readonly fitted = computed(() => extentWindow(this.events().flatMap((e) => [e.start, e.end ?? e.start]), 0.04, 5 * MINUTE));
  protected readonly view = computed<TimeWindow>(() => this.window() ?? this.fitted());

  protected readonly laneSet = computed(() => {
    const ids = new Set(this.lanes().map((lane) => lane.id));
    return this.events().filter((event) => ids.has(event.laneId));
  });
  private readonly stack = computed(() => stackRows(this.laneSet(), span(this.view()) * 0.015));

  protected readonly visibleLanes = computed(() => {
    const view = this.view();
    const selected = this.selectedId();
    const { rows, counts } = this.stack();
    return this.lanes().map((lane) => {
      const events = this.laneSet()
        .filter((event) => event.laneId === lane.id && (event.end ?? event.start) >= view.from && event.start <= view.to)
        .map<EventView>((event) => {
          const left = fraction(event.start, view);
          const right = event.end ? fraction(event.end, view) : left;
          return {
            event,
            lane,
            span: event.end != null,
            selected: event.id === selected,
            icon: event.icon ?? EVENT_SEVERITY_ICONS[event.severity ?? 'secondary'],
            left,
            width: Math.max(0, right - left),
            row: rows.get(event.id) ?? 0,
            description: this.describe(event),
          };
        });
      return { lane, events, count: events.length, rows: Math.max(1, counts.get(lane.id) ?? 1) };
    });
  });

  protected readonly playhead = computed(() => fraction(this.time() ?? 0, this.view()));
  protected readonly playheadVisible = computed(() => this.time() !== null && this.playhead() >= 0 && this.playhead() <= 1);

  private readonly tickFormats = computed(() => {
    const options = (extra: Intl.DateTimeFormatOptions): Intl.DateTimeFormat => new Intl.DateTimeFormat(this.locale(), { ...extra, timeZone: this.timeZone() ?? undefined });
    return {
      day: options({ day: 'numeric', month: 'short' }),
      minute: options({ hour: '2-digit', minute: '2-digit' }),
      second: options({ hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      longTime: options({ weekday: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      time: options({ hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    };
  });

  protected readonly ticks = computed(() => {
    const view = this.view();
    const formats = this.tickFormats();
    const { step, ticks } = clockTicks(view, Math.max(2, Math.floor(this.trackWidth() / 80)));
    const format = step >= DAY ? formats.day : step >= MINUTE ? formats.minute : formats.second;
    return ticks.map((t) => ({ t, at: fraction(t, view), label: format.format(t) }));
  });

  protected readonly timeText = computed(() => (this.time() === null ? '' : this.formatTime(this.time() as number)));

  /** What the `oxEventToolbar` slot gets. */
  protected readonly toolbarView = computed<EventToolbarView>(() => ({
    time: this.timeText(),
    window: this.view(),
    zoom: (factor) => this.zoom(factor),
    pan: (direction) => this.pan(direction),
    fit: () => this.fit(),
  }));

  private readonly scrubbing = signal<number | null>(null);

  constructor() {
    super();
    const destroyRef = inject(DestroyRef);
    effect(() => {
      const element = this.track()?.nativeElement;
      if (!element || typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(([entry]) => this.trackWidth.set(entry.contentRect.width || 400));
      observer.observe(element);
      destroyRef.onDestroy(() => observer.disconnect());
    });
    // While playing, keep the playhead on screen.
    effect(() => {
      const t = this.time();
      if (t === null || !this.playing() || !this.follow()) return;
      untracked(() => {
        const view = this.view();
        if (t > view.to || t < view.from) this.setView(revealTime(view, t, 0.2));
      });
    });
  }

  /** A time as the window's size reads best: with the weekday when it is longer than a day. */
  protected formatTime(t: number): string {
    const formats = this.tickFormats();
    return (span(this.view()) > DAY ? formats.longTime : formats.time).format(t);
  }

  private describe(event: OxTimelineEvent): string {
    const period = `${this.formatTime(event.start)}${event.end ? ` – ${this.formatTime(event.end)}` : ''}`;
    return `${event.label}, ${period}${event.statusText ? `, ${event.statusText}` : ''}`;
  }

  private zoom(factor: number): void {
    const view = this.view();
    const anchor = this.time() ?? (view.from + view.to) / 2;
    const at = anchor >= view.from && anchor <= view.to ? anchor : (view.from + view.to) / 2;
    this.setView(zoomWindow(view, factor, at, { minSpan: 10 * 1000, maxSpan: 4 * WEEK }));
  }

  private pan(direction: 1 | -1): void {
    this.setView(panWindow(this.view(), (span(this.view()) / 4) * direction));
  }

  private fit(): void {
    this.setView(this.fitted());
  }

  private setView(view: TimeWindow): void {
    this.window.set(view);
  }

  protected onWheel(event: WheelEvent): void {
    const element = this.track()?.nativeElement;
    if (!element) return;
    if (event.ctrlKey || event.metaKey) {
      event.preventDefault();
      const box = element.getBoundingClientRect();
      const view = this.view();
      const at = xToTime(event.clientX - box.left, view, box.width);
      this.setView(zoomWindow(view, event.deltaY < 0 ? ZOOM : 1 / ZOOM, at >= view.from && at <= view.to ? at : (view.from + view.to) / 2, { minSpan: 10 * 1000, maxSpan: 4 * WEEK }));
    } else if (event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
      event.preventDefault();
      const delta = event.shiftKey ? event.deltaY : event.deltaX;
      this.setView(panWindow(this.view(), (delta / Math.max(1, this.trackWidth())) * span(this.view())));
    }
  }

  protected onScrubDown(event: PointerEvent): void {
    if (event.button !== 0 || (event.target as Element).closest('[data-ox-event], [data-ox-label]')) return;
    (event.currentTarget as Element).setPointerCapture?.(event.pointerId);
    this.scrubbing.set(event.pointerId);
    this.scrubAt(event);
  }

  protected onScrubMove(event: PointerEvent): void {
    if (this.scrubbing() === event.pointerId) this.scrubAt(event);
  }

  protected onScrubUp(event: PointerEvent): void {
    if (this.scrubbing() === event.pointerId) this.scrubbing.set(null);
  }

  private scrubAt(event: PointerEvent): void {
    const element = this.track()?.nativeElement;
    if (!element) return;
    const box = element.getBoundingClientRect();
    this.time.set(Math.round(clampTime(xToTime(event.clientX - box.left, this.view(), box.width), this.view())));
  }

  protected pick(event: OxTimelineEvent): void {
    this.selectedId.set(event.id);
    this.time.set(Math.round(event.start));
    this.onSelect.emit(event);
  }

  protected onSliderKey(event: KeyboardEvent): void {
    const view = this.view();
    const step = scrubStep(view);
    const t = this.time() ?? view.from;
    let next: number;
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowUp':
        next = t + step;
        break;
      case 'ArrowLeft':
      case 'ArrowDown':
        next = t - step;
        break;
      case 'PageUp':
        next = t + step * 10;
        break;
      case 'PageDown':
        next = t - step * 10;
        break;
      case 'Home':
        next = view.from;
        break;
      case 'End':
        next = view.to;
        break;
      case ']':
      case '[': {
        const target = adjacentEvent(this.laneSet(), t, event.key === ']' ? 1 : -1);
        if (target) {
          event.preventDefault();
          this.setView(revealTime(view, target.start, 0.1));
          this.pick(target);
        }
        return;
      }
      case '+':
      case '=':
        event.preventDefault();
        this.zoom(ZOOM);
        return;
      case '-':
        event.preventDefault();
        this.zoom(1 / ZOOM);
        return;
      default:
        return;
    }
    event.preventDefault();
    this.setView(revealTime(view, next, 0.02));
    this.time.set(Math.round(next));
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): Readonly<Record<TextKey, string>> {
    const translation = (this.config.translation ?? {}) as unknown as Readonly<Record<string, unknown>>;
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, unknown>>;
    const read = (key: TextKey): string => {
      const value = (SPOKEN.includes(key) ? aria : translation)[EVENT_TIMELINE_TRANSLATION_KEYS[key]];
      return typeof value === 'string' ? value : DEFAULT_TEXTS[key];
    };
    return Object.fromEntries((Object.keys(DEFAULT_TEXTS) as TextKey[]).map((key) => [key, read(key)])) as Record<TextKey, string>;
  }
}
