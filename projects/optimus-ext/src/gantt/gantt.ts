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
  afterNextRender,
  booleanAttribute,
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
import { type CalendarZoom, PX_PER_DAY, STEP_DAYS } from 'optimus-ext/time-scale';
import { map } from 'rxjs';
import { type DragMode, dependencyPath, dragDays, ganttHeader, ganttRange, ganttRows, ganttWidth, ganttX, lastDay, shiftTask } from './gantt-model';
import { GanttStyle } from './gantt-style';

/** A task or a milestone. Dates are epoch milliseconds of local midnight; `end` is the day after the last day. */
export interface GanttTask {
  readonly id: string;
  /** The task's name, already translated or data. */
  readonly label: string;
  /** Rows of one group sit under a collapsible header. */
  readonly group?: string | null;
  /** Epoch ms of the first day (local midnight). */
  readonly start: number;
  /** Epoch ms of the day after the last day (exclusive); equal to `start` for a milestone. */
  readonly end: number;
  /** 0 to 1. */
  readonly progress?: number;
  /** A CSS colour for the bar and the status icon (`var(--p-green-500)`); the primary colour when absent. */
  readonly tone?: string | null;
  /** Icon classes (`pi pi-check-circle`) for the status icon beside the name. */
  readonly icon?: string | null;
  /** The status in words, already translated: said with the bar's name. */
  readonly statusText?: string | null;
  /** Ids this task waits for (finish-to-start); an arrow runs from each. */
  readonly dependsOn?: readonly string[];
  /** Drawn as a diamond on `start`. */
  readonly milestone?: boolean;
}

/** A bar moved or resized; dates as on `GanttTask`. */
export interface GanttChange {
  readonly id: string;
  readonly start: number;
  readonly end: number;
  readonly kind: 'move' | 'resize';
}

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface GanttPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  scroll?: Record<string, unknown>;
  sheet?: Record<string, unknown>;
  head?: Record<string, unknown>;
  corner?: Record<string, unknown>;
  scale?: Record<string, unknown>;
  bands?: Record<string, unknown>;
  ticks?: Record<string, unknown>;
  band?: Record<string, unknown>;
  bandText?: Record<string, unknown>;
  tick?: Record<string, unknown>;
  body?: Record<string, unknown>;
  probe?: Record<string, unknown>;
  overlay?: Record<string, unknown>;
  line?: Record<string, unknown>;
  arrows?: Record<string, unknown>;
  arrow?: Record<string, unknown>;
  arrowhead?: Record<string, unknown>;
  today?: Record<string, unknown>;
  todayLabel?: Record<string, unknown>;
  row?: Record<string, unknown>;
  label?: Record<string, unknown>;
  text?: Record<string, unknown>;
  status?: Record<string, unknown>;
  group?: Record<string, unknown>;
  count?: Record<string, unknown>;
  track?: Record<string, unknown>;
  summary?: Record<string, unknown>;
  bar?: Record<string, unknown>;
  progress?: Record<string, unknown>;
  barText?: Record<string, unknown>;
  handle?: Record<string, unknown>;
  milestone?: Record<string, unknown>;
  diamond?: Record<string, unknown>;
  after?: Record<string, unknown>;
  help?: Record<string, unknown>;
  live?: Record<string, unknown>;
}

/**
 * The texts it shows and speaks, keys of Optimus's `translation`. The spoken ones are under
 * `translation.aria` (`label`, `barLabel`, `milestoneLabel`, `keyboardHelp`, `moved`), the visible
 * ones top-level (`tasks`, `today`). Placeholders: `{count}`, `{name}`, `{start}`, `{end}`,
 * `{date}`, `{progress}`, `{status}`.
 */
export const GANTT_TRANSLATION_KEYS = {
  label: 'oxGanttLabel',
  barLabel: 'oxGanttBarLabel',
  milestoneLabel: 'oxGanttMilestoneLabel',
  keyboardHelp: 'oxGanttKeyboardHelp',
  moved: 'oxGanttMoved',
  tasks: 'oxGanttTasks',
  today: 'oxGanttToday',
} as const;

type TextKey = keyof typeof GANTT_TRANSLATION_KEYS;
const SPOKEN: ReadonlySet<TextKey> = new Set(['label', 'barLabel', 'milestoneLabel', 'keyboardHelp', 'moved']);

const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  label: 'Gantt chart',
  barLabel: '{name}: {start} to {end}, {progress}% done. {status}',
  milestoneLabel: 'Milestone {name}: {date}',
  keyboardHelp: 'Arrow keys move the task, Shift with an arrow changes its end date, Enter selects it.',
  moved: '{name} now runs {start} to {end}',
  tasks: '{count} tasks',
  today: 'Today',
};

/** A task bar, resolved for a slot that draws what is inside it. */
export interface GanttBarView {
  /** The task; `let-task` reads it. */
  readonly $implicit: GanttTask;
  readonly task: GanttTask;
  readonly selected: boolean;
  readonly editable: boolean;
  /** Progress as a whole percentage, 0 to 100. */
  readonly percent: number;
  /** The bar's width in px. */
  readonly width: number;
  /** True when the bar is too narrow for text: the name is written after it, by the chart. */
  readonly narrow: boolean;
  /** The first day, formatted. */
  readonly startText: string;
  /** The last day, formatted. */
  readonly endText: string;
  /** The default text: "Build · 40%". */
  readonly text: string;
}
/** A milestone, resolved for a slot that draws its marker. */
export interface GanttMilestoneView {
  readonly $implicit: GanttTask;
  readonly task: GanttTask;
  readonly selected: boolean;
  /** The date, formatted. */
  readonly dateText: string;
}
/** A task row's label cell, resolved. */
export interface GanttLabelView {
  readonly $implicit: GanttTask;
  readonly task: GanttTask;
  readonly selected: boolean;
}
/** A group header's label, resolved. */
export interface GanttGroupView {
  /** The group's name. */
  readonly $implicit: string;
  readonly group: string;
  /** How many tasks it holds. */
  readonly count: number;
  readonly collapsed: boolean;
}

/**
 * Draws what is inside a task bar (default: the progress fill and "Name · 40%"). The bar keeps its
 * element, its role, keys, drag and the resize handles.
 */
@Directive({ selector: 'ng-template[oxGanttBar]' })
export class OxGanttBar {
  readonly template = inject<TemplateRef<GanttBarView>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxGanttBar, context: unknown): context is GanttBarView {
    void context;
    return true;
  }
}

/** Draws a milestone's marker (default: a diamond). The milestone keeps its element, role, keys and drag; its name is written after it. */
@Directive({ selector: 'ng-template[oxGanttMilestone]' })
export class OxGanttMilestone {
  readonly template = inject<TemplateRef<GanttMilestoneView>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxGanttMilestone, context: unknown): context is GanttMilestoneView {
    void context;
    return true;
  }
}

/** Draws a task row's label cell (default: the status icon and the name). The cell keeps its place beside the chart. */
@Directive({ selector: 'ng-template[oxGanttLabel]' })
export class OxGanttLabel {
  readonly template = inject<TemplateRef<GanttLabelView>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxGanttLabel, context: unknown): context is GanttLabelView {
    void context;
    return true;
  }
}

/** Draws a group header's label (default: chevron, name and count). The header keeps its button role and keys. */
@Directive({ selector: 'ng-template[oxGanttGroup]' })
export class OxGanttGroup {
  readonly template = inject<TemplateRef<GanttGroupView>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxGanttGroup, context: unknown): context is GanttGroupView {
    void context;
    return true;
  }
}

interface DragState {
  readonly id: string;
  readonly mode: DragMode;
  readonly pointerId: number;
  readonly startX: number;
  /** The scroller's scrollLeft when the drag began: an edge auto-scroll adds to the distance. */
  readonly startScroll: number;
  readonly days: number;
}

interface PanState {
  readonly pointerId: number;
  readonly x: number;
  readonly y: number;
  readonly left: number;
  readonly top: number;
}

/** How close (px) to the chart's left or right edge a dragged bar starts scrolling it, and how fast at most (px per frame). */
const EDGE = 48;
const EDGE_SPEED = 18;

const GANTT_INSTANCE = new InjectionToken<OxGantt>('GANTT_INSTANCE');
let nextId = 0;

/** Keeps the pointer on `element` while it is dragged; a pointer that is already gone is not an error. */
function capture(element: HTMLElement, pointerId: number): void {
  try {
    element.setPointerCapture(pointerId);
  } catch {
    // Not an active pointer (a synthetic event): the drag still works without capture.
  }
}

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/**
 * A Gantt chart: grouped rows of task bars with progress, finish-to-start dependency arrows,
 * milestones, a today line and day, week, month and quarter zoom. Bars drag to move and resize at
 * their ends (snapped to days); every drag has a keyboard twin: focus a bar, arrows move it by a
 * step, Shift+arrows change its end. Dumb: changes are emitted, the page writes them and passes the
 * tasks back. The bar, a milestone, a row's label and a group header are slots.
 *
 * The chart scrolls inside itself (the scale and the task names stay put), so give the element a
 * height (`flex: 1; min-height: …` in a column, or a fixed one). The wheel scrolls the rows,
 * Shift+wheel or a trackpad swipe scrolls in time, dragging the empty chart pans it, and a bar
 * dragged near an edge scrolls the chart along. A zoom switch and a *Today* button are the page's:
 * set `zoom`, call `scrollToToday()`.
 *
 * ```html
 * <ox-gantt [tasks]="tasks()" [zoom]="zoom()" (onTaskChange)="apply($event)">
 *   <ng-template oxGanttBar let-task><b>{{ task.label }}</b></ng-template>
 * </ox-gantt>
 * ```
 */
@Component({
  selector: 'ox-gantt',
  imports: [Bind, NgTemplateOutlet],
  template: `
    <!-- Focusable, so the arrow keys scroll it too: the keyboard twin of panning. -->
    <div
      #scroller
      [class]="cx('scroll', { panning: pan() !== null })"
      [pBind]="ptm('scroll')"
      role="group"
      tabindex="0"
      [attr.aria-label]="ariaLabel() ?? texts().label"
      (pointerdown)="onPanDown($event)"
      (pointermove)="onPanMove($event)"
      (pointerup)="onPanUp($event)"
      (pointercancel)="onPanUp($event)"
    >
      <div [class]="cx('sheet')" [pBind]="ptm('sheet')" [style.--ox-gantt-chart]="chartWidth() + 'px'">
        <div [class]="cx('head')" [pBind]="ptm('head')">
          <div [class]="cx('corner')" [pBind]="ptm('corner')">{{ fill(texts().tasks, { count: tasks().length }) }}</div>
          <div [class]="cx('scale')" [pBind]="ptm('scale')" aria-hidden="true">
            <div [class]="cx('bands')" [pBind]="ptm('bands')">
              @for (band of header().bands; track band.key) {
                <span [class]="cx('band')" [pBind]="ptm('band')" [style.left.px]="band.x" [style.width.px]="band.width"><span [class]="cx('bandText')" [pBind]="ptm('bandText')">{{ band.label }}</span></span>
              }
            </div>
            <div [class]="cx('ticks')" [pBind]="ptm('ticks')">
              @for (cell of header().cells; track cell.t) {
                <span [class]="cx('tick', { weekend: cell.weekend })" [pBind]="ptm('tick')" [style.left.px]="cell.x" [style.width.px]="cell.width">{{ cell.label }}</span>
              }
            </div>
          </div>
        </div>
        <div [class]="cx('body', { dragging: drag() !== null })" [pBind]="ptm('body')">
          <div #probe [class]="cx('probe')" [pBind]="ptm('probe')" aria-hidden="true"></div>
          <div [class]="cx('overlay')" [pBind]="ptm('overlay')" aria-hidden="true">
            @for (cell of header().cells; track cell.t) {
              <span [class]="cx('line', { weekend: cell.weekend })" [pBind]="ptm('line')" [style.left.px]="cell.x" [style.width.px]="cell.weekend ? cell.width : null"></span>
            }
            <svg [class]="cx('arrows')" [pBind]="ptm('arrows')" [attr.width]="chartWidth()" [attr.height]="rows().length * rowHeight()">
              <defs>
                <marker [attr.id]="uid + '-head'" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path [class]="cx('arrowhead', { on: false })" [pBind]="ptm('arrowhead')" d="M0,0 L10,5 L0,10 z" />
                </marker>
                <marker [attr.id]="uid + '-head-on'" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path [class]="cx('arrowhead', { on: true })" [pBind]="ptm('arrowhead')" d="M0,0 L10,5 L0,10 z" />
                </marker>
              </defs>
              @for (arrow of arrows(); track arrow.key) {
                <path [class]="cx('arrow', { on: arrow.on })" [pBind]="ptm('arrow')" [attr.d]="arrow.d" [attr.marker-end]="'url(#' + uid + (arrow.on ? '-head-on' : '-head') + ')'" />
              }
            </svg>
            <span [class]="cx('today')" [pBind]="ptm('today')" [style.left.px]="todayX()">
              <span [class]="cx('todayLabel')" [pBind]="ptm('todayLabel')">{{ texts().today }}</span>
            </span>
          </div>
          @for (row of rows(); track row.key) {
            @if (row.kind === 'group') {
              <div [class]="cx('row', { group: true })" [pBind]="ptm('row')">
                <div [class]="cx('label')" [pBind]="ptm('label')">
                  <span
                    [class]="cx('group')"
                    [pBind]="ptm('group')"
                    role="button"
                    tabindex="0"
                    [attr.aria-expanded]="!row.collapsed"
                    (click)="toggleGroup(row.group)"
                    (keydown)="onGroupKey($event, row.group)"
                  >
                    @if (ownGroup(); as own) {
                      <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: row.group, group: row.group, count: row.count, collapsed: row.collapsed }" />
                    } @else {
                      <i [class]="row.collapsed ? 'pi pi-chevron-right' : 'pi pi-chevron-down'" aria-hidden="true"></i>
                      <span [class]="cx('text')" [pBind]="ptm('text')">{{ row.group }}</span>
                      <span [class]="cx('count')" [pBind]="ptm('count')">{{ row.count }}</span>
                    }
                  </span>
                </div>
                <div [class]="cx('track')" [pBind]="ptm('track')">
                  @if (groupSpans().get(row.group); as span) {
                    <span [class]="cx('summary')" [pBind]="ptm('summary')" [style.left.px]="span.x" [style.width.px]="span.width" aria-hidden="true"></span>
                  }
                </div>
              </div>
            } @else {
              @let task = row.task;
              @let selected = task.id === selectedId();
              @let width = x(task.end) - x(task.start);
              <div [class]="cx('row', { selected })" [pBind]="ptm('row')">
                <div [class]="cx('label')" [pBind]="ptm('label')">
                  @if (ownLabel(); as own) {
                    <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: task, task, selected }" />
                  } @else {
                    @if (task.icon) {
                      <i [class]="cx('status') + ' ' + task.icon" [pBind]="ptm('status')" [style.color]="task.tone" aria-hidden="true"></i>
                    }
                    <span [class]="cx('text')" [pBind]="ptm('text')">{{ task.label }}</span>
                  }
                </div>
                <div [class]="cx('track')" [pBind]="ptm('track')">
                  @if (task.milestone) {
                    <span
                      [class]="cx('milestone', { selected, custom: ownMilestone() !== null })"
                      [pBind]="ptm('milestone')"
                      role="button"
                      tabindex="0"
                      [style.left.px]="x(task.start)"
                      [attr.aria-pressed]="selected"
                      [attr.aria-label]="fill(texts().milestoneLabel, { name: task.label, date: formatDay(task.start) })"
                      [attr.aria-describedby]="editable() ? uid + '-help' : null"
                      (pointerdown)="onBarDown($event, task)"
                      (pointermove)="onBarMove($event)"
                      (pointerup)="onBarUp($event)"
                      (pointercancel)="onBarUp($event)"
                      (keydown)="onBarKey($event, task)"
                    >
                      @if (ownMilestone(); as own) {
                        <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: task, task, selected, dateText: formatDay(task.start) }" />
                      } @else {
                        <span [class]="cx('diamond')" [pBind]="ptm('diamond')"></span>
                      }
                    </span>
                    <span [class]="cx('after')" [pBind]="ptm('after')" [style.left.px]="x(task.start) + 12">{{ task.label }}</span>
                  } @else {
                    <span
                      [class]="cx('bar', { selected, editable: editable() })"
                      [pBind]="ptm('bar')"
                      role="button"
                      tabindex="0"
                      [style.left.px]="x(task.start)"
                      [style.width.px]="width"
                      [style.--ox-gantt-tone]="task.tone ?? null"
                      [attr.aria-pressed]="selected"
                      [attr.aria-label]="fill(texts().barLabel, { name: task.label, start: formatDay(task.start), end: formatDay(lastOf(task)), progress: percent(task), status: task.statusText ?? '' })"
                      [attr.aria-describedby]="editable() ? uid + '-help' : null"
                      (pointerdown)="onBarDown($event, task)"
                      (pointermove)="onBarMove($event)"
                      (pointerup)="onBarUp($event)"
                      (pointercancel)="onBarUp($event)"
                      (keydown)="onBarKey($event, task)"
                    >
                      @if (ownBar(); as own) {
                        <ng-container
                          [ngTemplateOutlet]="own"
                          [ngTemplateOutletContext]="{
                            $implicit: task,
                            task,
                            selected,
                            editable: editable(),
                            percent: percent(task),
                            width,
                            narrow: width < 64,
                            startText: formatDay(task.start),
                            endText: formatDay(lastOf(task)),
                            text: task.label + ' · ' + percent(task) + '%',
                          }"
                        />
                      } @else {
                        <span [class]="cx('progress')" [pBind]="ptm('progress')" [style.width.%]="percent(task)"></span>
                        @if (width >= 64) {
                          <span [class]="cx('barText')" [pBind]="ptm('barText')">{{ task.label }} · {{ percent(task) }}%</span>
                        }
                      }
                      @if (editable()) {
                        <span [class]="cx('handle', { side: 'start' })" [pBind]="ptm('handle')" data-handle="start"></span>
                        <span [class]="cx('handle', { side: 'end' })" [pBind]="ptm('handle')" data-handle="end"></span>
                      }
                    </span>
                    @if (width < 64) {
                      <span [class]="cx('after')" [pBind]="ptm('after')" [style.left.px]="x(task.end) + 4">{{ task.label }} · {{ percent(task) }}%</span>
                    }
                  }
                </div>
              </div>
            }
          }
        </div>
      </div>
    </div>
    <span [class]="cx('help')" [pBind]="ptm('help')" [id]="uid + '-help'">{{ texts().keyboardHelp }}</span>
    <span [class]="cx('live')" [pBind]="ptm('live')" aria-live="polite">{{ announcement() }}</span>
  `,
  providers: [GanttStyle, { provide: GANTT_INSTANCE, useExisting: OxGantt }, { provide: PARENT_INSTANCE, useExisting: OxGantt }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxGantt extends BaseComponent<GanttPassThrough> {
  componentName = 'OxGantt';
  $pcOxGantt: OxGantt | undefined = inject(GANTT_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(GanttStyle);

  /** The tasks and milestones, in row order; rows of one `group` sit under a collapsible header. */
  readonly tasks = input<readonly GanttTask[]>([]);
  /** The scale: `day`, `week`, `month` or `quarter`. A zoom switch is the page's: set this. */
  readonly zoom = input<CalendarZoom>('week');
  /** Where the today line goes, epoch ms; now by default. */
  readonly today = input<number>(Date.now());
  /** The `id` of the selected task; the parent sets it from `onSelect`. */
  readonly selectedId = input<string | null>(null);
  /** Whether bars drag and resize and the arrow keys change dates. */
  readonly editable = input(true, { transform: booleanAttribute });
  /** The names of the collapsed groups; two-way. */
  readonly collapsedGroups = model<readonly string[]>([]);
  /** The locale for dates (a BCP 47 tag); the browser's when `null`. */
  readonly locale = input<string | null>(null);
  /** The chart's accessible name (already translated); the default from the translation when `null`. */
  readonly ariaLabel = input<string | null>(null);

  /** A bar was moved or resized, by pointer or key. The parent writes the dates and passes the tasks back. */
  readonly onTaskChange = output<GanttChange>();
  /** A task was clicked or picked with Enter or Space; carries its `id`. */
  readonly onSelect = output<string>();

  /** `oxGanttBar` as an input, for a wrapper that passes its own content on. */
  readonly barTemplate = input<TemplateRef<GanttBarView> | null>(null);
  /** `oxGanttMilestone` as an input, for a wrapper that passes its own content on. */
  readonly milestoneTemplate = input<TemplateRef<GanttMilestoneView> | null>(null);
  /** `oxGanttLabel` as an input, for a wrapper that passes its own content on. */
  readonly labelTemplate = input<TemplateRef<GanttLabelView> | null>(null);
  /** `oxGanttGroup` as an input, for a wrapper that passes its own content on. */
  readonly groupTemplate = input<TemplateRef<GanttGroupView> | null>(null);

  private readonly barSlot = contentChild(OxGanttBar);
  private readonly milestoneSlot = contentChild(OxGanttMilestone);
  private readonly labelSlot = contentChild(OxGanttLabel);
  private readonly groupSlot = contentChild(OxGanttGroup);
  protected readonly ownBar = computed(() => this.barTemplate() ?? this.barSlot()?.template ?? null);
  protected readonly ownMilestone = computed(() => this.milestoneTemplate() ?? this.milestoneSlot()?.template ?? null);
  protected readonly ownLabel = computed(() => this.labelTemplate() ?? this.labelSlot()?.template ?? null);
  protected readonly ownGroup = computed(() => this.groupTemplate() ?? this.groupSlot()?.template ?? null);

  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');
  private readonly probe = viewChild<ElementRef<HTMLElement>>('probe');
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  protected readonly uid = `ox-gantt-${nextId++}`;
  protected readonly fill = fill;
  protected readonly drag = signal<DragState | null>(null);
  protected readonly pan = signal<PanState | null>(null);
  /** The pointer's last x while a bar is dragged, for the edge auto-scroll. */
  private pointerX = 0;
  private edgeFrame = 0;
  protected readonly rowHeight = signal(32);
  protected readonly announcement = signal('');

  /** The chart's first and last instant. */
  protected readonly range = computed(() => ganttRange(this.tasks(), this.zoom(), this.today()));
  protected readonly chartWidth = computed(() => ganttWidth(this.range(), this.zoom()));

  protected x(t: number): number {
    return ganttX(this.range().from, t, this.zoom());
  }

  /** Header cells: the zoom's unit, labelled, and the coarser bands above them. */
  protected readonly header = computed(() => {
    const zoom = this.zoom();
    const locale = this.locale() ?? undefined;
    const cellFormat = new Intl.DateTimeFormat(locale, zoom === 'day' ? { day: 'numeric' } : zoom === 'week' ? { day: 'numeric', month: 'short' } : { month: 'short' });
    const bandFormat = new Intl.DateTimeFormat(locale, zoom === 'day' || zoom === 'week' ? { month: 'long', year: 'numeric' } : { year: 'numeric' });
    return ganttHeader(this.range(), zoom, (t, kind) => (kind === 'band' ? bandFormat.format(t) : zoom === 'quarter' ? `Q${Math.floor(new Date(t).getMonth() / 3) + 1}` : cellFormat.format(t)));
  });

  private readonly dayFormat = computed(() => new Intl.DateTimeFormat(this.locale() ?? undefined, { day: 'numeric', month: 'short', year: 'numeric' }));

  /** Tasks with an active drag applied, so the bar follows the pointer. */
  private readonly liveTasks = computed(() => {
    const drag = this.drag();
    if (!drag || drag.days === 0) return this.tasks();
    return this.tasks().map((task) => (task.id === drag.id ? { ...task, ...shiftTask(task, drag.mode, drag.days) } : task));
  });

  protected readonly rows = computed(() => ganttRows(this.liveTasks(), new Set(this.collapsedGroups())));

  protected readonly groupSpans = computed(() => {
    const spans = new Map<string, { x: number; width: number }>();
    for (const task of this.liveTasks()) {
      if (!task.group) continue;
      const current = spans.get(task.group);
      const x = this.x(task.start);
      const end = this.x(task.end);
      if (!current) spans.set(task.group, { x, width: end - x });
      else {
        const left = Math.min(current.x, x);
        spans.set(task.group, { x: left, width: Math.max(current.x + current.width, end) - left });
      }
    }
    return spans;
  });

  protected readonly arrows = computed(() => {
    const rowHeight = this.rowHeight();
    const index = new Map<string, { task: GanttTask; row: number }>();
    this.rows().forEach((row, i) => {
      if (row.kind === 'task') index.set(row.task.id, { task: row.task, row: i });
    });
    const selected = this.selectedId();
    const arrows: { key: string; d: string; on: boolean }[] = [];
    for (const { task, row } of index.values()) {
      for (const dep of task.dependsOn ?? []) {
        const from = index.get(dep);
        if (!from) continue;
        const box = (t: GanttTask, r: number) => ({
          x: this.x(t.start) - (t.milestone ? 7 : 0),
          width: t.milestone ? 14 : this.x(t.end) - this.x(t.start),
          y: r * rowHeight + rowHeight / 2,
        });
        arrows.push({ key: `${dep}->${task.id}`, d: dependencyPath(box(from.task, from.row), box(task, row), rowHeight), on: selected === task.id || selected === dep });
      }
    }
    return arrows;
  });

  protected readonly todayX = computed(() => this.x(this.today()));

  constructor() {
    super();
    const destroyRef = inject(DestroyRef);
    effect(() => {
      const probe = this.probe()?.nativeElement;
      if (!probe || typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(([entry]) => this.rowHeight.set(Math.round(entry.borderBoxSize?.[0]?.blockSize ?? entry.contentRect.height) || 32));
      observer.observe(probe);
      destroyRef.onDestroy(() => observer.disconnect());
    });
    // Bring today into view on first paint and whenever the zoom changes.
    effect(() => {
      this.zoom();
      const element = this.scroller()?.nativeElement;
      if (element) untracked(() => afterNextRender(() => this.scrollToToday(), { injector: this.injector }));
    });
    destroyRef.onDestroy(() => this.stopEdgeScroll());
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** Scrolls the chart so today's line is a third of the way in. */
  scrollToToday(): void {
    const element = this.scroller()?.nativeElement;
    if (!element) return;
    const label = element.querySelector<HTMLElement>('.ox-gantt-corner')?.offsetWidth ?? 0;
    element.scrollLeft = Math.max(0, this.todayX() - (element.clientWidth - label) / 3);
  }

  /** Mouse drag on the empty chart pans it (touch scrolls natively). */
  protected onPanDown(event: PointerEvent): void {
    const element = this.scroller()?.nativeElement;
    const target = event.target as HTMLElement;
    if (!element || event.pointerType !== 'mouse' || event.button !== 0 || !target.closest('.ox-gantt-track') || target.closest('.ox-gantt-bar, .ox-gantt-milestone')) return;
    capture(element, event.pointerId);
    this.pan.set({ pointerId: event.pointerId, x: event.clientX, y: event.clientY, left: element.scrollLeft, top: element.scrollTop });
    event.preventDefault();
  }

  protected onPanMove(event: PointerEvent): void {
    const pan = this.pan();
    const element = this.scroller()?.nativeElement;
    if (!pan || !element || pan.pointerId !== event.pointerId) return;
    element.scrollLeft = pan.left - (event.clientX - pan.x);
    element.scrollTop = pan.top - (event.clientY - pan.y);
  }

  protected onPanUp(event: PointerEvent): void {
    if (this.pan()?.pointerId === event.pointerId) this.pan.set(null);
  }

  protected toggleGroup(group: string): void {
    this.collapsedGroups.update((groups) => (groups.includes(group) ? groups.filter((g) => g !== group) : [...groups, group]));
  }

  protected onGroupKey(event: KeyboardEvent, group: string): void {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.toggleGroup(group);
    }
  }

  protected onBarDown(event: PointerEvent, task: GanttTask): void {
    if (event.button !== 0) return;
    this.onSelect.emit(task.id);
    if (!this.editable()) return;
    const handle = (event.target as HTMLElement).closest<HTMLElement>('[data-handle]')?.dataset['handle'];
    const mode: DragMode = handle === 'start' ? 'start' : handle === 'end' ? 'end' : 'move';
    capture(event.currentTarget as HTMLElement, event.pointerId);
    this.pointerX = event.clientX;
    this.drag.set({ id: task.id, mode, pointerId: event.pointerId, startX: event.clientX, startScroll: this.scroller()?.nativeElement.scrollLeft ?? 0, days: 0 });
    this.startEdgeScroll();
    event.preventDefault();
    event.stopPropagation();
  }

  protected onBarMove(event: PointerEvent): void {
    const drag = this.drag();
    if (!drag || drag.pointerId !== event.pointerId) return;
    this.pointerX = event.clientX;
    this.updateDragDays();
  }

  /** The drag's distance in days: how far the pointer moved plus how far the chart scrolled under it. */
  private updateDragDays(): void {
    const drag = this.drag();
    if (!drag) return;
    const scrolled = (this.scroller()?.nativeElement.scrollLeft ?? drag.startScroll) - drag.startScroll;
    const days = dragDays(this.pointerX - drag.startX + scrolled, PX_PER_DAY[this.zoom()]);
    if (days !== drag.days) this.drag.set({ ...drag, days });
  }

  /** While a bar is dragged near the chart's left or right edge, scroll the chart and keep the bar under the pointer. */
  private startEdgeScroll(): void {
    if (typeof requestAnimationFrame === 'undefined') return;
    this.stopEdgeScroll();
    const step = () => {
      const element = this.scroller()?.nativeElement;
      if (!this.drag() || !element) return;
      const box = element.getBoundingClientRect();
      const left = box.left + (element.querySelector<HTMLElement>('.ox-gantt-corner')?.offsetWidth ?? 0);
      const right = box.left + element.clientWidth;
      const speed = this.pointerX < left + EDGE ? -Math.min(1, (left + EDGE - this.pointerX) / EDGE) : this.pointerX > right - EDGE ? Math.min(1, (this.pointerX - (right - EDGE)) / EDGE) : 0;
      if (speed !== 0) {
        const before = element.scrollLeft;
        element.scrollLeft = before + Math.round(speed * EDGE_SPEED);
        if (element.scrollLeft !== before) this.updateDragDays();
      }
      this.edgeFrame = requestAnimationFrame(step);
    };
    this.edgeFrame = requestAnimationFrame(step);
  }

  private stopEdgeScroll(): void {
    if (this.edgeFrame && typeof cancelAnimationFrame !== 'undefined') cancelAnimationFrame(this.edgeFrame);
    this.edgeFrame = 0;
  }

  protected onBarUp(event: PointerEvent): void {
    const drag = this.drag();
    if (!drag || drag.pointerId !== event.pointerId) return;
    this.stopEdgeScroll();
    this.drag.set(null);
    const task = this.tasks().find((t) => t.id === drag.id);
    if (task && drag.days !== 0) this.commit(task, drag.mode, drag.days);
  }

  protected onBarKey(event: KeyboardEvent, task: GanttTask): void {
    if (event.target !== event.currentTarget) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.onSelect.emit(task.id);
      return;
    }
    if (event.key === 'Escape' && this.drag()) {
      this.stopEdgeScroll();
      this.drag.set(null);
      return;
    }
    if (!this.editable() || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
    event.preventDefault();
    const step = STEP_DAYS[this.zoom()] * (event.key === 'ArrowLeft' ? -1 : 1);
    this.commit(task, event.shiftKey ? 'end' : 'move', step);
  }

  private commit(task: GanttTask, mode: DragMode, days: number): void {
    const next = shiftTask(task, mode, days);
    if (next.start === task.start && next.end === task.end) return;
    this.onTaskChange.emit({ id: task.id, ...next, kind: mode === 'move' ? 'move' : 'resize' });
    this.announcement.set(fill(this.texts().moved, { name: task.label, start: this.formatDay(next.start), end: this.formatDay(lastDay(next)) }));
  }

  protected formatDay(t: number): string {
    return this.dayFormat().format(t);
  }

  protected lastOf(task: GanttTask): number {
    return lastDay(task);
  }

  protected percent(task: GanttTask): number {
    return Math.round(Math.min(1, Math.max(0, task.progress ?? 0)) * 100);
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): Readonly<Record<TextKey, string>> {
    const translation = (this.config.translation ?? {}) as unknown as Readonly<Record<string, unknown>>;
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, unknown>>;
    const read = (key: TextKey): string => {
      const value = (SPOKEN.has(key) ? aria : translation)[GANTT_TRANSLATION_KEYS[key]];
      return typeof value === 'string' ? value : DEFAULT_TEXTS[key];
    };
    return Object.fromEntries((Object.keys(DEFAULT_TEXTS) as TextKey[]).map((key) => [key, read(key)])) as Record<TextKey, string>;
  }
}
